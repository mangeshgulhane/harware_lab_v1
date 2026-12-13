import type {
  UnifiedGeminiResponse,
  DroppedComponent,
  BoardPin,
  ProjectScaffoldResponse,
  Component,
  Connection,
  ChallengeEvaluationResponse,
  HintResponse,
  CodeUpdateResponse,
  Board,
  WiringError,
  SavedProject,
  ApiLog,
  ApiLogsResponse,
  AdminData,
  CatalogPayload,
  PlanQuotaConfig,
  UserProfile,
  UserUsageStats,
} from '../types';

// --- UNIFIED BACKEND URL ---
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL?.trim() || 'http://localhost:3001';
// ---------------------------

export type TokenProvider = (forceRefresh?: boolean) => Promise<string | null>;

export interface QuotaSummary {
  allowed?: boolean;
  plan?: string;
  usedTokens: number;
  tokenLimit: number;
  usedRequests: number;
  requestLimit: number;
  compilesUsed?: number;
  compileJobsUsed?: number;
  compileLimit?: number;
  resetsAt?: string;
}

export interface BootstrapResponse {
  profile: UserProfile;
  quota: QuotaSummary;
  permissions?: {
    canAccessAdmin?: boolean;
    canEditCatalog?: boolean;
  };
}

export interface QuotaResponse {
  plan: string;
  quota: PlanQuotaConfig;
  usage: UserUsageStats;
  resetsAt?: string;
  allowed?: boolean;
  usedTokens?: number;
  tokenLimit?: number;
  usedRequests?: number;
  requestLimit?: number;
}

export interface ClassroomPlaceholderStatus {
  status: 'placeholder';
  linked: boolean;
  message: string;
}

export interface AuthApiHandlers {
  onUnauthorized?: () => void;
  onQuotaUpdated?: (quota?: Partial<QuotaSummary>) => void;
  onEmailNotVerified?: () => void;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: any;
  quota?: QuotaSummary;

  constructor(message: string, status: number, code?: string, details?: any, quota?: QuotaSummary) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.quota = quota;
  }
}

let tokenProvider: TokenProvider | null = null;
let authHandlers: AuthApiHandlers = {};

export function registerTokenProvider(provider: TokenProvider | null): void {
  tokenProvider = provider;
}

export function registerAuthHandlers(handlers: AuthApiHandlers): void {
  authHandlers = handlers;
}

