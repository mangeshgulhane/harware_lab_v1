import crypto from 'crypto';
import type * as admin from 'firebase-admin';
import type { Board, CatalogPayload, StoredComponent } from '../../../types';
import defaultCatalogSeed from '../data/defaultCatalog.json';

const CATALOG_COLLECTION = 'catalog';
const CATALOG_DOC_ID = 'hardware_catalog';

const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export interface CatalogResult {
  payload: CatalogPayload;
  etag: string;
  cacheControl: string;
}

export interface CatalogStats {
  firestoreReads: number;
  firestoreWrites: number;
  cacheHits: number;
  seedFallbacks: number;
  cacheTtlMs: number;
  isCached: boolean;
  cacheExpiresAt: string | null;
  currentEtag: string | null;
  currentVersion: string | null;
  boardCount: number;
  componentCount: number;
  lastUpdatedAt: string | null;
}

export class CatalogValidationError extends Error {
  statusCode = 400;
  code = 'INVALID_CATALOG_PAYLOAD';
  constructor(message: string) {
    super(message);
    this.name = 'CatalogValidationError';
  }
}

interface CacheEntry {
  payload: CatalogPayload;
  etag: string;
  expiresAt: number;
}

let memoryCache: CacheEntry | null = null;

// Telemetry counters for cost & cache verification
const telemetry = {
  firestoreReads: 0,
  firestoreWrites: 0,
  cacheHits: 0,
  seedFallbacks: 0,
};

function getCacheTtlMs(): number {
  const parsed = Number(process.env.CATALOG_CACHE_TTL_MS);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return parsed;
  }
  return DEFAULT_CACHE_TTL_MS;
}

function getCacheControlHeader(): string {
  const maxAgeSeconds = Math.max(0, Math.floor(getCacheTtlMs() / 1000));
  const swrSeconds = Math.max(maxAgeSeconds * 2, 600);
  return `public, max-age=${maxAgeSeconds || 300}, stale-while-revalidate=${swrSeconds}`;
}

export function computeCatalogEtag(payload: Pick<CatalogPayload, 'boards' | 'components' | 'version' | 'updatedAt'>): string {
  const canonical = JSON.stringify({
    version: payload.version,
    updatedAt: payload.updatedAt,
    boards: payload.boards,
    components: payload.components,
  });
  const hash = crypto.createHash('sha256').update(canonical).digest('hex');
  return `W/"${hash}"`;
}

export function getSeedCatalog(updatedBy = 'system-seed'): CatalogPayload {
  const seed = defaultCatalogSeed as {
    boards: Board[];
    components: StoredComponent[];
    version?: string;
  };
  return {
    boards: seed.boards || [],
    components: seed.components || [],
    version: seed.version || '1.0.0',
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy,
    source: 'seed',
  };
}

export function invalidateCatalogCache(): void {
  memoryCache = null;
}

export function resetCatalogTelemetryForTests(): void {
  memoryCache = null;
  telemetry.firestoreReads = 0;
  telemetry.firestoreWrites = 0;
  telemetry.cacheHits = 0;
  telemetry.seedFallbacks = 0;
}

function setMemoryCache(payload: CatalogPayload): CacheEntry {
  const ttlMs = getCacheTtlMs();
  const etag = computeCatalogEtag(payload);
  const entry: CacheEntry = {
    payload,
    etag,
    expiresAt: Date.now() + ttlMs,
  };
  if (ttlMs > 0) {
    memoryCache = entry;
  }
  return entry;
}

export async function getCatalog(db: admin.firestore.Firestore | null): Promise<CatalogResult> {
  const cacheControl = getCacheControlHeader();

  if (memoryCache && Date.now() < memoryCache.expiresAt) {
    telemetry.cacheHits += 1;
    return {
      payload: { ...memoryCache.payload, source: 'memory-cache' },
      etag: memoryCache.etag,
      cacheControl,
    };
  }

  if (!db) {
    telemetry.seedFallbacks += 1;
    const seedPayload = getSeedCatalog();
    const cached = setMemoryCache(seedPayload);
    return {
      payload: seedPayload,
      etag: cached.etag,
      cacheControl,
    };
  }

  try {
    const docRef = db.collection(CATALOG_COLLECTION).doc(CATALOG_DOC_ID);
    telemetry.firestoreReads += 1;
    const snapshot = await docRef.get();

    if (!snapshot.exists) {
      const nowIso = new Date().toISOString();
      const seed = getSeedCatalog('auto-seed');
      const docToWrite: Omit<CatalogPayload, 'source'> = {
        boards: seed.boards,
        components: seed.components,
        version: seed.version,
        updatedAt: nowIso,
        updatedBy: 'auto-seed',
      };
      await docRef.set(docToWrite);
      telemetry.firestoreWrites += 1;

      const seededPayload: CatalogPayload = { ...docToWrite, source: 'seed' };
      const cached = setMemoryCache(seededPayload);
      return {
        payload: seededPayload,
        etag: cached.etag,
        cacheControl,
      };
    }

    const data = snapshot.data() || {};
    const payload: CatalogPayload = {
      boards: Array.isArray(data.boards) ? (data.boards as Board[]) : [],
      components: Array.isArray(data.components) ? (data.components as StoredComponent[]) : [],
      version: typeof data.version === 'string' ? data.version : '1.0.0',
      updatedAt:
        typeof data.updatedAt === 'string'
          ? data.updatedAt
          : data.updatedAt?.toDate
          ? data.updatedAt.toDate().toISOString()
          : new Date().toISOString(),
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
      source: 'firestore',
    };

    const cached = setMemoryCache(payload);
    return {
      payload,
      etag: cached.etag,
      cacheControl,
    };
  } catch (error) {
    console.warn('[CatalogService] Firestore catalog read failed; falling back to defaultCatalog.json:', error);
    telemetry.seedFallbacks += 1;
    const seedPayload = getSeedCatalog('fallback-seed');
    const cached = setMemoryCache(seedPayload);
    return {
      payload: seedPayload,
      etag: cached.etag,
      cacheControl,
    };
  }
}

