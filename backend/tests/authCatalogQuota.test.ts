import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import type { Express } from 'express';
import * as admin from 'firebase-admin';
import { createApp } from '../src/index';
import { PLAN_QUOTAS, HARDWARE_RESTRICTION_NOTE } from '../src/config/plans';
import {
  computeCatalogEtag,
  getCatalog,
  getCatalogStats,
  resetCatalogTelemetryForTests,
  updateCatalog,
} from '../src/services/catalogService';
import {
  checkAiQuota,
  clearUsageCache,
  getCurrentMonthKey,
  recordAiUsage,
} from '../src/services/quotaService';
import type { AIProvider } from '../src/providers/types';

// ---------------------------------------------------------------------------
// In-Memory Mock Firestore & Auth
// ---------------------------------------------------------------------------

function cloneValue<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (value instanceof admin.firestore.Timestamp) return value;
  if (value instanceof Date) return new Date(value.getTime()) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => cloneValue(item)) as unknown as T;
  if (typeof value === 'object') {
    const ctorName = (value as any).constructor?.name;
    if (ctorName === 'NumericIncrementTransform' || ctorName === 'ServerTimestampTransform') {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = cloneValue(v);
    }
    return out as T;
  }
  return value;
}

function resolveFieldValue(val: any, existingVal: any): any {
  const ctorName = val?.constructor?.name;
  if (ctorName === 'NumericIncrementTransform') {
    const operand = Number(val.operand) || 0;
    const base = Number(existingVal) || 0;
    return base + operand;
  }
  if (ctorName === 'ServerTimestampTransform') {
    return admin.firestore.Timestamp.now();
  }
  if (Array.isArray(val)) {
    return val.map((item) => resolveFieldValue(item, undefined));
  }
  if (val && typeof val === 'object' && !(val instanceof admin.firestore.Timestamp) && !(val instanceof Date)) {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      result[k] = resolveFieldValue(v, existingVal?.[k]);
    }
    return result;
  }
  return cloneValue(val);
}

function setByDotPath(target: Record<string, any>, dotPath: string, rawVal: any): void {
  const parts = dotPath.split('.');
  let cursor = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!cursor[key] || typeof cursor[key] !== 'object') {
      cursor[key] = {};
    }
    cursor = cursor[key];
  }
  const leaf = parts[parts.length - 1];
  cursor[leaf] = resolveFieldValue(rawVal, cursor[leaf]);
}

function getByDotPath(target: Record<string, any>, dotPath: string): any {
  const parts = dotPath.split('.');
  let cursor: any = target;
  for (const part of parts) {
    if (cursor === null || cursor === undefined) return undefined;
    cursor = cursor[part];
  }
  return cursor;
}

function toComparableValue(val: any): number | string {
  if (val instanceof admin.firestore.Timestamp) {
    return val.toMillis();
  }
  if (val && typeof val.toMillis === 'function') {
    return val.toMillis();
  }
  if (val && typeof val.toDate === 'function') {
    return val.toDate().getTime();
  }
  if (val instanceof Date) {
    return val.getTime();
  }
  return val;
}

interface MockDbController {
  db: admin.firestore.Firestore;
  store: Map<string, Map<string, Record<string, any>>>;
  reads: number;
  writes: number;
  resetCounts: () => void;
}

