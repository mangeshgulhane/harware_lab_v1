// backend/src/index.ts
import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import * as admin from 'firebase-admin';
import { AIProvider } from './providers/types';
import { PromptFactory } from './services/promptFactory';
import { GeminiProvider } from './providers/geminiProvider';
import { OpenAICompatibleProvider } from './providers/openAICompatibleProvider';
import {
  ApiLog,
  ApiLogsResponse,
  PlanTier,
  SavedProject,
  UserProfile,
  UserRole,
} from '../../types';
import { initFirebaseAdmin } from './config/firebaseAdmin';
import {
  getPlanQuota,
  HARDWARE_RESTRICTION_NOTE,
  isValidPlanTier,
  PLAN_QUOTAS,
} from './config/plans';
import {
  AuthContextUser,
  AuthenticatedRequest,
  optionalAuth,
  requireAuth,
  VALID_USER_ROLES,
} from './middleware/auth';
import { requireRole } from './middleware/rbac';
import {
  CatalogValidationError,
  getCatalog,
  getCatalogStats,
  updateCatalog,
} from './services/catalogService';
import {
  checkAiQuota,
  createEmptyUsage,
  invalidateUsageCache,
  recordAiUsage,
} from './services/quotaService';

dotenv.config();

export interface AppDependencies {
  db?: admin.firestore.Firestore | null;
  auth?: admin.auth.Auth | null;
  aiProvider?: AIProvider;
}

class ProjectLimitError extends Error {
  projectCount: number;
  projectLimit: number;
  constructor(projectCount: number, projectLimit: number) {
    super(`Project limit reached (${projectCount}/${projectLimit}). Upgrade your plan to save more projects.`);
    this.name = 'ProjectLimitError';
    this.projectCount = projectCount;
    this.projectLimit = projectLimit;
  }
}

const GOOGLE_CLASSROOM_PLACEHOLDER = {
  status: 'placeholder' as const,
  linked: false,
  message: 'Google Classroom integration coming soon (placeholder).',
};

const promptFactory = new PromptFactory();

function getAIProvider(): AIProvider {
  const provider = process.env.LLM_PROVIDER?.toLowerCase();
  switch (provider) {
    case 'openai': {
      const openaiApiKey = process.env.OPENAI_API_KEY;
      if (!openaiApiKey) {
        throw new Error("OPENAI_API_KEY not found in .env for 'openai' provider");
      }
      return new OpenAICompatibleProvider(
        openaiApiKey,
        'https://api.openai.com/v1',
        'gpt-4-turbo',
        promptFactory
      );
    }
    case 'ollama': {
      const ollamaBaseUrl = process.env.OLLAMA_BASE_URL;
      const ollamaModel = process.env.OLLAMA_MODEL;
      if (!ollamaBaseUrl) {
        throw new Error("OLLAMA_BASE_URL not found in .env for 'ollama' provider");
      }
      if (!ollamaModel) {
        throw new Error("OLLAMA_MODEL not found in .env for 'ollama' provider");
      }
      return new OpenAICompatibleProvider(undefined, ollamaBaseUrl, ollamaModel, promptFactory);
    }
    case 'gemini':
    default: {
      const geminiModel = process.env.GEMINI_MODEL || 'gemini-4-argon';
      const authMode = process.env.GEMINI_AUTH_MODE?.toLowerCase();

      if (authMode === 'vertex') {
        return new GeminiProvider(
          {
            vertexai: true,
            project: process.env.GOOGLE_CLOUD_PROJECT,
            location: process.env.GOOGLE_CLOUD_LOCATION || 'global',
            model: geminiModel,
          },
          promptFactory
        );
      }

      const geminiApiKey = process.env.API_KEY;
      if (!geminiApiKey) {
        throw new Error('API_KEY (for Gemini) not found in .env');
      }
      return new GeminiProvider(
        {
          apiKey: geminiApiKey,
          model: geminiModel,
        },
        promptFactory
      );
    }
  }
}

function getProviderLogMetadata(): { llmProvider: string; modelUsed: string } {
  const llmProvider = process.env.LLM_PROVIDER?.toLowerCase() || 'gemini';
  let modelUsed = '';
  if (llmProvider === 'gemini') modelUsed = process.env.GEMINI_MODEL || 'gemini-4-argon';
  else if (llmProvider === 'ollama') modelUsed = process.env.OLLAMA_MODEL || 'unknown';
  else if (llmProvider === 'openai') modelUsed = 'gpt-4-turbo';
  return { llmProvider, modelUsed };
}