async function getAuthHeader(forceRefresh = false): Promise<Record<string, string>> {
  if (!tokenProvider) return {};
  try {
    const token = await tokenProvider(forceRefresh);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function buildUrl(baseUrl: string, endpoint: string, method: string, body?: any): string {
  let url = `${baseUrl}/api${endpoint}`;
  if (method === 'GET' && body && typeof body === 'object') {
    const params = new URLSearchParams();
    Object.entries(body).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }
  return url;
}

async function parseErrorResponse(response: Response, url: string): Promise<Error> {
  const errorBody = await response.text();
  let parsedError: any = null;

  try {
    parsedError = errorBody ? JSON.parse(errorBody) : null;
  } catch {
    parsedError = null;
  }

  // Handle feasibility check failure specifically
  if (response.status === 422) {
    if (parsedError) {
      const feasibilityError = new ApiError(
        parsedError.reason || parsedError.error || 'Project is not feasible.',
        422,
        parsedError.code,
        parsedError
      );
      return feasibilityError;
    }
    return new ApiError(`Project not feasible: ${errorBody}`, 422);
  }

  if (response.status === 429) {
    const quotaData = parsedError?.quota as QuotaSummary | undefined;
    if (quotaData) {
      authHandlers.onQuotaUpdated?.(quotaData);
    } else {
      authHandlers.onQuotaUpdated?.();
    }
    return new ApiError(
      parsedError?.error || 'Monthly AI quota exceeded. Please check your plan limits in Profile.',
      429,
      parsedError?.code || 'QUOTA_EXCEEDED',
      parsedError,
      quotaData
    );
  }

  if (response.status === 403 && parsedError?.code === 'EMAIL_NOT_VERIFIED') {
    authHandlers.onEmailNotVerified?.();
  }

  console.error('API Error Body:', errorBody);
  const message =
    parsedError?.error ||
    parsedError?.message ||
    `API error! Status: ${response.status} from ${url}`;
  return new ApiError(message, response.status, parsedError?.code, parsedError);
}

interface CallApiOptions {
  retryOn401?: boolean;
  trackAiUsage?: boolean;
  extraHeaders?: Record<string, string>;
}

// Helper function to handle API calls to a specific base URL
async function callApi<T>(
  baseUrl: string,
  endpoint: string,
  method: 'POST' | 'PUT' | 'GET' | 'DELETE',
  body?: any,
  opts: CallApiOptions = {}
): Promise<T> {
  const { retryOn401 = true, trackAiUsage = false, extraHeaders = {} } = opts;
  const authHeaders = await getAuthHeader(false);

  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...extraHeaders,
    },
  };
  if (body && method !== 'GET') {
    options.body = JSON.stringify(body);
  }

  const url = buildUrl(baseUrl, endpoint, method, body);

  try {
    let response = await fetch(url, options);

    if (response.status === 401 && retryOn401 && tokenProvider) {
      const refreshedHeaders = await getAuthHeader(true);
      if (refreshedHeaders.Authorization) {
        response = await fetch(url, {
          ...options,
          headers: {
            ...(options.headers as Record<string, string>),
            ...refreshedHeaders,
          },
        });
      }
      if (response.status === 401) {
        authHandlers.onUnauthorized?.();
      }
    } else if (response.status === 401) {
      authHandlers.onUnauthorized?.();
    }

    if (!response.ok) {
      throw await parseErrorResponse(response, url);
    }

    if (response.status === 204) {
      return {} as T;
    }

    const data = await response.json();
    if (trackAiUsage) {
      authHandlers.onQuotaUpdated?.();
    }
    return data;
  } catch (error) {
    console.error(`Error calling endpoint ${endpoint} on ${baseUrl}:`, error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('An unknown network error occurred.');
  }
}

// --- Auth, Plans, Quota & Classroom Endpoints ---
export const bootstrapAuth = (): Promise<BootstrapResponse> => {
  return callApi<BootstrapResponse>(BACKEND_URL, '/auth/bootstrap', 'POST', {});
};

export const fetchPlans = async (): Promise<{
  plans: PlanQuotaConfig[];
  hardwareRestrictionNote?: string;
}> => {
  const result = await callApi<PlanQuotaConfig[] | { plans: PlanQuotaConfig[]; hardwareRestrictionNote?: string }>(
    BACKEND_URL,
    '/plans',
    'GET'
  );
  if (Array.isArray(result)) {
    return {
      plans: result,
      hardwareRestrictionNote: result[0]?.hardwareRestrictionNote,
    };
  }
  return {
    plans: Array.isArray(result?.plans) ? result.plans : [],
    hardwareRestrictionNote:
      result?.hardwareRestrictionNote || result?.plans?.[0]?.hardwareRestrictionNote,
  };
};

export const fetchQuota = (): Promise<QuotaResponse> => {
  return callApi<QuotaResponse>(BACKEND_URL, '/profile/quota', 'GET');
};

export const fetchClassroomPlaceholderStatus = (): Promise<ClassroomPlaceholderStatus> => {
  return callApi<ClassroomPlaceholderStatus>(BACKEND_URL, '/classroom/status', 'GET');
};

// --- Hardware Catalog Endpoints (ETag-cached) ---
export const fetchCatalog = async (
  etag?: string | null
): Promise<
  | { notModified: true; etag: string | null }
  | { notModified: false; catalog: CatalogPayload; etag: string | null }
> => {
  const authHeaders = await getAuthHeader(false);
  const headers: Record<string, string> = {
    ...authHeaders,
  };
  if (etag) {
    headers['If-None-Match'] = etag;
  }

  const url = `${BACKEND_URL}/api/catalog`;
  const response = await fetch(url, { method: 'GET', headers });

  if (response.status === 304) {
    return { notModified: true, etag: response.headers.get('ETag') || etag || null };
  }

  if (!response.ok) {
    throw await parseErrorResponse(response, url);
  }

  const catalog = (await response.json()) as CatalogPayload;
  const responseEtag =
    response.headers.get('ETag') ||
    (catalog.version ? `W/"${catalog.version}"` : null);

  return {
    notModified: false,
    catalog,
    etag: responseEtag,
  };
};

export const updateAdminCatalog = async (
  data: AdminData
): Promise<{ catalog: CatalogPayload; etag: string | null }> => {
  const url = `${BACKEND_URL}/api/admin/catalog`;
  const sendRequest = async (forceRefresh = false) => {
    const authHeaders = await getAuthHeader(forceRefresh);
    return fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({
        boards: data.boards,
        components: data.components,
      }),
    });
  };

  let response = await sendRequest(false);
  if (response.status === 401 && tokenProvider) {
    response = await sendRequest(true);
    if (response.status === 401) {
      authHandlers.onUnauthorized?.();
    }
  } else if (response.status === 401) {
    authHandlers.onUnauthorized?.();
  }

  if (!response.ok) {
    throw await parseErrorResponse(response, url);
  }

  const catalog = (await response.json()) as CatalogPayload;
  const etag =
    response.headers.get('ETag') ||
    (catalog.version ? `W/"${catalog.version}"` : null);
  return { catalog, etag };
};