function createMockDb(): MockDbController {
  const store = new Map<string, Map<string, Record<string, any>>>();
  let autoIdCounter = 0;

  const controller: MockDbController = {
    db: null as unknown as admin.firestore.Firestore,
    store,
    reads: 0,
    writes: 0,
    resetCounts() {
      controller.reads = 0;
      controller.writes = 0;
    },
  };

  function getCollectionMap(name: string): Map<string, Record<string, any>> {
    let col = store.get(name);
    if (!col) {
      col = new Map();
      store.set(name, col);
    }
    return col;
  }

  function makeDocRef(collectionName: string, docId: string) {
    return {
      id: docId,
      path: `${collectionName}/${docId}`,
      async get() {
        controller.reads += 1;
        const col = getCollectionMap(collectionName);
        const data = col.get(docId);
        return {
          id: docId,
          exists: data !== undefined,
          data: () => (data !== undefined ? cloneValue(data) : undefined),
        };
      },
      async set(data: Record<string, any>, options?: { merge?: boolean }) {
        controller.writes += 1;
        const col = getCollectionMap(collectionName);
        const existing = col.get(docId);
        const resolved = resolveFieldValue(data, existing);
        if (options?.merge && existing) {
          col.set(docId, { ...cloneValue(existing), ...resolved });
        } else {
          col.set(docId, resolved);
        }
      },
      async update(patch: Record<string, any>) {
        controller.writes += 1;
        const col = getCollectionMap(collectionName);
        const existing = col.get(docId);
        if (!existing) {
          throw new Error(`Document ${collectionName}/${docId} does not exist`);
        }
        const next = cloneValue(existing);
        for (const [k, v] of Object.entries(patch)) {
          setByDotPath(next, k, v);
        }
        col.set(docId, next);
      },
      async delete() {
        controller.writes += 1;
        const col = getCollectionMap(collectionName);
        col.delete(docId);
      },
    };
  }

  function makeQuery(
    collectionName: string,
    filters: Array<{ field: string; op: string; value: any }> = [],
    orderByClause: { field: string; dir: 'asc' | 'desc' } | null = null,
    startAfterValue: any = undefined,
    limitCount: number | null = null
  ) {
    return {
      where(field: string, op: string, value: any) {
        return makeQuery(
          collectionName,
          [...filters, { field, op, value }],
          orderByClause,
          startAfterValue,
          limitCount
        );
      },
      orderBy(field: string, dir: 'asc' | 'desc' = 'asc') {
        return makeQuery(collectionName, filters, { field, dir }, startAfterValue, limitCount);
      },
      startAfter(value: any) {
        return makeQuery(collectionName, filters, orderByClause, value, limitCount);
      },
      limit(n: number) {
        return makeQuery(collectionName, filters, orderByClause, startAfterValue, n);
      },
      async get() {
        const col = getCollectionMap(collectionName);
        let entries = Array.from(col.entries()).map(([id, data]) => ({
          id,
          data: cloneValue(data),
        }));

        for (const f of filters) {
          entries = entries.filter((entry) => {
            const val = getByDotPath(entry.data, f.field);
            if (f.op === '==') return val === f.value;
            return false;
          });
        }

        if (orderByClause) {
          entries.sort((a, b) => {
            const av = toComparableValue(getByDotPath(a.data, orderByClause.field));
            const bv = toComparableValue(getByDotPath(b.data, orderByClause.field));
            if (av === bv) return 0;
            const cmp = av < bv ? -1 : 1;
            return orderByClause.dir === 'desc' ? -cmp : cmp;
          });
        }

        if (startAfterValue !== undefined && orderByClause) {
          const cursorCmp = toComparableValue(startAfterValue);
          entries = entries.filter((entry) => {
            const val = toComparableValue(getByDotPath(entry.data, orderByClause.field));
            return orderByClause.dir === 'desc' ? val < cursorCmp : val > cursorCmp;
          });
        }

        if (limitCount !== null) {
          entries = entries.slice(0, limitCount);
        }

        controller.reads += Math.max(1, entries.length);
        return {
          docs: entries.map((entry) => ({
            id: entry.id,
            exists: true,
            data: () => cloneValue(entry.data),
          })),
        };
      },
    };
  }

  const dbMock = {
    collection(name: string) {
      const baseQuery = makeQuery(name);
      return {
        doc(id?: string) {
          const docId = id ?? `auto-${++autoIdCounter}`;
          return makeDocRef(name, docId);
        },
        async add(data: Record<string, any>) {
          const docId = `auto-${++autoIdCounter}`;
          const ref = makeDocRef(name, docId);
          await ref.set(data);
          return ref;
        },
        where: baseQuery.where,
        orderBy: baseQuery.orderBy,
        limit: baseQuery.limit,
        get: baseQuery.get,
      };
    },
    async runTransaction<T>(fn: (tx: any) => Promise<T>): Promise<T> {
      const tx = {
        get: (ref: any) => ref.get(),
        set: (ref: any, data: any, opts?: any) => ref.set(data, opts),
        update: (ref: any, patch: any) => ref.update(patch),
        delete: (ref: any) => ref.delete(),
      };
      return fn(tx);
    },
  };

  controller.db = dbMock as unknown as admin.firestore.Firestore;
  return controller;
}