function extractTokenUsage(usageMetadata: any) {
  if (!usageMetadata) return null;
  const inputTokens = Number(usageMetadata.promptTokenCount) || 0;
  const outputTokens = Number(usageMetadata.candidatesTokenCount) || 0;
  const totalTokens = Number(usageMetadata.totalTokenCount) || inputTokens + outputTokens;
  return { inputTokens, outputTokens, totalTokens };
}

function etagMatches(ifNoneMatchHeader: string | undefined, currentEtag: string): boolean {
  if (!ifNoneMatchHeader) return false;
  const candidates = ifNoneMatchHeader.split(',').map((item) => item.trim());
  return candidates.includes(currentEtag) || candidates.includes('*');
}

async function logApiCall(
  db: admin.firestore.Firestore | null,
  logData: Omit<ApiLog, 'logId' | 'timestamp'>
) {
  if (!db) return;
  try {
    await db.collection('api_logs').add({
      ...logData,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error('CRITICAL: Failed to write to api_logs collection:', error);
  }
}

async function canAccessProject(
  db: admin.firestore.Firestore,
  project: FirebaseFirestore.DocumentData,
  user: AuthContextUser | undefined,
  mode: 'read' | 'write'
): Promise<boolean> {
  if (mode === 'read' && project.isPublic === true) {
    return true;
  }
  if (!user) return false;
  if (project.userId === user.uid || user.role === 'super_admin') {
    return true;
  }

  if (mode === 'read') {
    if (user.role === 'school_admin' && user.schoolId && project.schoolId === user.schoolId) {
      return true;
    }
    if (user.role === 'teacher' && project.classroomId) {
      const userSnap = await db.collection('users').doc(user.uid).get();
      const classroomIds: string[] = Array.isArray(userSnap.data()?.classroomIds)
        ? userSnap.data()!.classroomIds
        : [];
      return classroomIds.includes(project.classroomId);
    }
  }

  return false;
}

export function createApp(deps?: AppDependencies): Express {
  const { db, auth } = deps
    ? { db: deps.db ?? null, auth: deps.auth ?? null }
    : initFirebaseAdmin();
  const resolveAIProvider = (): AIProvider => deps?.aiProvider ?? getAIProvider();

  const app = express();
  app.locals.firestoreDb = db;
  app.locals.firebaseAuth = auth;

  const allowedOrigins = (
    process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'If-None-Match'],
      exposedHeaders: ['ETag', 'Cache-Control'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));

  async function enforcePreFlightQuota(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<boolean> {
    const user = req.user!;
    const quota = await checkAiQuota(db, user.uid, user.plan);
    if (!quota.allowed) {
      res.status(429).json({
        error: `Monthly AI quota exceeded (${quota.usedTokens}/${quota.tokenLimit} tokens, ${quota.usedRequests}/${quota.requestLimit} requests). Resets at ${quota.resetsAt}.`,
        code: 'QUOTA_EXCEEDED',
        quota: {
          allowed: quota.allowed,
          usedTokens: quota.usedTokens,
          tokenLimit: quota.tokenLimit,
          usedRequests: quota.usedRequests,
          requestLimit: quota.requestLimit,
          resetsAt: quota.resetsAt,
        },
      });
      return false;
    }
    return true;
  }

  async function handleAIRequest(
    req: AuthenticatedRequest,
    res: Response,
    handler: (provider: AIProvider, body: any) => Promise<any>
  ) {
    const startTime = Date.now();
    let isSuccess = false;
    let errorDetails: object | null = null;
    let usageMetadata: any = null;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { transactionId, retryAttempt, ...payload } = req.body || {};
    const user = req.user!;

    try {
      const withinQuota = await enforcePreFlightQuota(req, res);
      if (!withinQuota) return;

      const aiProvider = resolveAIProvider();
      const providerResult = await handler(aiProvider, req.body);

      usageMetadata = providerResult.usageMetadata;
      isSuccess = true;

      const tokenUsage = extractTokenUsage(usageMetadata);
      await recordAiUsage(db, user.uid, tokenUsage?.totalTokens ?? 0).catch((err) => {
        console.error('Failed to record AI usage:', err);
      });

      res.json(providerResult.data);
    } catch (error) {
      isSuccess = false;
      console.error(`Error in AI endpoint ${req.path}:`, error);
      const message = error instanceof Error ? error.message : 'An unknown error occurred.';
      errorDetails = {
        message,
        name: error instanceof Error ? error.name : 'UnknownError',
      };
      res.status(500).json({
        error: `An error occurred while calling the AI provider: ${message}`,
      });
    } finally {
      if (db && (isSuccess || errorDetails !== null)) {
        const durationMs = Date.now() - startTime;
        const { llmProvider, modelUsed } = getProviderLogMetadata();
        const logData: Omit<ApiLog, 'logId' | 'timestamp'> = {
          transactionId: transactionId || `no-txn-${Date.now()}`,
          retryAttempt: retryAttempt || 1,
          userId: user.uid,
          schoolId: user.schoolId ?? null,
          apiEndpoint: req.path,
          llmProvider,
          modelUsed,
          isSuccess,
          durationMs,
          tokenUsage: extractTokenUsage(usageMetadata),
          requestPayloadSummary: {
            idea: payload.projectIdea,
            componentDisplayNames: (payload.components || []).map((c: any) => c.displayName),
            hasErrors: !!payload.errors,
            boardName: payload.boardName,
          },
          errorDetails,
        };
        logApiCall(db, logData);
      }
    }
  }

  // --- Public Routes ---
  app.get('/', (_req: Request, res: Response) => {
    res.send('Unified Backend Service is running.');
  });

  app.get('/api/plans', (_req: Request, res: Response) => {
    res.json({
      plans: Object.values(PLAN_QUOTAS),
      hardwareRestrictionNote: HARDWARE_RESTRICTION_NOTE,
    });
  });

  app.get('/api/catalog', async (req: Request, res: Response) => {
    try {
      const result = await getCatalog(db);
      res.setHeader('ETag', result.etag);
      res.setHeader('Cache-Control', result.cacheControl);

      const ifNoneMatch = req.headers['if-none-match'];
      if (typeof ifNoneMatch === 'string' && etagMatches(ifNoneMatch, result.etag)) {
        return res.status(304).end();
      }

      return res.json(result.payload);
    } catch (error) {
      console.error('Error serving hardware catalog:', error);
      return res.status(500).json({ error: 'Failed to load hardware catalog.' });
    }
  });

  app.get('/api/community-projects', async (_req: Request, res: Response) => {
    if (!db) {
      return res.status(503).json({ error: 'Database service is not configured.' });
    }
    try {
      const snapshot = await db
        .collection('projects')
        .where('isPublic', '==', true)
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get();

      const projects: SavedProject[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name,
          author: data.author,
          isPublic: true,
          boardType: data.boardType,
          createdAt: data.createdAt,
          state: data.state,
        } as SavedProject;
      });

      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
      return res.json(projects);
    } catch (error) {
      console.error('Error fetching community projects:', error);
      return res.status(500).json({ error: 'Failed to fetch community projects.' });
    }
  });

  // --- Auth & Profile Routes ---
  app.post(
    '/api/auth/bootstrap',
    requireAuth({ allowUnverified: true }),
    async (req: AuthenticatedRequest, res: Response) => {
      if (!db || !auth) {
        return res.status(503).json({
          error: 'Authentication or database service is not configured.',
          code: 'AUTH_NOT_CONFIGURED',
        });
      }

      try {
        const authUser = req.user!;
        const userRef = db.collection('users').doc(authUser.uid);
        const userSnap = await userRef.get();
        const existing = userSnap.exists ? userSnap.data() : undefined;
        const nowIso = new Date().toISOString();

        const role: UserRole =
          existing?.role && VALID_USER_ROLES.includes(existing.role)
            ? existing.role
            : authUser.role;
        const plan: PlanTier = isValidPlanTier(existing?.plan)
          ? existing!.plan
          : authUser.plan;
        const schoolId: string | null =
          existing && existing.schoolId !== undefined
            ? existing.schoolId
            : authUser.schoolId;

        const planQuota = getPlanQuota(plan);
        const projectLimit =
          typeof existing?.projectLimit === 'number'
            ? existing.projectLimit
            : planQuota.projectLimit;
        const projectCount =
          typeof existing?.projectCount === 'number' ? existing.projectCount : 0;
        const classroomIds: string[] = Array.isArray(existing?.classroomIds)
          ? existing.classroomIds
          : [];
        const googleClassroom =
          existing?.googleClassroom || GOOGLE_CLASSROOM_PLACEHOLDER;

        const displayName =
          (typeof authUser.claims.name === 'string' && authUser.claims.name) ||
          (typeof req.body?.displayName === 'string' && req.body.displayName) ||
          existing?.displayName ||
          null;
        const photoURL =
          (typeof authUser.claims.picture === 'string' && authUser.claims.picture) ||
          existing?.photoURL ||
          null;

        const profile: UserProfile = {
          uid: authUser.uid,
          email: authUser.email || existing?.email || '',
          displayName,
          photoURL,
          emailVerified: authUser.emailVerified,
          role,
          schoolId,
          classroomIds,
          plan,
          projectCount,
          projectLimit,
          usage: existing?.usage || createEmptyUsage(),
          googleClassroom,
          createdAt: existing?.createdAt || nowIso,
          updatedAt: nowIso,
        };

        await userRef.set(profile, { merge: true });

        // Sync Firebase custom claims if not yet present on token
        const hasClaims =
          Boolean(authUser.claims.role) && Boolean(authUser.claims.plan);
        if (!hasClaims) {
          await auth.setCustomUserClaims(authUser.uid, {
            role,
            schoolId: schoolId ?? null,
            plan,
            claimsVersion:
              typeof authUser.claims.claimsVersion === 'number'
                ? authUser.claims.claimsVersion
                : 1,
          });
        }

        invalidateUsageCache(authUser.uid);
        const quota = await checkAiQuota(db, authUser.uid, plan);
        profile.usage = quota.usage;

        const permissions = {
          canAccessAdmin: role === 'school_admin' || role === 'super_admin',
          canEditCatalog: role === 'super_admin',
          canGenerateCatalogWithAi: ['teacher', 'school_admin', 'super_admin'].includes(
            role
          ),
          canManageUsers: role === 'super_admin',
        };

        return res.json({ profile, quota, permissions });
      } catch (error) {
        console.error('Error bootstrapping user profile:', error);
        return res.status(500).json({ error: 'Failed to bootstrap user profile.' });
      }
    }
  );

  app.get(
    '/api/profile/quota',
    requireAuth(),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const user = req.user!;
        const quotaStatus = await checkAiQuota(db, user.uid, user.plan);
        return res.json({
          plan: quotaStatus.plan,
          quota: getPlanQuota(quotaStatus.plan),
          usage: quotaStatus.usage,
          resetsAt: quotaStatus.resetsAt,
          allowed: quotaStatus.allowed,
          usedTokens: quotaStatus.usedTokens,
          tokenLimit: quotaStatus.tokenLimit,
          usedRequests: quotaStatus.usedRequests,
          requestLimit: quotaStatus.requestLimit,
          compileJobsUsed: quotaStatus.compileJobsUsed,
          compileLimit: quotaStatus.compileLimit,
          status: quotaStatus,
        });
      } catch (error) {
        console.error('Error fetching profile quota:', error);
        return res.status(500).json({ error: 'Failed to fetch user quota.' });
      }
    }
  );

  app.get('/api/classroom/status', requireAuth(), (_req: AuthenticatedRequest, res: Response) => {
    return res.json({
      status: 'placeholder',
      linked: false,
      available: false,
      provider: 'google_classroom',
      message:
        'Google Classroom integration coming soon (placeholder). Roster import and assignment sync will be enabled in a future release.',
      plannedFeatures: [
        'Import Classroom Roster',
        'Sync Hardware Assignments',
        'Turn-In Lab Snapshots',
      ],
    });
  });

  // --- Protected AI Endpoints ---
  app.post(
    '/api/checkProjectFeasibility',
    requireAuth(),
    async (req: AuthenticatedRequest, res: Response) => {
      const startTime = Date.now();
      let isSuccess = false;
      let errorDetails: object | null = null;
      let usageMetadata: any = null;
      const { projectIdea, availableComponentIds, transactionId } = req.body || {};
      const user = req.user!;

      try {
        const withinQuota = await enforcePreFlightQuota(req, res);
        if (!withinQuota) return;

        const aiProvider = resolveAIProvider();
        const providerResult = await aiProvider.checkProjectFeasibility(
          projectIdea,
          availableComponentIds
        );

        usageMetadata = providerResult.usageMetadata;
        isSuccess = true;

        const tokenUsage = extractTokenUsage(usageMetadata);
        await recordAiUsage(db, user.uid, tokenUsage?.totalTokens ?? 0).catch((err) => {
          console.error('Failed to record AI usage:', err);
        });

        if (!providerResult.data.isFeasible) {
          res.status(422).json(providerResult.data.missingComponent);
        } else {
          res.json({ feasible: true });
        }
      } catch (error) {
        isSuccess = false;
        console.error('Error in /api/checkProjectFeasibility:', error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        errorDetails = {
          message,
          name: error instanceof Error ? error.name : 'UnknownError',
        };
        res.status(500).json({ error: `An error occurred during feasibility check: ${message}` });
      } finally {
        if (db && (isSuccess || errorDetails !== null)) {
          const durationMs = Date.now() - startTime;
          const { llmProvider, modelUsed } = getProviderLogMetadata();
          const logData: Omit<ApiLog, 'logId' | 'timestamp'> = {
            transactionId: transactionId || `no-txn-${Date.now()}`,
            retryAttempt: 1,
            userId: user.uid,
            schoolId: user.schoolId ?? null,
            apiEndpoint: req.path,
            llmProvider,
            modelUsed,
            isSuccess,
            durationMs,
            tokenUsage: extractTokenUsage(usageMetadata),
            requestPayloadSummary: { idea: projectIdea },
            errorDetails,
          };
          logApiCall(db, logData);
        }
      }
    }
  );

  app.post('/api/getComponentSuggestionsForPi', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.getComponentSuggestionsForPi(body.idea, body.availableIds)
    )
  );
  app.post('/api/getUnifiedProjectInfo', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.getUnifiedProjectInfo(
        body.components,
        body.projectIdea,
        body.boardId,
        body.boardName,
        body.boardPinout,
        body.errors
      )
    )
  );
  app.post('/api/getComponentSuggestionsForArduino', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.getComponentSuggestionsForArduino(body.idea, body.availableIds)
    )
  );
  app.post('/api/getArduinoUnifiedProjectInfo', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.getArduinoUnifiedProjectInfo(
        body.components,
        body.projectIdea,
        body.boardId,
        body.boardName,
        body.boardPinout,
        body.errors
      )
    )
  );
  app.post('/api/getProjectScaffoldForPi', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.getProjectScaffoldForPi(
        body.projectIdea,
        body.availableComponents,
        body.boardId,
        body.boardName,
        body.boardPinout,
        body.errors
      )
    )
  );
  app.post('/api/getProjectScaffoldForArduino', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.getProjectScaffoldForArduino(
        body.projectIdea,
        body.availableComponents,
        body.boardId,
        body.boardName,
        body.boardPinout,
        body.errors
      )
    )
  );
  app.post(
    '/api/getComponentDetails',
    requireAuth(),
    requireRole(['teacher', 'school_admin', 'super_admin']),
    (req, res) =>
      handleAIRequest(req, res, (provider, body) =>
        provider.getComponentDetails(body.componentName)
      )
  );
  app.post(
    '/api/getBoardDetails',
    requireAuth(),
    requireRole(['teacher', 'school_admin', 'super_admin']),
    (req, res) =>
      handleAIRequest(req, res, (provider, body) =>
        provider.getBoardDetails(body.boardName, body.additionalPrompt)
      )
  );
  app.post(
    '/api/getBoardNameSuggestions',
    requireAuth(),
    requireRole(['teacher', 'school_admin', 'super_admin']),
    (req, res) =>
      handleAIRequest(req, res, (provider, body) =>
        provider.getBoardNameSuggestions(body.query)
      )
  );
  app.post('/api/evaluateChallengeSolution', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.evaluateChallengeSolution(
        body.goal,
        body.successCondition,
        body.components,
        body.connections,
        body.code,
        body.boardName
      )
    )
  );
  app.post('/api/getChallengeHint', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.getChallengeHint(
        body.goal,
        body.components,
        body.connections,
        body.code,
        body.boardName
      )
    )
  );
  app.post('/api/updateSimulationFromCode', requireAuth(), (req, res) =>
    handleAIRequest(req, res, (provider, body) =>
      provider.updateSimulationFromCode(
        body.userCode,
        body.components,
        body.connections,
        body.board
      )
    )
  );

  // --- Protected Admin Routes ---
  app.put(
    '/api/admin/catalog',
    requireAuth(),
    requireRole(['super_admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      if (!db) {
        return res.status(503).json({ error: 'Database service is not configured.' });
      }
      try {
        const result = await updateCatalog(db, req.body, req.user!.uid);
        db.collection('admin_audit_logs')
          .add({
            action: 'UPDATE_HARDWARE_CATALOG',
            actorUid: req.user!.uid,
            version: result.payload.version,
            boardCount: result.payload.boards.length,
            componentCount: result.payload.components.length,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
          })
          .catch((err) => console.error('Failed to write catalog audit log:', err));

        res.setHeader('ETag', result.etag);
        res.setHeader('Cache-Control', result.cacheControl);
        return res.json(result.payload);
      } catch (error) {
        if (error instanceof CatalogValidationError) {
          return res.status(error.statusCode).json({
            error: error.message,
            code: error.code,
          });
        }
        console.error('Error updating catalog:', error);
        return res.status(500).json({ error: 'Failed to update hardware catalog.' });
      }
    }
  );

  app.get(
    '/api/admin/catalog/stats',
    requireAuth(),
    requireRole(['school_admin', 'super_admin']),
    (_req: AuthenticatedRequest, res: Response) => {
      return res.json(getCatalogStats());
    }
  );

  app.get(
    '/api/api-logs',
    requireAuth(),
    requireRole(['school_admin', 'super_admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      if (!db) {
        return res.status(503).json({ error: 'Database service is not configured.' });
      }
      try {
        const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
        const cursorIso =
          typeof req.query.cursor === 'string' && req.query.cursor.trim()
            ? req.query.cursor.trim()
            : null;

        let query: admin.firestore.Query = db.collection('api_logs');

        if (req.user!.role === 'school_admin') {
          if (!req.user!.schoolId) {
            return res.status(403).json({
              error: 'School admin account is not bound to a schoolId.',
              code: 'MISSING_SCHOOL_ID',
            });
          }
          query = query.where('schoolId', '==', req.user!.schoolId);
        }

        query = query.orderBy('timestamp', 'desc').limit(limit);

        if (cursorIso) {
          const parsedDate = new Date(cursorIso);
          if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({ error: 'Invalid cursor timestamp.' });
          }
          query = query.startAfter(admin.firestore.Timestamp.fromDate(parsedDate));
        }

        const snapshot = await query.get();
        const logs: ApiLog[] = snapshot.docs.map((doc) => {
          const data = doc.data();
          const sanitizedError = data.errorDetails
            ? {
                message: data.errorDetails.message,
                name: data.errorDetails.name,
              }
            : null;
          return {
            logId: doc.id,
            transactionId: data.transactionId,
            userId: data.userId,
            schoolId: data.schoolId ?? null,
            apiEndpoint: data.apiEndpoint,
            llmProvider: data.llmProvider,
            modelUsed: data.modelUsed,
            isSuccess: Boolean(data.isSuccess),
            durationMs: Number(data.durationMs) || 0,
            tokenUsage: data.tokenUsage ?? null,
            retryAttempt: data.retryAttempt,
            requestPayloadSummary: data.requestPayloadSummary,
            errorDetails: sanitizedError,
            timestamp: data.timestamp?.toDate
              ? data.timestamp.toDate().toISOString()
              : new Date().toISOString(),
          };
        });

        const nextCursor = logs.length === limit ? logs[logs.length - 1].timestamp : null;
        const responseBody: ApiLogsResponse = { logs, nextCursor };
        return res.json(responseBody);
      } catch (error) {
        console.error('Error fetching API logs:', error);
        return res.status(500).json({ error: 'Failed to fetch API logs.' });
      }
    }
  );

  app.post(
    '/api/admin/users/:uid/role',
    requireAuth(),
    requireRole(['super_admin']),
    async (req: AuthenticatedRequest, res: Response) => {
      if (!db || !auth) {
        return res.status(503).json({
          error: 'Authentication or database service is not configured.',
        });
      }

      const targetUid = req.params.uid;
      const { role, plan, schoolId } = req.body || {};

      if (!VALID_USER_ROLES.includes(role)) {
        return res.status(400).json({
          error: `Invalid role. Allowed roles: ${VALID_USER_ROLES.join(', ')}`,
          code: 'INVALID_ROLE',
        });
      }

      if (plan !== undefined && !isValidPlanTier(plan)) {
        return res.status(400).json({
          error: 'Invalid plan tier.',
          code: 'INVALID_PLAN',
        });
      }

      try {
        const userRecord = await auth.getUser(targetUid);
        const userRef = db.collection('users').doc(targetUid);
        const userSnap = await userRef.get();
        const existingData = userSnap.exists ? userSnap.data() : undefined;

        const nextPlan: PlanTier = isValidPlanTier(plan)
          ? plan
          : isValidPlanTier(existingData?.plan)
          ? existingData!.plan
          : 'explorer';

        const nextSchoolId: string | null =
          schoolId !== undefined
            ? typeof schoolId === 'string' && schoolId.trim()
              ? schoolId.trim()
              : null
            : typeof existingData?.schoolId === 'string'
            ? existingData.schoolId
            : null;

        const claimsVersion = (Number(userRecord.customClaims?.claimsVersion) || 0) + 1;

        await auth.setCustomUserClaims(targetUid, {
          role,
          schoolId: nextSchoolId,
          plan: nextPlan,
          claimsVersion,
        });

        const nowIso = new Date().toISOString();
        const projectLimit = getPlanQuota(nextPlan).projectLimit;

        await userRef.set(
          {
            uid: targetUid,
            email: userRecord.email || existingData?.email || '',
            role,
            plan: nextPlan,
            schoolId: nextSchoolId,
            projectLimit,
            updatedAt: nowIso,
            ...(userSnap.exists ? {} : { projectCount: 0, createdAt: nowIso }),
          },
          { merge: true }
        );

        invalidateUsageCache(targetUid);

        await db.collection('admin_audit_logs').add({
          action: 'SET_USER_ROLE',
          actorUid: req.user!.uid,
          targetUid,
          role,
          plan: nextPlan,
          schoolId: nextSchoolId,
          claimsVersion,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
        });

        return res.json({
          uid: targetUid,
          role,
          plan: nextPlan,
          schoolId: nextSchoolId,
          projectLimit,
          claimsVersion,
        });
      } catch (error: any) {
        if (error?.code === 'auth/user-not-found') {
          return res.status(404).json({ error: 'Target user not found.', code: 'USER_NOT_FOUND' });
        }
        console.error('Error updating user role:', error);
        return res.status(500).json({ error: 'Failed to update user role.' });
      }
    }
  );

  // --- Protected Project Persistence Routes ---
  app.get('/api/projects', requireAuth(), async (req: AuthenticatedRequest, res: Response) => {
    if (!db) {
      return res.status(503).json({
        error: 'Database service is not configured. Please check server logs for setup instructions.',
      });
    }

    const { boardType } = req.query;
    try {
      let query: admin.firestore.Query = db
        .collection('projects')
        .where('userId', '==', req.user!.uid);

      if (typeof boardType === 'string' && boardType.trim()) {
        query = query.where('boardType', '==', boardType.trim());
      }

      const snapshot = await query.limit(50).get();
      const projects: SavedProject[] = snapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() } as SavedProject)
      );
      return res.json(projects);
    } catch (error) {
      console.error('Error fetching projects:', error);
      return res.status(500).json({ error: 'Failed to fetch projects.' });
    }
  });

  app.get('/api/projects/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (!db) {
      return res.status(503).json({ error: 'Database service is not configured.' });
    }

    try {
      const projectRef = db.collection('projects').doc(req.params.id);
      const doc = await projectRef.get();
      if (!doc.exists) {
        return res.status(404).json({ error: 'Project not found.' });
      }

      const data = doc.data()!;
      const allowed = await canAccessProject(db, data, req.user, 'read');
      if (!allowed) {
        if (!req.user) {
          return res.status(401).json({
            error: 'Authentication required to view this project.',
            code: 'AUTH_REQUIRED',
          });
        }
        return res.status(403).json({
          error: 'Access denied to this project.',
          code: 'FORBIDDEN_PROJECT',
        });
      }

      return res.json({ id: doc.id, ...data });
    } catch (error) {
      console.error('Error fetching project:', error);
      return res.status(500).json({ error: 'Failed to fetch project.' });
    }
  });

  app.post('/api/projects', requireAuth(), async (req: AuthenticatedRequest, res: Response) => {
    if (!db) {
      return res.status(503).json({
        error: 'Database service is not configured. Please check server logs for setup instructions.',
      });
    }

    const user = req.user!;
    try {
      const { id: _ignoredId, userId: _ignoredUserId, schoolId: _ignoredSchoolId, ...projectData } =
        req.body || {};

      const saved = await db.runTransaction(async (transaction) => {
        const userRef = db.collection('users').doc(user.uid);
        const userSnap = await transaction.get(userRef);
        const userData = userSnap.exists ? userSnap.data() : undefined;

        const plan: PlanTier = isValidPlanTier(userData?.plan)
          ? userData!.plan
          : user.plan;
        const projectLimit =
          typeof userData?.projectLimit === 'number'
            ? userData.projectLimit
            : getPlanQuota(plan).projectLimit;
        const projectCount =
          typeof userData?.projectCount === 'number' ? userData.projectCount : 0;

        if (projectCount >= projectLimit) {
          throw new ProjectLimitError(projectCount, projectLimit);
        }

        const nowIso = new Date().toISOString();
        const projectRef = db.collection('projects').doc();
        const docPayload = {
          ...projectData,
          userId: user.uid,
          schoolId: user.schoolId ?? null,
          createdAt: projectData.createdAt || nowIso,
          updatedAt: nowIso,
        };

        transaction.set(projectRef, docPayload);
        transaction.set(
          userRef,
          {
            uid: user.uid,
            email: user.email || userData?.email || '',
            role: userData?.role || user.role,
            plan,
            projectLimit,
            projectCount: projectCount + 1,
            updatedAt: nowIso,
            ...(userSnap.exists ? {} : { createdAt: nowIso }),
          },
          { merge: true }
        );

        return { id: projectRef.id, ...docPayload };
      });

      return res.status(201).json(saved);
    } catch (error) {
      if (error instanceof ProjectLimitError) {
        return res.status(403).json({
          error: error.message,
          code: 'PROJECT_LIMIT_REACHED',
          projectCount: error.projectCount,
          projectLimit: error.projectLimit,
        });
      }
      console.error('Error saving new project:', error);
      return res.status(500).json({ error: 'Failed to save project.' });
    }
  });

  app.put('/api/projects/:id', requireAuth(), async (req: AuthenticatedRequest, res: Response) => {
    if (!db) {
      return res.status(503).json({
        error: 'Database service is not configured. Please check server logs for setup instructions.',
      });
    }

    try {
      const projectId = req.params.id;
      const projectRef = db.collection('projects').doc(projectId);
      const doc = await projectRef.get();
      if (!doc.exists) {
        return res.status(404).json({ error: 'Project not found.' });
      }

      const existing = doc.data()!;
      const allowed = await canAccessProject(db, existing, req.user, 'write');
      if (!allowed) {
        return res.status(403).json({
          error: 'Access denied to update this project.',
          code: 'FORBIDDEN_PROJECT',
        });
      }

      const {
        id: _ignoredId,
        userId: _ignoredUserId,
        schoolId: _ignoredSchoolId,
        createdAt: _ignoredCreatedAt,
        ...updatePayload
      } = req.body || {};

      const nowIso = new Date().toISOString();
      const merged = {
        ...updatePayload,
        updatedAt: nowIso,
      };

      await projectRef.set(merged, { merge: true });
      return res.status(200).json({ id: projectId, ...existing, ...merged });
    } catch (error) {
      console.error('Error updating project:', error);
      return res.status(500).json({ error: 'Failed to update project.' });
    }
  });

  app.delete('/api/projects/:id', requireAuth(), async (req: AuthenticatedRequest, res: Response) => {
    if (!db) {
      return res.status(503).json({
        error: 'Database service is not configured. Please check server logs for setup instructions.',
      });
    }

    try {
      const projectId = req.params.id;
      const projectRef = db.collection('projects').doc(projectId);

      const result = await db.runTransaction(async (transaction) => {
        const doc = await transaction.get(projectRef);
        if (!doc.exists) {
          return { status: 404 as const };
        }

        const existing = doc.data()!;
        const isOwnerOrSuper =
          existing.userId === req.user!.uid || req.user!.role === 'super_admin';
        if (!isOwnerOrSuper) {
          return { status: 403 as const };
        }

        const ownerUid = typeof existing.userId === 'string' ? existing.userId : req.user!.uid;
        const ownerRef = db.collection('users').doc(ownerUid);
        const ownerSnap = await transaction.get(ownerRef);

        transaction.delete(projectRef);

        if (ownerSnap.exists) {
          const currentCount = Number(ownerSnap.data()?.projectCount) || 0;
          transaction.update(ownerRef, {
            projectCount: Math.max(0, currentCount - 1),
            updatedAt: new Date().toISOString(),
          });
        }

        return { status: 204 as const };
      });

      if (result.status === 404) {
        return res.status(404).json({ error: 'Project not found.' });
      }
      if (result.status === 403) {
        return res.status(403).json({
          error: 'Access denied to delete this project.',
          code: 'FORBIDDEN_PROJECT',
        });
      }

      return res.status(204).send();
    } catch (error) {
      console.error('Error deleting project:', error);
      return res.status(500).json({ error: 'Failed to delete project.' });
    }
  });

  return app;
}

const app = createApp();
const port = process.env.PORT || 3001;

if (require.main === module) {
  app.listen(port, () => {
    console.log(`[server]: Unified Backend Service is running at http://localhost:${port}`);
  });
}

export { app };
export default app;