// --- Project Persistence (Calls BACKEND_URL) ---
export const loadProjects = (boardType: string): Promise<SavedProject[]> => {
  return callApi<SavedProject[]>(BACKEND_URL, '/projects', 'GET', { boardType });
};

export const loadCommunityProjects = (): Promise<SavedProject[]> => {
  return callApi<SavedProject[]>(BACKEND_URL, '/community-projects', 'GET');
};

export const saveProject = async (project: SavedProject): Promise<SavedProject> => {
  if (project.id && !project.id.startsWith('proj_')) {
    await callApi(BACKEND_URL, `/projects/${project.id}`, 'PUT', project);
    return project;
  } else {
    const { id, ...newProjectData } = project;
    return callApi(BACKEND_URL, '/projects', 'POST', newProjectData);
  }
};

export const deleteProject = (projectId: string): Promise<void> => {
  return callApi(BACKEND_URL, `/projects/${projectId}`, 'DELETE');
};

// --- Admin & Reporting Endpoints ---
export const loadApiLogs = async (options?: {
  cursor?: string | null;
  limit?: number;
}): Promise<ApiLogsResponse> => {
  const result = await callApi<ApiLogsResponse | ApiLog[]>(
    BACKEND_URL,
    '/api-logs',
    'GET',
    options
  );
  if (Array.isArray(result)) {
    return { logs: result, nextCursor: null };
  }
  return {
    logs: Array.isArray(result?.logs) ? result.logs : [],
    nextCursor: result?.nextCursor ?? null,
  };
};

// --- AI/LLM Endpoints (Calls BACKEND_URL) ---
export const checkProjectFeasibility = async (
  projectIdea: string,
  availableComponentIds: string[],
  transactionId: string
): Promise<{ feasible: boolean }> => {
  return callApi(
    BACKEND_URL,
    '/checkProjectFeasibility',
    'POST',
    { projectIdea, availableComponentIds, transactionId },
    { trackAiUsage: true }
  );
};

export const getComponentSuggestionsForPi = async (
  idea: string,
  availableIds: string[],
  transactionId: string
): Promise<{ id: string; count: number }[]> => {
  const result = await callApi<{ components: { id: string; count: number }[] }>(
    BACKEND_URL,
    '/getComponentSuggestionsForPi',
    'POST',
    { idea, availableIds, transactionId, retryAttempt: 1 },
    { trackAiUsage: true }
  );
  return result.components || [];
};

export const getUnifiedProjectInfo = async (
  components: DroppedComponent[],
  projectIdea: string,
  boardId: string,
  boardName: string,
  boardPinout: { name: string }[],
  errors: WiringError[] | undefined,
  transactionId: string,
  retryAttempt: number
): Promise<UnifiedGeminiResponse> => {
  return callApi<UnifiedGeminiResponse>(
    BACKEND_URL,
    '/getUnifiedProjectInfo',
    'POST',
    { components, projectIdea, boardId, boardName, boardPinout, errors, transactionId, retryAttempt },
    { trackAiUsage: true }
  );
};

export const getComponentSuggestionsForArduino = async (
  idea: string,
  availableIds: string[],
  transactionId: string
): Promise<{ id: string; count: number }[]> => {
  const result = await callApi<{ components: { id: string; count: number }[] }>(
    BACKEND_URL,
    '/getComponentSuggestionsForArduino',
    'POST',
    { idea, availableIds, transactionId, retryAttempt: 1 },
    { trackAiUsage: true }
  );
  return result.components || [];
};