interface MockTokenUser {
  uid: string;
  email: string;
  email_verified: boolean;
  role?: string;
  schoolId?: string | null;
  plan?: string;
  name?: string;
  claimsVersion?: number;
}

function createMockAuth(tokens: Record<string, MockTokenUser>) {
  const customClaimsByUid = new Map<string, Record<string, any>>();
  const usersByUid = new Map<string, MockTokenUser>();
  for (const user of Object.values(tokens)) {
    usersByUid.set(user.uid, user);
  }

  const authMock = {
    async verifyIdToken(token: string) {
      const match = tokens[token];
      if (!match) {
        const err: any = new Error('Invalid token');
        err.code = 'auth/invalid-id-token';
        throw err;
      }
      const extraClaims = customClaimsByUid.get(match.uid) || {};
      return {
        ...match,
        ...extraClaims,
      };
    },
    async setCustomUserClaims(uid: string, claims: Record<string, any>) {
      customClaimsByUid.set(uid, { ...claims });
    },
    async getUser(uid: string) {
      const user = usersByUid.get(uid);
      if (!user) {
        const err: any = new Error('User not found');
        err.code = 'auth/user-not-found';
        throw err;
      }
      return {
        uid: user.uid,
        email: user.email,
        customClaims: customClaimsByUid.get(uid) || {},
      };
    },
  };

  return {
    auth: authMock as unknown as admin.auth.Auth,
    customClaimsByUid,
  };
}

function createMockAiProvider(tokensPerCall = 1200) {
  let callCount = 0;
  const provider: Partial<AIProvider> = {
    async getComponentSuggestionsForPi() {
      callCount += 1;
      return {
        data: { components: [{ id: 'led', count: 1 }] },
        usageMetadata: {
          promptTokenCount: Math.floor(tokensPerCall / 2),
          candidatesTokenCount: Math.ceil(tokensPerCall / 2),
          totalTokenCount: tokensPerCall,
        },
      };
    },
  };
  return {
    provider: provider as AIProvider,
    getCallCount: () => callCount,
    resetCallCount: () => {
      callCount = 0;
    },
  };
}

interface InjectedResponse {
  status: number;
  headers: http.OutgoingHttpHeaders;
  text: string;
  json: <T = any>() => T;
}

function injectRequest(
  app: Express,
  opts: {
    method?: string;
    path: string;
    headers?: Record<string, string>;
    body?: unknown;
  }
): Promise<InjectedResponse> {
  return new Promise((resolve, reject) => {
    const sock = new PassThrough();
    const req = new http.IncomingMessage(sock as any);
    req.method = opts.method || 'GET';
    req.url = opts.path;
    req.headers = Object.fromEntries(
      Object.entries(opts.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
    );

    if (opts.body !== undefined) {
      const serialized =
        typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
      const buf = Buffer.from(serialized, 'utf8');
      req.headers['content-type'] = req.headers['content-type'] || 'application/json';
      req.headers['content-length'] = String(buf.length);
      req.push(buf);
    }
    req.push(null);

    const res = new http.ServerResponse(req);
    const chunks: Buffer[] = [];
    res.write = ((chunk: any, encoding?: any, cb?: any) => {
      if (chunk) {
        chunks.push(
          Buffer.isBuffer(chunk)
            ? chunk
            : Buffer.from(chunk, typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf8')
        );
      }
      const callback = typeof encoding === 'function' ? encoding : cb;
      if (typeof callback === 'function') callback();
      return true;
    }) as any;
    res.end = ((chunk?: any, encoding?: any, cb?: any) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(
          Buffer.isBuffer(chunk)
            ? chunk
            : Buffer.from(chunk, typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf8')
        );
      }
      const callback =
        typeof chunk === 'function' ? chunk : typeof encoding === 'function' ? encoding : cb;
      if (typeof callback === 'function') callback();
      const text = Buffer.concat(chunks).toString('utf8');
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        text,
        json: () => (text ? JSON.parse(text) : null),
      });
      return res;
    }) as any;

    (app as any)(req, res, reject);
  });
}

