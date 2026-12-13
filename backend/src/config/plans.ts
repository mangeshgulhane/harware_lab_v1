import type { PlanQuotaConfig, PlanTier } from '../../../types';

/**
 * NOTE: Per-plan sensor & board restrictions are deferred to a future release.
 * All boards and sensors remain accessible across plans for now.
 */
export const HARDWARE_RESTRICTION_NOTE =
  'Deferred: All boards and sensors remain accessible across plans; per-plan board/sensor restrictions will be added in a future release.';

export const PLAN_QUOTAS: Record<PlanTier, PlanQuotaConfig> = {
  explorer: {
    plan: 'explorer',
    label: 'Explorer',
    projectLimit: 5,
    monthlyAiRequests: 60,
    monthlyTokens: 25000, // 25K max token limit — strictly enforced
    monthlyCompiles: 40,
    features: ['Sandbox', 'Academy', 'Challenges', 'Public Community'],
    hardwareRestrictionNote: HARDWARE_RESTRICTION_NOTE,
  },
  creator: {
    plan: 'creator',
    label: 'Creator',
    projectLimit: 50,
    monthlyAiRequests: 400,
    monthlyTokens: 1200000,
    monthlyCompiles: 300,
    features: ['Priority AI', 'All Boards', 'Private Cloud Saves'],
    hardwareRestrictionNote: HARDWARE_RESTRICTION_NOTE,
  },
  pro: {
    plan: 'pro',
    label: 'Pro',
    projectLimit: 500,
    monthlyAiRequests: 2000,
    monthlyTokens: 6000000,
    monthlyCompiles: 1500,
    features: ['Advanced Debugging', 'Custom Board Imports'],
    hardwareRestrictionNote: HARDWARE_RESTRICTION_NOTE,
  },
  school: {
    plan: 'school',
    label: 'School',
    projectLimit: 200,
    monthlyAiRequests: 500,
    monthlyTokens: 1500000,
    monthlyCompiles: 400,
    features: ['Classrooms', 'Google Classroom Sync (Placeholder)', 'School Admin Logs'],
    hardwareRestrictionNote: HARDWARE_RESTRICTION_NOTE,
  },
};

export const VALID_PLAN_TIERS: PlanTier[] = ['explorer', 'creator', 'pro', 'school'];

export function isValidPlanTier(value: unknown): value is PlanTier {
  return typeof value === 'string' && VALID_PLAN_TIERS.includes(value as PlanTier);
}

export function getPlanQuota(plan?: unknown): PlanQuotaConfig {
  if (isValidPlanTier(plan)) {
    return PLAN_QUOTAS[plan];
  }
  return PLAN_QUOTAS.explorer;
}