export const getArduinoUnifiedProjectInfo = async (
  components: DroppedComponent[],
  projectIdea: string,
  boardId: string,
  boardName: string,
  boardPinout: { name: string }[],
  errors: WiringError[] | undefined,
  transactionId: string,
  retryAttempt: number
): Promise<UnifiedGeminiResponse> => {
  return callApi<UnifiedGeminiResponse>(
    BACKEND_URL,
    '/getArduinoUnifiedProjectInfo',
    'POST',
    { components, projectIdea, boardId, boardName, boardPinout, errors, transactionId, retryAttempt },
    { trackAiUsage: true }
  );
};

export const getProjectScaffoldForPi = async (
  projectIdea: string,
  availableComponents: Component[],
  boardId: string,
  boardName: string,
  boardPinout: { name: string }[],
  errors: WiringError[] | undefined,
  transactionId: string,
  retryAttempt: number
): Promise<ProjectScaffoldResponse> => {
  return callApi<ProjectScaffoldResponse>(
    BACKEND_URL,
    '/getProjectScaffoldForPi',
    'POST',
    { projectIdea, availableComponents, boardId, boardName, boardPinout, errors, transactionId, retryAttempt },
    { trackAiUsage: true }
  );
};

export const getProjectScaffoldForArduino = async (
  projectIdea: string,
  availableComponents: Component[],
  boardId: string,
  boardName: string,
  boardPinout: { name: string }[],
  errors: WiringError[] | undefined,
  transactionId: string,
  retryAttempt: number
): Promise<ProjectScaffoldResponse> => {
  return callApi<ProjectScaffoldResponse>(
    BACKEND_URL,
    '/getProjectScaffoldForArduino',
    'POST',
    { projectIdea, availableComponents, boardId, boardName, boardPinout, errors, transactionId, retryAttempt },
    { trackAiUsage: true }
  );
};

export const getComponentDetails = async (
  componentName: string
): Promise<{
  description: string;
  voltage: string;
  pinout: { pin: string; description: string }[];
  svgIconString: string;
}> => {
  return callApi(
    BACKEND_URL,
    '/getComponentDetails',
    'POST',
    { componentName, transactionId: `admin-${Date.now()}` },
    { trackAiUsage: true }
  );
};

export const getBoardDetails = async (
  boardName: string,
  additionalPrompt?: string
): Promise<{
  description: string;
  language: 'Python' | 'C++';
  svgSchematicStrings: string[];
  pinout: BoardPin[];
}> => {
  return callApi(
    BACKEND_URL,
    '/getBoardDetails',
    'POST',
    { boardName, additionalPrompt, transactionId: `admin-${Date.now()}` },
    { trackAiUsage: true }
  );
};

export const getBoardNameSuggestions = async (query: string): Promise<string[]> => {
  const result = await callApi<{ suggestions: string[] }>(
    BACKEND_URL,
    '/getBoardNameSuggestions',
    'POST',
    { query, transactionId: `admin-${Date.now()}` },
    { trackAiUsage: true }
  );
  return result.suggestions || [];
};

export const evaluateChallengeSolution = async (
  goal: string,
  successCondition: string,
  components: DroppedComponent[],
  connections: Connection[],
  code: string,
  boardName: string,
  transactionId: string
): Promise<ChallengeEvaluationResponse> => {
  return callApi(
    BACKEND_URL,
    '/evaluateChallengeSolution',
    'POST',
    { goal, successCondition, components, connections, code, boardName, transactionId, retryAttempt: 1 },
    { trackAiUsage: true }
  );
};

export const getChallengeHint = async (
  goal: string,
  components: DroppedComponent[],
  connections: Connection[],
  code: string,
  boardName: string,
  transactionId: string
): Promise<HintResponse> => {
  return callApi(
    BACKEND_URL,
    '/getChallengeHint',
    'POST',
    { goal, components, connections, code, boardName, transactionId, retryAttempt: 1 },
    { trackAiUsage: true }
  );
};

export const updateSimulationFromCode = async (
  userCode: { filename: string; content: string }[],
  components: DroppedComponent[],
  connections: Connection[],
  board: Board,
  transactionId: string
): Promise<CodeUpdateResponse> => {
  return callApi(
    BACKEND_URL,
    '/updateSimulationFromCode',
    'POST',
    { userCode, components, connections, board, transactionId, retryAttempt: 1 },
    { trackAiUsage: true }
  );
};