// ---------------------------------------------------------------------------
// 1. PLAN_QUOTAS Unit Tests
// ---------------------------------------------------------------------------

test('PLAN_QUOTAS enforces 25K Explorer tokens, 5 project limit, and deferred hardware note', () => {
  assert.equal(PLAN_QUOTAS.explorer.monthlyTokens, 25000);
  assert.equal(PLAN_QUOTAS.explorer.projectLimit, 5);
  assert.equal(PLAN_QUOTAS.explorer.monthlyAiRequests, 60);
  assert.match(PLAN_QUOTAS.explorer.hardwareRestrictionNote, /deferred/i);
  assert.match(PLAN_QUOTAS.explorer.hardwareRestrictionNote, /board/i);
  assert.match(PLAN_QUOTAS.explorer.hardwareRestrictionNote, /sensor/i);
  assert.equal(PLAN_QUOTAS.explorer.hardwareRestrictionNote, HARDWARE_RESTRICTION_NOTE);
});

// ---------------------------------------------------------------------------
// 2. catalogService Unit Tests (Single-Doc + TTL Cache + Invalidation + ETag)
// ---------------------------------------------------------------------------

test('catalogService uses single-doc catalog/hardware_catalog, 1 read on miss, 0 reads on hit, invalidates on write', async () => {
  resetCatalogTelemetryForTests();
  const mockDb = createMockDb();

  // Pre-populate catalog/hardware_catalog so first getCatalog does 1 read and 0 writes
  await mockDb.db.collection('catalog').doc('hardware_catalog').set({
    boards: [
      { id: 'raspberry-pi', name: 'Raspberry Pi', description: 'Pi', language: 'Python' },
    ],
    components: [
      { id: 'led', name: 'LED', Icon: 'led', category: 'Output', supportedBoards: ['raspberry-pi'] },
    ],
    version: '1.0.0',
    updatedAt: '2026-12-01T00:00:00.000Z',
    updatedBy: 'seed-test',
  });
  mockDb.resetCounts();

  // Cache miss -> exactly 1 Firestore read
  const first = await getCatalog(mockDb.db);
  assert.equal(mockDb.reads, 1);
  assert.equal(mockDb.writes, 0);
  assert.equal(first.payload.source, 'firestore');
  assert.equal(first.payload.boards.length, 1);

  // Cache hit within TTL -> 0 additional Firestore reads
  const second = await getCatalog(mockDb.db);
  assert.equal(mockDb.reads, 1);
  assert.equal(second.payload.source, 'memory-cache');
  assert.equal(second.etag, first.etag);

  const statsAfterHit = getCatalogStats();
  assert.equal(statsAfterHit.firestoreReads, 1);
  assert.equal(statsAfterHit.cacheHits, 1);

  // Deterministic ETag check
  const recomputed = computeCatalogEtag(first.payload);
  assert.equal(recomputed, first.etag);

  // Save/update catalog -> 1 Firestore write + immediate cache invalidation
  const updated = await updateCatalog(
    mockDb.db,
    {
      boards: [
        { id: 'raspberry-pi', name: 'Raspberry Pi', description: 'Pi', language: 'Python' },
        { id: 'arduino', name: 'Arduino Uno', description: 'Uno', language: 'C++' },
      ],
      components: [
        {
          id: 'led',
          name: 'LED',
          Icon: 'led',
          category: 'Output',
          supportedBoards: ['raspberry-pi', 'arduino'],
        },
      ],
    },
    'super-admin-1'
  );
  assert.equal(mockDb.writes, 1);
  assert.notEqual(updated.etag, first.etag);
  assert.equal(getCatalogStats().isCached, false);

  // Next read after invalidation hits Firestore (1 read) and observes new board count
  const third = await getCatalog(mockDb.db);
  assert.equal(mockDb.reads, 2);
  assert.equal(third.payload.boards.length, 2);
  assert.equal(third.etag, updated.etag);
});