export function validateCatalogInput(input: unknown): {
  boards: Board[];
  components: StoredComponent[];
} {
  if (!input || typeof input !== 'object') {
    throw new CatalogValidationError('Catalog payload must be an object with boards and components.');
  }

  const { boards, components } = input as { boards?: unknown; components?: unknown };

  if (!Array.isArray(boards) || boards.length === 0) {
    throw new CatalogValidationError('Catalog must include a non-empty boards array.');
  }
  if (!Array.isArray(components)) {
    throw new CatalogValidationError('Catalog must include a components array.');
  }

  for (const board of boards) {
    if (!board || typeof board !== 'object') {
      throw new CatalogValidationError('Each board must be an object.');
    }
    const b = board as Partial<Board>;
    if (!b.id || typeof b.id !== 'string' || !b.name || typeof b.name !== 'string') {
      throw new CatalogValidationError('Each board requires string id and name.');
    }
    if (b.language !== 'Python' && b.language !== 'C++') {
      throw new CatalogValidationError(`Board "${b.id}" language must be "Python" or "C++".`);
    }
  }

  for (const component of components) {
    if (!component || typeof component !== 'object') {
      throw new CatalogValidationError('Each component must be an object.');
    }
    const c = component as Partial<StoredComponent>;
    if (!c.id || typeof c.id !== 'string' || !c.name || typeof c.name !== 'string') {
      throw new CatalogValidationError('Each component requires string id and name.');
    }
    if (!c.Icon || typeof c.Icon !== 'string') {
      throw new CatalogValidationError(`Component "${c.id}" requires a string Icon key.`);
    }
    if (!c.category || typeof c.category !== 'string') {
      throw new CatalogValidationError(`Component "${c.id}" requires a category.`);
    }
    if (!Array.isArray(c.supportedBoards)) {
      throw new CatalogValidationError(`Component "${c.id}" requires a supportedBoards array.`);
    }
  }

  return {
    boards: boards as Board[],
    components: components as StoredComponent[],
  };
}

export async function updateCatalog(
  db: admin.firestore.Firestore | null,
  input: unknown,
  updatedBy: string
): Promise<CatalogResult> {
  if (!db) {
    throw new Error('Database service is not configured.');
  }

  const { boards, components } = validateCatalogInput(input);
  const nowIso = new Date().toISOString();
  const version = `v-${Date.now()}`;

  const docData: Omit<CatalogPayload, 'source'> = {
    boards,
    components,
    version,
    updatedAt: nowIso,
    updatedBy,
  };

  await db.collection(CATALOG_COLLECTION).doc(CATALOG_DOC_ID).set(docData);
  telemetry.firestoreWrites += 1;

  // Immediate cache invalidation on write
  invalidateCatalogCache();

  const payload: CatalogPayload = {
    ...docData,
    source: 'firestore',
  };

  return {
    payload,
    etag: computeCatalogEtag(payload),
    cacheControl: getCacheControlHeader(),
  };
}

export function getCatalogStats(): CatalogStats {
  const seed = getSeedCatalog();
  const activePayload = memoryCache?.payload;

  return {
    firestoreReads: telemetry.firestoreReads,
    firestoreWrites: telemetry.firestoreWrites,
    cacheHits: telemetry.cacheHits,
    seedFallbacks: telemetry.seedFallbacks,
    cacheTtlMs: getCacheTtlMs(),
    isCached: Boolean(memoryCache && Date.now() < memoryCache.expiresAt),
    cacheExpiresAt: memoryCache ? new Date(memoryCache.expiresAt).toISOString() : null,
    currentEtag: memoryCache?.etag ?? null,
    currentVersion: activePayload?.version ?? seed.version,
    boardCount: activePayload ? activePayload.boards.length : seed.boards.length,
    componentCount: activePayload ? activePayload.components.length : seed.components.length,
    lastUpdatedAt: activePayload?.updatedAt ?? null,
  };
}
