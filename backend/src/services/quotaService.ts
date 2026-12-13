import * as admin from 'firebase-admin';
import type { PlanTier, UserUsageStats } from '../../../types';
import { getPlanQuota, isValidPlanTier } from '../config/plans';

const USERS_COLLECTION = 'users';
const DEFAULT_USAGE_CACHE_TTL_MS = 30 * 1000; // 30 seconds

export interface QuotaCheckResult {
  allowed: boolean;
  plan: PlanTier;
  usedTokens: number;
  tokenLimit: number;
  usedRequests: number;
  requestLimit: number;
  compileJobsUsed: number;
  compileLimit: number;
  resetsAt: string;
  usage: UserUsageStats;
}

interface CachedUsageEntry {
  plan: PlanTier;
  usage: UserUsageStats;
  expiresAt: number;
}

const usageCache = new Map<string, CachedUsageEntry>();

function getUsageCacheTtlMs(): number {
  const parsed = Number(process.env.USAGE_CACHE_TTL_MS);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return parsed;
  }
  return DEFAULT_USAGE_CACHE_TTL_MS;
}

export function getCurrentMonthKey(now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getNextMonthResetIso(now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  return new Date(Date.UTC(year, month + 1, 1, 0, 0, 0, 0)).toISOString();
}

export function createEmptyUsage(monthKey = getCurrentMonthKey()): UserUsageStats {
  return {
    monthKey,
    aiRequestsUsed: 0,
    aiTokensUsed: 0,
    compileJobsUsed: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function invalidateUsageCache(uid: string): void {
  usageCache.delete(uid);
}

export function clearUsageCache(): void {
  usageCache.clear();
}

function normalizeUsage(rawUsage: any, currentMonthKey: string): {
  usage: UserUsageStats;
  needsRolloverWrite: boolean;
} {
  if (!rawUsage || typeof rawUsage !== 'object' || rawUsage.monthKey !== currentMonthKey) {
    return {
      usage: createEmptyUsage(currentMonthKey),
      needsRolloverWrite: true,
    };
  }

  return {
    usage: {
      monthKey: currentMonthKey,
      aiRequestsUsed: Number(rawUsage.aiRequestsUsed) || 0,
      aiTokensUsed: Number(rawUsage.aiTokensUsed) || 0,
      compileJobsUsed: Number(rawUsage.compileJobsUsed) || 0,
      updatedAt:
        typeof rawUsage.updatedAt === 'string'
          ? rawUsage.updatedAt
          : new Date().toISOString(),
    },
    needsRolloverWrite: false,
  };
}

function buildQuotaResult(plan: PlanTier, usage: UserUsageStats): QuotaCheckResult {
  const planQuota = getPlanQuota(plan);
  const usedTokens = usage.aiTokensUsed || 0;
  const tokenLimit = planQuota.monthlyTokens;
  const usedRequests = usage.aiRequestsUsed || 0;
  const requestLimit = planQuota.monthlyAiRequests;
  const compileJobsUsed = usage.compileJobsUsed || 0;
  const compileLimit = planQuota.monthlyCompiles;

  const allowed = usedTokens < tokenLimit && usedRequests < requestLimit;

  return {
    allowed,
    plan: planQuota.plan,
    usedTokens,
    tokenLimit,
    usedRequests,
    requestLimit,
    compileJobsUsed,
    compileLimit,
    resetsAt: getNextMonthResetIso(),
    usage,
  };
}

export async function checkAiQuota(
  db: admin.firestore.Firestore | null,
  uid: string,
  planHint?: PlanTier
): Promise<QuotaCheckResult> {
  const currentMonthKey = getCurrentMonthKey();
  const fallbackPlan: PlanTier = isValidPlanTier(planHint) ? planHint : 'explorer';

  const cached = usageCache.get(uid);
  if (
    cached &&
    Date.now() < cached.expiresAt &&
    cached.usage.monthKey === currentMonthKey
  ) {
    return buildQuotaResult(cached.plan, cached.usage);
  }

  if (!db) {
    return buildQuotaResult(fallbackPlan, createEmptyUsage(currentMonthKey));
  }

  const userRef = db.collection(USERS_COLLECTION).doc(uid);
  const snapshot = await userRef.get();
  const data = snapshot.exists ? snapshot.data() : undefined;

  const effectivePlan: PlanTier = isValidPlanTier(data?.plan)
    ? data!.plan
    : fallbackPlan;

  const { usage, needsRolloverWrite } = normalizeUsage(data?.usage, currentMonthKey);

  if (!snapshot.exists || needsRolloverWrite) {
    // Persist rollover reset (or initial usage object) so atomic increments operate on a valid doc
    const initPatch: Record<string, unknown> = {
      usage,
      updatedAt: new Date().toISOString(),
    };
    if (!snapshot.exists) {
      initPatch.uid = uid;
      initPatch.plan = effectivePlan;
      initPatch.projectCount = 0;
      initPatch.projectLimit = getPlanQuota(effectivePlan).projectLimit;
    }
    await userRef.set(initPatch, { merge: true });
  }

  const ttlMs = getUsageCacheTtlMs();
  if (ttlMs > 0) {
    usageCache.set(uid, {
      plan: effectivePlan,
      usage,
      expiresAt: Date.now() + ttlMs,
    });
  }

  return buildQuotaResult(effectivePlan, usage);
}

export async function recordAiUsage(
  db: admin.firestore.Firestore | null,
  uid: string,
  totalTokens: number
): Promise<void> {
  invalidateUsageCache(uid);
  if (!db) return;

  const currentMonthKey = getCurrentMonthKey();
  const nowIso = new Date().toISOString();
  const tokensToAdd = Math.max(0, Math.round(Number(totalTokens) || 0));
  const userRef = db.collection(USERS_COLLECTION).doc(uid);

  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    const data = snap.exists ? snap.data() : undefined;
    const existingUsage = data?.usage;

    if (!snap.exists || !existingUsage || existingUsage.monthKey !== currentMonthKey) {
      const rolledOverUsage: UserUsageStats = {
        monthKey: currentMonthKey,
        aiRequestsUsed: 1,
        aiTokensUsed: tokensToAdd,
        compileJobsUsed: 0,
        updatedAt: nowIso,
      };
      transaction.set(
        userRef,
        {
          usage: rolledOverUsage,
          updatedAt: nowIso,
        },
        { merge: true }
      );
      return;
    }

    transaction.update(userRef, {
      'usage.aiRequestsUsed': admin.firestore.FieldValue.increment(1),
      'usage.aiTokensUsed': admin.firestore.FieldValue.increment(tokensToAdd),
      'usage.updatedAt': nowIso,
      updatedAt: nowIso,
    });
  });
}