// ---------------------------------------------------------------------------
// 3. quotaService Unit Tests (Month Rollover)
// ---------------------------------------------------------------------------

test('quotaService resets aiTokensUsed and aiRequestsUsed cleanly on monthKey rollover', async () => {
  clearUsageCache();
  const mockDb = createMockDb();
  const currentMonth = getCurrentMonthKey();

  await mockDb.db.collection('users').doc('user-rollover').set({
    uid: 'user-rollover',
    plan: 'explorer',
    usage: {
      monthKey: '2024-01',
      aiRequestsUsed: 60,
      aiTokensUsed: 25000,
      compileJobsUsed: 12,
      updatedAt: '2024-01-31T23:59:59.000Z',
    },
  });

  const quota = await checkAiQuota(mockDb.db, 'user-rollover', 'explorer');
  assert.equal(quota.allowed, true);
  assert.equal(quota.usage.monthKey, currentMonth);
  assert.equal(quota.usedTokens, 0);
  assert.equal(quota.usedRequests, 0);

  // Verify persisted rollover in Firestore
  const savedSnap = await mockDb.db.collection('users').doc('user-rollover').get();
  assert.equal(savedSnap.data()?.usage?.monthKey, currentMonth);
  assert.equal(savedSnap.data()?.usage?.aiTokensUsed, 0);
  assert.equal(savedSnap.data()?.usage?.aiRequestsUsed, 0);

  // Now simulate stale monthKey again directly before recordAiUsage
  clearUsageCache();
  await mockDb.db.collection('users').doc('user-rollover').set({
    uid: 'user-rollover',
    plan: 'explorer',
    usage: {
      monthKey: '2024-02',
      aiRequestsUsed: 59,
      aiTokensUsed: 24999,
      compileJobsUsed: 5,
    },
  });
  await recordAiUsage(mockDb.db, 'user-rollover', 750);
  const postRecordSnap = await mockDb.db.collection('users').doc('user-rollover').get();
  assert.equal(postRecordSnap.data()?.usage?.monthKey, currentMonth);
  assert.equal(postRecordSnap.data()?.usage?.aiRequestsUsed, 1);
  assert.equal(postRecordSnap.data()?.usage?.aiTokensUsed, 750);
});

// ---------------------------------------------------------------------------
// 4. Express /api/* Integration Tests
// ---------------------------------------------------------------------------

test('Express /api/* integration: plans, catalog ETag/304, auth bootstrap, classroom, AI 25K quota, RBAC, and projectLimit', async () => {
  resetCatalogTelemetryForTests();
  clearUsageCache();

  const mockDb = createMockDb();
  const tokens: Record<string, MockTokenUser> = {
    'tok-student': {
      uid: 'stu-1',
      email: 'student@example.com',
      email_verified: true,
      role: 'student',
      schoolId: 'school-a',
      plan: 'explorer',
      name: 'Student One',
    },
    'tok-school-admin': {
      uid: 'sch-admin-1',
      email: 'admin@school-a.edu',
      email_verified: true,
      role: 'school_admin',
      schoolId: 'school-a',
      plan: 'school',
      name: 'School A Admin',
    },
    'tok-super-admin': {
      uid: 'sup-admin-1',
      email: 'super@hardwarelab.io',
      email_verified: true,
      role: 'super_admin',
      schoolId: null,
      plan: 'pro',
      name: 'Super Admin',
    },
  };
  const { auth } = createMockAuth(tokens);
  const aiMock = createMockAiProvider(1000);

  // Seed catalog & multi-school api_logs
  await mockDb.db.collection('catalog').doc('hardware_catalog').set({
    boards: [{ id: 'raspberry-pi', name: 'Raspberry Pi 4', description: 'Pi 4', language: 'Python' }],
    components: [
      { id: 'led', name: 'LED', Icon: 'led', category: 'Output', supportedBoards: ['raspberry-pi'] },
    ],
    version: 'v-initial',
    updatedAt: '2026-12-01T00:00:00.000Z',
    updatedBy: 'seed',
  });

  await mockDb.db.collection('api_logs').add({
    transactionId: 'txn-school-a',
    userId: 'stu-1',
    schoolId: 'school-a',
    apiEndpoint: '/api/getComponentSuggestionsForPi',
    llmProvider: 'gemini',
    modelUsed: 'gemini-4-argon',
    isSuccess: true,
    durationMs: 120,
    tokenUsage: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
    timestamp: admin.firestore.Timestamp.fromMillis(Date.now() - 2000),
  });
  await mockDb.db.collection('api_logs').add({
    transactionId: 'txn-school-b',
    userId: 'stu-b',
    schoolId: 'school-b',
    apiEndpoint: '/api/getComponentSuggestionsForPi',
    llmProvider: 'gemini',
    modelUsed: 'gemini-4-argon',
    isSuccess: true,
    durationMs: 140,
    tokenUsage: { inputTokens: 200, outputTokens: 100, totalTokens: 300 },
    timestamp: admin.firestore.Timestamp.fromMillis(Date.now() - 1000),
  });

  const app = createApp({ db: mockDb.db, auth, aiProvider: aiMock.provider });

  // 1. GET /api/plans
  const plansRes = await injectRequest(app, { path: '/api/plans' });
  assert.equal(plansRes.status, 200);
  const plansJson = plansRes.json<any>();
  const explorerPlan = plansJson.plans.find((p: any) => p.plan === 'explorer');
  assert.equal(explorerPlan.monthlyTokens, 25000);
  assert.equal(explorerPlan.projectLimit, 5);
  assert.match(plansJson.hardwareRestrictionNote, /deferred/i);

  // 2. GET /api/catalog (200 + ETag) -> GET /api/catalog with If-None-Match (304)
  const catRes = await injectRequest(app, { path: '/api/catalog' });
  assert.equal(catRes.status, 200);
  const etag = catRes.headers['etag'] as string | undefined;
  assert.ok(etag && etag.startsWith('W/"'));
  const catBody = catRes.json<any>();
  assert.equal(catBody.boards.length, 1);

  const cat304Res = await injectRequest(app, {
    path: '/api/catalog',
    headers: { 'If-None-Match': etag },
  });
  assert.equal(cat304Res.status, 304);

  // 3. POST /api/auth/bootstrap -> 401 without Bearer token, 200 with valid token
  const unauthBootstrap = await injectRequest(app, {
    method: 'POST',
    path: '/api/auth/bootstrap',
  });
  assert.equal(unauthBootstrap.status, 401);

  const authBootstrap = await injectRequest(app, {
    method: 'POST',
    path: '/api/auth/bootstrap',
    headers: {
      Authorization: 'Bearer tok-student',
      'Content-Type': 'application/json',
    },
    body: {},
  });
  assert.equal(authBootstrap.status, 200);
  const bootJson = authBootstrap.json<any>();
  assert.equal(bootJson.profile.uid, 'stu-1');
  assert.equal(bootJson.profile.plan, 'explorer');
  assert.equal(bootJson.profile.projectLimit, 5);
  assert.equal(bootJson.quota.tokenLimit, 25000);
  assert.equal(bootJson.quota.allowed, true);

  // 4. GET /api/classroom/status -> placeholder payload
  const classRes = await injectRequest(app, {
    path: '/api/classroom/status',
    headers: { Authorization: 'Bearer tok-student' },
  });
  assert.equal(classRes.status, 200);
  const classJson = classRes.json<any>();
  assert.equal(classJson.status, 'placeholder');
  assert.equal(classJson.linked, false);
  assert.equal(classJson.available, false);

  // 5. POST /api/getComponentSuggestionsForPi below 25K succeeds and increments usage
  const aiOkRes = await injectRequest(app, {
    method: 'POST',
    path: '/api/getComponentSuggestionsForPi',
    headers: {
      Authorization: 'Bearer tok-student',
      'Content-Type': 'application/json',
    },
    body: { idea: 'Blink LED', availableIds: ['led'] },
  });
  assert.equal(aiOkRes.status, 200);
  assert.equal(aiMock.getCallCount(), 1);
  const stuSnapAfterAi = await mockDb.db.collection('users').doc('stu-1').get();
  assert.equal(stuSnapAfterAi.data()?.usage?.aiTokensUsed, 1000);
  assert.equal(stuSnapAfterAi.data()?.usage?.aiRequestsUsed, 1);

  // Exceed 25K tokens -> 429 QUOTA_EXCEEDED WITHOUT invoking LLM
  clearUsageCache();
  await mockDb.db.collection('users').doc('stu-1').update({
    'usage.aiTokensUsed': 25000,
  });

  const aiBlockedRes = await injectRequest(app, {
    method: 'POST',
    path: '/api/getComponentSuggestionsForPi',
    headers: {
      Authorization: 'Bearer tok-student',
      'Content-Type': 'application/json',
    },
    body: { idea: 'Another LED', availableIds: ['led'] },
  });
  assert.equal(aiBlockedRes.status, 429);
  const blockedJson = aiBlockedRes.json<any>();
  assert.equal(blockedJson.code, 'QUOTA_EXCEEDED');
  assert.equal(aiMock.getCallCount(), 1); // LLM NOT invoked!

  // Also verify /api/profile/quota reflects allowed === false at top-level
  const quotaStatusRes = await injectRequest(app, {
    path: '/api/profile/quota',
    headers: { Authorization: 'Bearer tok-student' },
  });
  assert.equal(quotaStatusRes.status, 200);
  const quotaStatusJson = quotaStatusRes.json<any>();
  assert.equal(quotaStatusJson.allowed, false);
  assert.equal(quotaStatusJson.usedTokens, 25000);
  assert.equal(quotaStatusJson.tokenLimit, 25000);

  // 6. RBAC checks: student -> 403, school_admin -> scoped logs + 403 catalog, super_admin -> global logs + 200 catalog
  const studentLogsRes = await injectRequest(app, {
    path: '/api/api-logs',
    headers: { Authorization: 'Bearer tok-student' },
  });
  assert.equal(studentLogsRes.status, 403);
  assert.equal(studentLogsRes.json<any>().code, 'FORBIDDEN_ROLE');

  const studentCatPutRes = await injectRequest(app, {
    method: 'PUT',
    path: '/api/admin/catalog',
    headers: {
      Authorization: 'Bearer tok-student',
      'Content-Type': 'application/json',
    },
    body: { boards: catBody.boards, components: catBody.components },
  });
  assert.equal(studentCatPutRes.status, 403);
  assert.equal(studentCatPutRes.json<any>().code, 'FORBIDDEN_ROLE');

  const schoolLogsRes = await injectRequest(app, {
    path: '/api/api-logs',
    headers: { Authorization: 'Bearer tok-school-admin' },
  });
  assert.equal(schoolLogsRes.status, 200);
  const schoolLogsJson = schoolLogsRes.json<any>();
  assert.ok(schoolLogsJson.logs.length >= 1);
  assert.ok(schoolLogsJson.logs.every((l: any) => l.schoolId === 'school-a'));

  const schoolCatPutRes = await injectRequest(app, {
    method: 'PUT',
    path: '/api/admin/catalog',
    headers: {
      Authorization: 'Bearer tok-school-admin',
      'Content-Type': 'application/json',
    },
    body: { boards: catBody.boards, components: catBody.components },
  });
  assert.equal(schoolCatPutRes.status, 403);
  assert.equal(schoolCatPutRes.json<any>().code, 'FORBIDDEN_ROLE');

  const superLogsRes = await injectRequest(app, {
    path: '/api/api-logs',
    headers: { Authorization: 'Bearer tok-super-admin' },
  });
  assert.equal(superLogsRes.status, 200);
  const superLogsJson = superLogsRes.json<any>();
  const seenSchools = new Set(superLogsJson.logs.map((l: any) => l.schoolId));
  assert.ok(seenSchools.has('school-a') && seenSchools.has('school-b'));

  const superCatPutRes = await injectRequest(app, {
    method: 'PUT',
    path: '/api/admin/catalog',
    headers: {
      Authorization: 'Bearer tok-super-admin',
      'Content-Type': 'application/json',
    },
    body: {
      boards: [
        ...catBody.boards,
        { id: 'esp32', name: 'ESP32', description: 'ESP32', language: 'C++' },
      ],
      components: catBody.components,
    },
  });
  assert.equal(superCatPutRes.status, 200);
  const updatedEtag = superCatPutRes.headers['etag'] as string | undefined;
  assert.ok(updatedEtag && updatedEtag !== etag);

  // 7. POST /api/projects enforces explorer projectLimit = 5
  let fifthId = '';
  for (let i = 1; i <= 5; i++) {
    const saveRes = await injectRequest(app, {
      method: 'POST',
      path: '/api/projects',
      headers: {
        Authorization: 'Bearer tok-student',
        'Content-Type': 'application/json',
      },
      body: {
        name: `Project ${i}`,
        boardType: 'raspberry-pi',
        isPublic: false,
        state: { droppedComponents: [], projectData: null, projectIdea: '', suggestedComponents: {} },
      },
    });
    assert.equal(saveRes.status, 201);
    const savedDoc = saveRes.json<any>();
    if (i === 5) fifthId = savedDoc.id;
  }

  const sixthRes = await injectRequest(app, {
    method: 'POST',
    path: '/api/projects',
    headers: {
      Authorization: 'Bearer tok-student',
      'Content-Type': 'application/json',
    },
    body: {
      name: 'Project 6 (Over Limit)',
      boardType: 'raspberry-pi',
      isPublic: false,
      state: { droppedComponents: [], projectData: null, projectIdea: '', suggestedComponents: {} },
    },
  });
  assert.equal(sixthRes.status, 403);
  const sixthJson = sixthRes.json<any>();
  assert.equal(sixthJson.code, 'PROJECT_LIMIT_REACHED');
  assert.equal(sixthJson.projectCount, 5);
  assert.equal(sixthJson.projectLimit, 5);

  // Deleting one project decrements projectCount and allows saving again
  const delRes = await injectRequest(app, {
    method: 'DELETE',
    path: `/api/projects/${fifthId}`,
    headers: { Authorization: 'Bearer tok-student' },
  });
  assert.equal(delRes.status, 204);

  const retrySaveRes = await injectRequest(app, {
    method: 'POST',
    path: '/api/projects',
    headers: {
      Authorization: 'Bearer tok-student',
      'Content-Type': 'application/json',
    },
    body: {
      name: 'Project 5 Replacement',
      boardType: 'raspberry-pi',
      isPublic: false,
      state: { droppedComponents: [], projectData: null, projectIdea: '', suggestedComponents: {} },
    },
  });
  assert.equal(retrySaveRes.status, 201);
});
