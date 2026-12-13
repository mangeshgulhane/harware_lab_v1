# User Login, RBAC & Profile Architecture

**Document Status:** Proposed Architecture Specification  
**Target System:** AI Powered Interactive Hardware Lab™ (`frontend`, `backend`, `hardware-compiler-service`, Firestore)  
**Primary Author:** Auth Architecture (`@auth-architect`)  

---

## Executive Summary & Current-State Gap Analysis

An audit of the current codebase reveals that the platform operates without authentication, authorization, or multi-tenant user isolation. Every backend and frontend interaction relies on hardcoded placeholders or unauthenticated browser storage:

| Area | Current State in Codebase | Security / Product Risk | Target State |
| :--- | :--- | :--- | :--- |
| **User Identity** | [`backend/src/index.ts`](../backend/src/index.ts#L37) defines `const DUMMY_USER_ID = "Dummy"` and assigns it to all `api_logs` (L123, L182) and `projects` (L221, L292, L311, L331). | Any caller reads, overwrites, or deletes `"Dummy"` projects; impossible to attribute AI/compile spend to a user. | Verified Firebase Auth `uid` extracted from `Authorization: Bearer <idToken>`. |
| **Firebase Admin Init** | [`backend/src/index.ts`](../backend/src/index.ts#L18-L27) calls `require('../../serviceAccountKey.json')`. | Long-lived JSON key file risk; breaks Cloud Run ADC best practices. | Application Default Credentials (`admin.initializeApp()`) on Cloud Run + Firebase Auth Emulator locally. |
| **Admin & Logs API** | `GET /api/api-logs` ([`backend/src/index.ts`](../backend/src/index.ts#L256-L281)) has no auth check and uses `.limit(1000)`. | Publicly exposes AI usage logs, error stacks, and user prompt summaries (`requestPayloadSummary`). | Restricted to `super_admin` / scoped `school_admin`, cursor-paginated (`.limit(50)`), PII-redacted, 30-day TTL. |
| **Frontend Admin UI** | [`Home.tsx`](../Home.tsx#L268) exposes the `Admin` button unconditionally; [`App.tsx`](../App.tsx#L49-L54) renders `<AdminPage />` without a role check. | Any user can open [`AdminPage.tsx`](../components/admin/AdminPage.tsx) and [`ApiInsightsDashboard.tsx`](../components/admin/ApiInsightsDashboard.tsx). | Route + UI guarded by `claims.role` (`school_admin` / `super_admin`) and backed by API role middleware. |
| **Hardware Catalog** | [`data/store.ts`](../data/store.ts#L8-L45) persists `AdminData` (`boards`, `components`) in browser `localStorage` (`hardware_lab_admin_data`). | Admin edits exist only in one browser and never propagate to students or other devices. | Centralized Firestore `catalog_boards` & `catalog_components` collections with local cache fallback. |
| **API Clients** | [`services/apiService.ts`](../services/apiService.ts#L9-L59) and [`services/hardwareCompilerService.ts`](../services/hardwareCompilerService.ts#L191-L282) send no auth headers. | Neither the Express backend nor FastAPI Cloud Run compiler can verify caller identity or enforce quotas. | Both clients attach `Authorization: Bearer <idToken>` with automatic refresh on `401`. |
| **Profile Schema** | [`types.ts`](../types.ts#L310-L316) contains an unused `UserProfile` stub (`uid`, `email`, `plan`, `projectCount`, `projectLimit`). | Unused stub; lacks `role`, `schoolId`, `classroomIds`, `preferredBoardId`, quota burn counters, and minor consent fields. | Extended `UserProfile` interface backed by Firestore `users/{uid}` and React `AuthContext`. |

---

## 1. Authentication Flow & Providers

### 1.1 Identity Provider Strategy (Firebase Authentication)

Because `backend/package.json` already includes `firebase-admin` (`^12.1.0`) and Cloud Firestore is the system of record, **Firebase Authentication** is the natural identity provider. It handles OAuth2/OIDC token rotation, brute-force protection, email verification, and custom RBAC claims natively.

#### Supported Sign-In Methods

1. **Google Sign-In (`GoogleAuthProvider`) — Primary & 1-Click Google Classroom Ready**
   - **Why:** Most K-12 and university STEM deployments use Google Workspace for Education. Users sign in with one click using their existing school or personal Google account.
   - **Incremental OAuth Scopes for Google Classroom:**
     - **At login:** Request only minimal identity scopes (`openid`, `email`, `profile`). Do **not** request Google Classroom scopes at initial sign-in—requesting broad scopes upfront triggers Google OAuth consent warnings and violates data minimization for non-classroom users.
     - **On Classroom Link (opt-in):** When a `teacher` clicks *"Import Google Classroom Roster"* or a `student` clicks *"Sync Classroom"* inside Profile Settings, trigger `reauthenticateWithPopup` / `linkWithPopup` adding `https://www.googleapis.com/auth/classroom.courses.readonly` and `https://www.googleapis.com/auth/classroom.rosters.readonly` (and optionally `classroom.coursework.students` for assignment submission). Store the Classroom course link IDs in Firestore `classrooms/{classroomId}`, never persisting raw Google refresh tokens in client storage.
   - **Domain Hinting:** Support optional `?hd=<school-domain>` query param when schools share a branded lab link (`?school=oakridge.edu`) so Google Sign-In pre-selects the student's school account.

2. **Email & Password (`EmailAuthProvider`)**
   - Standard signup/login for individual makers, hobbyists, and schools without Google Workspace.
   - **Mandatory Email Verification:** Send `sendEmailVerification()` upon registration. Unverified email/password accounts may browse the Sandbox UI locally, but backend middleware rejects AI generation (`/api/*`), cloud compilation, and project writes with `403 EMAIL_NOT_VERIFIED` until `decodedToken.email_verified === true`.
   - Password reset handled via Firebase `sendPasswordResetEmail()`.

3. **Passwordless Email Link / Magic Link (`sendSignInLinkToEmail`)**
   - **Why:** Young students on shared lab tablets or Chromebooks frequently forget passwords. Magic Links eliminate password fatigue while still proving email ownership (`email_verified: true` automatically upon completion).
   - **Flow:**
     1. User enters email → frontend calls `sendSignInLinkToEmail(auth, email, actionCodeSettings)` with `url: window.location.origin + '/auth/callback'` and saves email in `sessionStorage` (`pendingMagicLinkEmail`).
     2. User clicks link in inbox → `App.tsx` detects `isSignInWithEmailLink(auth, window.location.href)` → calls `signInWithEmailLink(auth, email, window.location.href)` (prompting for email only if opened on a different browser/device).

### 1.2 End-to-End Authentication & Request Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant SPA as React SPA (AuthContext)
    participant FB as Firebase Auth
    participant API as Backend (Express /backend)
    participant Comp as Compiler (FastAPI Cloud Run)
    participant DB as Firestore

    User->>SPA: Clicks "Sign In with Google" / Email / Magic Link
    SPA->>FB: signInWithPopup / signInWithEmailAndPassword / signInWithEmailLink
    FB-->>SPA: UserCredential + Firebase ID Token (JWT, 1h TTL) + Refresh Token

    SPA->>API: POST /api/auth/bootstrap (Authorization: Bearer <idToken>)
    API->>FB: admin.auth().verifyIdToken(token, true)
    FB-->>API: DecodedIdToken (uid, email, email_verified, custom claims)
    API->>DB: Upsert users/{uid} (set default role='student', plan='explorer' if new)
    DB-->>API: UserProfile document
    API-->>SPA: 200 OK { profile, claims }

    Note over SPA,Comp: Authenticated Lab Session
    User->>SPA: Clicks "Generate Circuit" or "Save Project"
    SPA->>FB: currentUser.getIdToken() (auto-refreshes if <5m left)
    SPA->>API: POST /api/getUnifiedProjectInfo (Bearer <idToken>)
    API->>FB: verifyIdToken(token)
    API->>DB: Check users/{uid} monthly token quota & consent status
    API-->>SPA: AI Response + async api_logs & usage increment

    User->>SPA: Clicks "Compile & Flash"
    SPA->>Comp: POST /api/v1/compile/esp32 (Bearer <idToken>)
    Comp->>FB: verify_id_token(token) via firebase-admin
    Comp-->>SPA: CompileResponse (.bin Base64 + compileTimeMs)
```

### 1.3 Backend Firebase Admin Initialization & Token Middleware (`backend/src/index.ts`)

#### Step 1: Replace `serviceAccountKey.json` with Cloud Run ADC
Update [`backend/src/index.ts`](../backend/src/index.ts#L17-L28) to use Application Default Credentials (ADC) in production while keeping local fallback:

```typescript
// backend/src/index.ts
import * as admin from 'firebase-admin';

let db: admin.firestore.Firestore | null = null;
let auth: admin.auth.Auth | null = null;

try {
  // On Cloud Run, ADC automatically uses the attached Runtime Service Account.
  // Locally, set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_AUTH_EMULATOR_HOST.
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const serviceAccount = require(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  } else {
    admin.initializeApp({
      projectId: process.env.GOOGLE_CLOUD_PROJECT,
    });
  }
  db = admin.firestore();
  auth = admin.auth();
  console.log('Firebase Admin SDK (Firestore + Auth) initialized successfully.');
} catch (error) {
  console.error('CRITICAL: Failed to initialize Firebase Admin SDK:', error);
}
```

#### Step 2: JWT / ID Token Verification Middleware (`backend/src/middleware/auth.ts`)

Create a dedicated middleware module imported by `backend/src/index.ts` that completely eliminates `DUMMY_USER_ID`:

```typescript
// backend/src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';

export type UserRole = 'student' | 'teacher' | 'school_admin' | 'super_admin';

export interface AuthContextUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  schoolId: string | null;
  plan: 'explorer' | 'creator' | 'pro' | 'school';
  claims: admin.auth.DecodedIdToken;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthContextUser;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function mapDecodedToken(decoded: admin.auth.DecodedIdToken): AuthContextUser {
  const validRoles: UserRole[] = ['student', 'teacher', 'school_admin', 'super_admin'];
  const rawRole = decoded.role as UserRole | undefined;
  const role: UserRole = rawRole && validRoles.includes(rawRole) ? rawRole : 'student';

  return {
    uid: decoded.uid,
    email: decoded.email || '',
    emailVerified: Boolean(decoded.email_verified),
    role,
    schoolId: typeof decoded.schoolId === 'string' ? decoded.schoolId : null,
    plan: (decoded.plan as AuthContextUser['plan']) || 'explorer',
    claims: decoded,
  };
}

/**
 * Mandatory auth middleware. Rejects missing, expired, or revoked tokens with 401.
 * Enforces email verification for password accounts unless allowUnverified is true.
 */
export function requireAuth(options: { allowUnverified?: boolean } = {}) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        error: 'Authentication required.',
        code: 'AUTH_MISSING_TOKEN',
      });
    }

    try {
      // Second arg (checkRevoked = true) ensures disabled/signed-out tokens fail immediately.
      // For ultra-high-QPS routes, set false and rely on 1h token expiry + revocation on sensitive endpoints.
      const decoded = await admin.auth().verifyIdToken(token, false);
      const user = mapDecodedToken(decoded);

      if (!options.allowUnverified && !user.emailVerified) {
        return res.status(403).json({
          error: 'Please verify your email address before using AI or cloud save features.',
          code: 'EMAIL_NOT_VERIFIED',
        });
      }

      req.user = user;
      return next();
    } catch (err: any) {
      const code = err?.code === 'auth/id-token-expired' ? 'AUTH_TOKEN_EXPIRED' : 'AUTH_INVALID_TOKEN';
      return res.status(401).json({
        error: 'Invalid or expired authentication token.',
        code,
      });
    }
  };
}

/**
 * Optional auth middleware for public routes (e.g., GET /api/community-projects, GET /api/projects/:id).
 */
export async function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    const decoded = await admin.auth().verifyIdToken(token, false);
    req.user = mapDecodedToken(decoded);
  } catch {
    // Ignore invalid optional tokens; treat caller as anonymous
  }
  return next();
}
```

#### Step 3: Replacing `DUMMY_USER_ID` Across `backend/src/index.ts`

Every occurrence of `DUMMY_USER_ID` in [`backend/src/index.ts`](../backend/src/index.ts) is replaced as follows:

1. **CORS Configuration (Line 33):** Restrict origins and explicitly allow `Authorization` header:
   ```typescript
   const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000')
     .split(',')
     .map(o => o.trim());

   app.use(cors({
     origin: allowedOrigins,
     methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
     allowedHeaders: ['Content-Type', 'Authorization'],
     credentials: true,
   }));
   ```
2. **AI Endpoints (`handleAIRequest` & `/api/checkProjectFeasibility`, Lines 88–211):**
   - Mount `requireAuth()` (and `checkAiQuota()` from Section 3) before all AI endpoints.
   - Replace `userId: DUMMY_USER_ID` on lines 123 and 182 with `userId: req.user!.uid`, and also log `schoolId: req.user!.schoolId` in `api_logs`.
   - Restrict admin-only AI catalog generators (`/api/getComponentDetails`, `/api/getBoardDetails`, `/api/getBoardNameSuggestions`) to `requireRole(['super_admin', 'school_admin', 'teacher'])` (or `super_admin` for global catalog edits) so students cannot burn tokens generating arbitrary SVG board definitions.
3. **Project Persistence Routes (Lines 214–340):**
   - `GET /api/projects`: Protected by `requireAuth()`. Queries `.where('userId', '==', req.user!.uid)` (plus optional `boardType` filter and `.limit(50)`).
   - `GET /api/projects/:id` *(new endpoint)*: Protected by `optionalAuth`. Allows read if `doc.isPublic === true`, or if `req.user` is the owner, a `teacher` in the project's `classroomId`, or a `school_admin` in the project's `schoolId`.
   - `POST /api/projects`: Protected by `requireAuth()`. Runs a Firestore transaction that checks `userDoc.projectCount < userDoc.projectLimit`, sets `userId: req.user!.uid`, `schoolId: req.user!.schoolId`, `createdAt: FieldValue.serverTimestamp()`, and increments `users/{uid}.projectCount`.
   - `PUT /api/projects/:id`: Protected by `requireAuth()`. Verifies `doc.data()?.userId === req.user!.uid` (or `super_admin`), strips immutable fields (`delete projectData.userId; delete projectData.schoolId; delete projectData.createdAt;`), and sets `updatedAt: FieldValue.serverTimestamp()`.
   - `DELETE /api/projects/:id`: Protected by `requireAuth()`. Verifies ownership (`doc.data()?.userId === req.user!.uid` or `super_admin`) and atomically deletes the project + decrements `users/{uid}.projectCount` in a Firestore transaction.
   - `GET /api/community-projects`: Remains public (no login required to browse), sets `Cache-Control: public, max-age=60, s-maxage=300`, and strips any sensitive fields before returning.

#### Step 4: FastAPI Compiler Service Token Verification (`hardware-compiler-service/app/main.py`)
Currently [`hardware-compiler-service/app/main.py`](../hardware-compiler-service/app/main.py#L46-L52) uses `allow_origins=["*"]` and no auth. To prevent anonymous abuse of Cloud Run CPU (`arduino-cli` compilation):
- Add `firebase-admin` to `hardware-compiler-service/requirements.txt` and initialize `firebase_admin.initialize_app()` using Cloud Run ADC.
- Keep `GET /health` and `GET /api/v1/boards` public (for Cloud Run readiness probes and unauthenticated landing page metadata).
- Protect `POST /api/v1/compile/*` and `POST /api/v1/validate/raspberry-pi` with a FastAPI dependency `verify_firebase_token(authorization: str = Header(...))` returning `{ uid, role, schoolId, plan }`.
- Restrict `CORSMiddleware` `allow_origins` via `ALLOWED_ORIGINS` env var and explicitly allow `Authorization` header.

---

## 2. RBAC & Custom Claims

### 2.1 Role Definitions & Capability Matrix

| Capability / Resource | `student` (Default) | `teacher` | `school_admin` | `super_admin` |
| :--- | :---: | :---: | :---: | :---: |
| Use Sandbox & Academy (Local) | Yes | Yes | Yes | Yes |
| AI Circuit/Code Generation (within monthly quota) | Yes (verified + consented) | Yes | Yes | Yes |
| Cloud Compile (`hardware-compiler-service`) | Yes (within quota) | Yes | Yes | Yes |
| Own Projects (`GET`/`POST`/`PUT`/`DELETE /api/projects`) | Yes (up to `projectLimit`) | Yes | Yes | Yes |
| Publish to Public Community (`isPublic: true`) | Only if `>=13` & parental/school policy allows | Yes | Yes | Yes |
| View/Grade Classroom Student Projects | No | Own `classroomIds` only | All in `schoolId` | All |
| Manage Classrooms & Student Invite Codes | No | Own classrooms | All in `schoolId` | All |
| Manage School Users / Assign `teacher` Role | No | No | Within `schoolId` | Global |
| View API Insights (`/api/api-logs`) | No (`403`) | No (`403`) | Scoped to `schoolId` | Global |
| Admin Hardware Catalog (`boards`/`components` CRUD) | No (`403`) | Read-only + AI suggest | Read-only (or school overrides) | Full CRUD |
| Set Plan Tiers, Quotas, & `super_admin` Roles | No | No | No | Full Control |

### 2.2 Custom Claims Design (JWT Payload Budget)

Firebase Auth Custom Claims are embedded inside the signed JWT ID token (hard limit: **1,000 bytes**). Keep custom claims minimal and static/low-cardinality:

```typescript
// Stored on Firebase Auth User Record via admin.auth().setCustomUserClaims(uid, claims)
export interface FirebaseCustomClaims {
  role: 'student' | 'teacher' | 'school_admin' | 'super_admin';
  schoolId: string | null;   // Tenant boundary for multi-school isolation
  plan: 'explorer' | 'creator' | 'pro' | 'school';
  claimsVersion: number;     // Monotonic counter to detect stale tokens
}
```

> **Important:** Never put `classroomIds` (an unbounded array) or `consent` details into Custom Claims—store those in Firestore `users/{uid}` so the JWT never approaches the 1,000-byte limit.

### 2.3 Backend Authorization Flow & Middleware

```mermaid
flowchart TD
    Req["Incoming Request + Bearer JWT"] --> Verify{"requireAuth()<br/>verifyIdToken()"}
    Verify -- Missing/Expired/Invalid --> E401["401 Unauthorized"]
    Verify -- "emailVerified == false" --> E403V["403 EMAIL_NOT_VERIFIED"]
    Verify -- Valid --> RoleCheck{"requireRole(allowedRoles)"}
    RoleCheck -- "Role not allowed" --> E403R["403 FORBIDDEN"]
    RoleCheck -- Allowed --> ScopeCheck{"Resource Scope Check"}

    ScopeCheck -- "/api/api-logs" --> LogScope{"role == super_admin?"}
    LogScope -- Yes --> GlobalLogs["Query api_logs (limit 50 + cursor)"]
    LogScope -- "No (school_admin)" --> SchoolLogs["Query api_logs where schoolId == user.schoolId"]

    ScopeCheck -- "/api/projects/:id" --> ProjScope{"Owner OR Teacher(classroomId)<br/>OR SchoolAdmin(schoolId)<br/>OR (GET & isPublic)"}
    ProjScope -- Pass --> AllowProj["Execute Read/Write"]
    ProjScope -- Fail --> E404["404 / 403 Access Denied"]

    ScopeCheck -- "/api/admin/catalog/*" --> SuperOnly{"role == super_admin?"}
    SuperOnly -- Yes --> CatalogWrite["Write catalog_boards / catalog_components"]
    SuperOnly -- No --> E403C["403 FORBIDDEN"]
```

#### Express RBAC Middleware Implementation (`backend/src/middleware/rbac.ts`)

```typescript
// backend/src/middleware/rbac.ts
import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from './auth';

export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}.`,
        code: 'FORBIDDEN_ROLE',
      });
    }
    return next();
  };
}
```

#### Protecting Specific Routes in `backend/src/index.ts`

1. **Protecting `GET /api/api-logs`:**
   ```typescript
   app.get(
     '/api/api-logs',
     requireAuth(),
     requireRole(['school_admin', 'super_admin']),
     async (req: AuthenticatedRequest, res: Response) => {
       if (!db) return res.status(503).json({ error: 'Database service is not configured.' });

       const limit = Math.min(Number(req.query.limit) || 50, 200);
       const cursorIso = typeof req.query.cursor === 'string' ? req.query.cursor : null;

       let query: admin.firestore.Query = db.collection('api_logs');

       // Tenant isolation: school_admin can ONLY query their own school's logs
       if (req.user!.role === 'school_admin') {
         if (!req.user!.schoolId) {
           return res.status(403).json({ error: 'School admin account is not bound to a schoolId.' });
         }
         query = query.where('schoolId', '==', req.user!.schoolId);
       }

       query = query.orderBy('timestamp', 'desc').limit(limit);
       if (cursorIso) {
         query = query.startAfter(admin.firestore.Timestamp.fromDate(new Date(cursorIso)));
       }

       const snapshot = await query.get();
       const logs = snapshot.docs.map(doc => {
         const data = doc.data();
         return {
           logId: doc.id,
           ...data,
           errorDetails: data.errorDetails ? { message: data.errorDetails.message, name: data.errorDetails.name } : null, // Never leak stack traces to UI
           timestamp: data.timestamp?.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString(),
         };
       });

       const nextCursor = logs.length === limit ? logs[logs.length - 1].timestamp : null;
       return res.json({ logs, nextCursor });
     }
   );
   ```
   *(Note: Update [`loadApiLogs()`](../services/apiService.ts#L87-L89) and [`ApiInsightsDashboard.tsx`](../components/admin/ApiInsightsDashboard.tsx#L58) to read `{ logs, nextCursor }` while preserving backward-compatible stat calculation.)*

2. **Protecting `GET /api/projects/:id`, `PUT /api/projects/:id`, `DELETE /api/projects/:id`:**
   ```typescript
   async function canAccessProject(
     project: FirebaseFirestore.DocumentData,
     user: AuthContextUser | undefined,
     mode: 'read' | 'write'
   ): Promise<boolean> {
     if (mode === 'read' && project.isPublic === true) return true;
     if (!user) return false;
     if (project.userId === user.uid || user.role === 'super_admin') return true;

     if (mode === 'read') {
       if (user.role === 'school_admin' && user.schoolId && project.schoolId === user.schoolId) {
         return true;
       }
       if (user.role === 'teacher' && project.classroomId) {
         const userSnap = await db!.collection('users').doc(user.uid).get();
         const classroomIds: string[] = userSnap.data()?.classroomIds || [];
         return classroomIds.includes(project.classroomId);
       }
     }
     return false;
   }
   ```

3. **Protecting Admin Panel (`components/admin/`) & Role Bootstrap:**
   - **Frontend:**
     - In [`Home.tsx`](../Home.tsx#L268), render the `Admin` button only when `userProfile && ['school_admin', 'super_admin'].includes(userProfile.role)`.
     - In [`App.tsx`](../App.tsx#L49-L54), wrap `<AdminPage />` with `<RoleGuard allowedRoles={['school_admin', 'super_admin']} fallback={<AccessDenied onBack={handleBackToHome} />}>`.
     - Inside [`components/admin/AdminPage.tsx`](../components/admin/AdminPage.tsx#L164-L171), restrict the **Hardware Management** write controls (`Add Board`, `Add Component`, `Edit`, `Delete`) to `super_admin` (showing read-only catalog for `school_admin` while keeping **API Insights** enabled for both `school_admin` and `super_admin`).
   - **Admin Bootstrap:** Never hardcode admin emails in frontend code. Provide a CLI bootstrap script `backend/scripts/setUserRole.ts` (run locally via ADC by platform engineers) and an audited `POST /api/admin/users/:uid/role` endpoint callable only by `super_admin` (which updates both `admin.auth().setCustomUserClaims()` and `users/{uid}.role`, plus increments `claimsVersion` and writes to `admin_audit_logs`).

---

## 3. Firestore User Profile & Quota Schema (Plus Catalog Migration)

### 3.1 Firestore Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ API_LOGS : generates
    SCHOOLS ||--o{ USERS : employs_or_enrolls
    SCHOOLS ||--o{ CLASSROOMS : contains
    CLASSROOMS ||--o{ PROJECTS : collects
    CATALOG_BOARDS ||--o{ CATALOG_COMPONENTS : supports

    USERS {
        string uid PK
        string email
        string displayName
        string role "student|teacher|school_admin|super_admin"
        string plan "explorer|creator|pro|school"
        string preferredBoardId
        string schoolId FK
        string[] classroomIds
        number projectCount
        number projectLimit
        object usage "Monthly AI & Compile burn"
        object consent "DPDP/COPPA/GDPR flags"
    }

    SCHOOLS {
        string schoolId PK
        string name
        string domain "e.g. oakridge.edu"
        string country "IN|US|EU|OTHER"
        string plan "school"
        object monthlyPoolQuota
        boolean dpaSigned
    }

    CLASSROOMS {
        string classroomId PK
        string schoolId FK
        string teacherUid FK
        string name
        string joinCode "6-char uppercase"
        string googleCourseId "Optional Classroom link"
    }

    PROJECTS {
        string id PK
        string userId FK
        string schoolId FK
        string classroomId FK
        string visibility "private|classroom|public"
        boolean isPublic
        string boardType
        string name
        object state
    }

    API_LOGS {
        string logId PK
        string userId FK
        string schoolId FK
        string apiEndpoint
        object tokenUsage
        timestamp timestamp "30-day Firestore TTL"
    }

    CATALOG_BOARDS {
        string id PK
        string name
        string language "Python|C++"
        array pinout
        boolean isEnabled
    }

    CATALOG_COMPONENTS {
        string id PK
        string name
        string category
        string[] supportedBoards
        boolean isEnabled
    }
```

### 3.2 `users/{uid}` Document Schema & Extended `types.ts`

Extend the existing `UserProfile` interface in [`types.ts`](../types.ts#L310-L316) so existing fields (`uid`, `email`, `plan`, `projectCount`, `projectLimit`) remain 100% compatible while supporting full RBAC, quotas, classrooms, and compliance:

```typescript
// types.ts (Extended User Authentication & Profile Types)
export type UserRole = 'student' | 'teacher' | 'school_admin' | 'super_admin';
export type PlanTier = 'explorer' | 'creator' | 'pro' | 'school';
export type ConsentStatus = 'not_required' | 'pending_parent' | 'granted_parent' | 'granted_school' | 'revoked';

export interface MonthlyUsageCounters {
  periodKey: string;          // UTC month key, e.g. '2026-12'
  aiRequests: number;         // Total AI calls this month
  aiInputTokens: number;      // Sum of promptTokenCount
  aiOutputTokens: number;     // Sum of candidatesTokenCount
  aiTotalTokens: number;      // Sum of totalTokenCount
  compileJobs: number;        // Cloud Run arduino-cli / RPi validations
  compileDurationMs: number;  // Sum of compileTimeMs (Cloud Run CPU burn proxy)
  estimatedCostUsd: number;   // Computed monthly burn for budget alerts
}

export interface UserConsentMetadata {
  jurisdiction: 'IN_DPDP' | 'US_COPPA' | 'EU_GDPR' | 'OTHER';
  ageBracket: 'under_13' | '13_to_17' | '18_plus' | 'unknown';
  status: ConsentStatus;
  parentEmail?: string;       // Encrypted/hashed or verified guardian contact for <18 / <13
  schoolVerifiedBy?: string;  // Teacher/SchoolAdmin UID under FERPA/DPDP school exception
  acceptedTermsVersion: string;
  acceptedAt: string;         // ISO timestamp
  marketingOptIn: false;      // Hardcoded false for minors
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  authProvider: 'google.com' | 'password' | 'emailLink';
  role: UserRole;
  plan: PlanTier;
  preferredBoardId: string;   // e.g. 'arduino', 'raspberry-pi', 'esp32'
  schoolId: string | null;
  classroomIds: string[];
  projectCount: number;
  projectLimit: number;       // Derived from plan (e.g. explorer: 5, creator: 50, pro/school: 500)
  usage: MonthlyUsageCounters;
  consent: UserConsentMetadata;
  isDisabled?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}
```

#### Plan Tier Quota Matrix

| Plan Tier | `projectLimit` | Monthly AI Requests | Monthly AI Token Cap | Monthly Cloud Compile Jobs | Allowed Features |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`explorer` (Free)** | 5 | 60 / mo | **25,000 tokens (`25K`)** | 40 compiles | Sandbox, Academy, Challenges, Public Community |
| **`creator` (Hobbyist)** | 50 | 400 / mo | 1,200,000 tokens | 300 compiles | Priority AI, All Boards, Private Cloud Saves |
| **`pro` (Maker/Educator)** | 500 | 2,000 / mo | 6,000,000 tokens | 1,500 compiles | Advanced Debugging, Custom Board Imports |
| **`school` (Institutional)** | 200 / student | Pooled (`500 * seats`) | Pooled (`1.5M * seats`) | Pooled (`400 * seats`) | Classrooms, Google Classroom Sync (Placeholder), School Admin Logs |

> [!NOTE]
> **Deferred Scope & Current Placeholders:**
> - **Hardware Restrictions Deferred:** Per-plan board and sensor restrictions are deferred to a future release (`HARDWARE_RESTRICTION_NOTE` in `backend/src/config/plans.ts`). All boards and sensors in the catalog remain accessible across all plan tiers for now.
> - **Google Classroom Integration (Placeholder):** Google Classroom integration is currently implemented as a UI/API placeholder (`GET /api/classroom/status` and the "Coming Soon (Placeholder)" card in `ProfileModal.tsx`). Roster import and assignment sync will be wired in a future release.

#### Atomic Quota Enforcement & Monthly Burn Accounting

1. **Pre-Flight Quota Check (`backend/src/middleware/quota.ts`):**
   - Before invoking Vertex AI / Gemini or `arduino-cli`, read `users/{uid}` (or `schools/{schoolId}` if `plan === 'school'`).
   - Compute `currentPeriod = new Date().toISOString().slice(0, 7)` (`YYYY-MM`).
   - If `user.usage.periodKey !== currentPeriod`, treat current usage as `0` (and reset atomically inside a transaction before incrementing).
   - If `aiTotalTokens >= planCap.tokens` or `aiRequests >= planCap.requests`, return **`429 Too Many Requests`** with `{ code: 'QUOTA_EXCEEDED', resetDate, currentPlan }`.
   - Also wrap Express AI endpoints with `express-rate-limit` (e.g., `20 req/min` keyed by `req.user.uid` instead of shared classroom NAT IP!).
2. **Post-Response Atomic Increment:**
   - Inside `finally` of `handleAIRequest` ([`backend/src/index.ts`](../backend/src/index.ts#L110-L145)), use Firestore `FieldValue.increment()` to update `users/{uid}.usage` (and `schools/{schoolId}.usage` when scoped) alongside `logApiCall()`:
     ```typescript
     const periodKey = new Date().toISOString().slice(0, 7);
     const inputTokens = usageMetadata?.promptTokenCount || 0;
     const outputTokens = usageMetadata?.candidatesTokenCount || 0;
     const totalTokens = usageMetadata?.totalTokenCount || (inputTokens + outputTokens);
     // Example Gemini Flash/Argon blended estimate; configure via env/pricing table
     const estimatedCostUsd = (inputTokens * 0.00000015) + (outputTokens * 0.0000006);

     await db.runTransaction(async (tx) => {
       const userRef = db!.collection('users').doc(req.user!.uid);
       const snap = await tx.get(userRef);
       const prevPeriod = snap.data()?.usage?.periodKey;
       if (prevPeriod !== periodKey) {
         tx.update(userRef, {
           usage: {
             periodKey,
             aiRequests: 1,
             aiInputTokens: inputTokens,
             aiOutputTokens: outputTokens,
             aiTotalTokens: totalTokens,
             compileJobs: 0,
             compileDurationMs: 0,
             estimatedCostUsd,
           },
           updatedAt: admin.firestore.FieldValue.serverTimestamp(),
         });
       } else {
         tx.update(userRef, {
           'usage.aiRequests': admin.firestore.FieldValue.increment(1),
           'usage.aiInputTokens': admin.firestore.FieldValue.increment(inputTokens),
           'usage.aiOutputTokens': admin.firestore.FieldValue.increment(outputTokens),
           'usage.aiTotalTokens': admin.firestore.FieldValue.increment(totalTokens),
           'usage.estimatedCostUsd': admin.firestore.FieldValue.increment(estimatedCostUsd),
         });
       }
     });
     ```
   - Similarly, after `hardware-compiler-service` finishes a compile job, it increments `usage.compileJobs` (+1) and `usage.compileDurationMs` (+`compileTimeMs`) on `users/{uid}` (if `periodKey` matches, or resets in transaction).

### 3.3 Implemented Hardware Catalog Architecture (`catalog/hardware_catalog`)

Originally, [`data/store.ts`](../data/store.ts) stored `AdminData` (`boards: Board[]`, `components: StoredComponent[]`) exclusively in `localStorage` under `ADMIN_DATA_KEY = 'hardware_lab_admin_data'`. To synchronize admin catalog changes across all devices while keeping Firestore costs minimal, the implemented architecture consolidates the entire catalog into a **single Firestore document** paired with multi-tier caching.

> [!NOTE]
> **Deferred Hardware Restrictions & Placeholder Classroom Status:**
> - **Per-plan board and sensor restrictions are deferred to a future release.** All boards and sensors served from `catalog/hardware_catalog` are available to every plan tier (`explorer`, `creator`, `pro`, `school`).
> - **Google Classroom integration is currently implemented as a UI/API placeholder** (`GET /api/classroom/status` + disabled placeholder UI in `ProfileModal.tsx`).

#### Implemented Single-Document Consolidated Architecture

1. **Single Consolidated Firestore Document (`catalog/hardware_catalog`):**
   - Collection: `catalog`, Document ID: `hardware_catalog` (implemented in [`backend/src/services/catalogService.ts`](../backend/src/services/catalogService.ts)).
   - Payload stores `{ boards, components, version, updatedAt, updatedBy }`. With the default seed (`backend/src/data/defaultCatalog.json`: 2 boards, 51 components), the serialized payload is **61,809 bytes (~60.4 KB)**—roughly **5.9%** of Firestore's 1 MiB document limit.
   - If `catalog/hardware_catalog` does not exist on first read, `getCatalog(db)` automatically seeds it once from `defaultCatalog.json` (1 write) and caches it. (A CLI seed helper is also available in `backend/scripts/seedCatalog.ts`.)
2. **Three-Tier Caching Strategy:**
   - **Tier 1 — Backend 5-Minute In-Memory TTL Cache:** `catalogService.ts` caches the catalog + SHA-256 weak `ETag` (`W/"<sha256>"`) in Node memory for `DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000` (5 minutes, configurable via `CATALOG_CACHE_TTL_MS`). Cache hits inside the TTL perform **0 Firestore reads**.
   - **Tier 2 — HTTP `ETag` / `304 Not Modified` + `Cache-Control`:** `GET /api/catalog` sets `ETag` and `Cache-Control: public, max-age=300, stale-while-revalidate=600`. When the client sends a matching `If-None-Match` header, Express returns **`304 Not Modified`** with an empty body.
   - **Tier 3 — Client `localStorage` Cache + In-Flight Deduplication:** [`data/store.ts`](../data/store.ts) persists `hardware_lab_admin_data` and `hardware_lab_catalog_etag` in `localStorage`, deduplicates concurrent syncs via `inFlightSync`, and keeps `getAllBoards()` / `getComponentsForBoard()` synchronous with instant fallback to `DEFAULT_BOARDS` / `DEFAULT_COMPONENTS` if offline.
3. **Authenticated Admin Mutation & Immediate Cache Invalidation:**
   - `PUT /api/admin/catalog` (protected by `requireAuth()` + `requireRole(['super_admin'])`) validates the payload, writes `catalog/hardware_catalog` (1 Firestore write + 1 `admin_audit_logs` write), and **immediately invalidates** the Node in-memory cache via `invalidateCatalogCache()` so subsequent `GET /api/catalog` calls reflect the update without waiting for the 5-minute TTL.
   - `GET /api/admin/catalog/stats` (`school_admin` / `super_admin`) exposes live telemetry (`firestoreReads`, `firestoreWrites`, `cacheHits`, `seedFallbacks`, `currentEtag`).

#### Incurred Firestore Cost Analysis (Catalog)

Based on the consolidated `catalog/hardware_catalog` design (~61.8 KB document) and standard Cloud Firestore **Spark (Free) Tier** (`50,000` reads/day, `20,000` writes/day, `1 GiB` storage, `10 GiB/month` egress) and **Blaze (Paid) Tier** rates (`$0.06 / 100k` reads, `$0.18 / 100k` writes, `$0.18 / GiB/month` storage, `$0.12 / GiB` egress):

| Metric | Naive Uncached Multi-Doc (`53` docs/load @ 10k loads/day) | Implemented Single-Doc + 5-min TTL + `ETag`/`304` (10k loads/day) | Firestore Free Tier Allowance | Paid Rate (Above Free Tier) | Estimated Monthly Cost (Implemented) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Firestore Reads** | `530,000 / day` (`~15.9M / mo`) | **`≤ 288 / day`** per instance (`12/hr × 24h`; `~8,640 / mo`) | `50,000 / day` (`0.58%` used) | `$0.06` per `100,000` reads | **`$0.00 / mo`** *(Naive: ~$8.64/mo)* |
| **Firestore Writes** | `1–5 / day` (or `53` on full re-seed) | **`0–5 / day`** (`1` write per admin catalog save + `1` initial auto-seed) | `20,000 / day` (`< 0.03%` used) | `$0.18` per `100,000` writes | **`$0.00 / mo`** |
| **Firestore Storage** | `~62 KB` across `53` docs | **`~61.8 KB`** (`0.000058 GiB` in `1` doc) | `1 GiB` (`< 0.01%` used) | `$0.18` per `GiB / month` | **`$0.00 / mo`** |
| **Firestore → Backend Egress** | `~618 MB / day` (`~18.5 GB / mo`) | **`~17.8 MB / day`** (`288 × 61.8 KB`; `~0.53 GB / mo`) | `10 GiB / mo` (`~5.3%` used) | `$0.12` per `GiB` | **`$0.00 / mo`** *(Naive: ~$1.02/mo)* |
| **Backend → Client Transfer** | Full JSON on every load (`~618 MB/day`) | **`0 bytes`** on `304 Not Modified` cache hits; `~61.8 KB` only on first visit or version bump | N/A (Cloud Run / Express egress) | Cloud Run egress rates apply | **>90% bandwidth reduction** on repeat loads |

---

## 4. Frontend UI & State Integration

### 4.1 Frontend Auth Architecture (`contexts/AuthContext.tsx`)

Install the Firebase client SDK in the root `package.json`:
```bash
npm install firebase
```

Create `services/firebaseClient.ts` (initializing `getAuth(app)` from `VITE_FIREBASE_*` env vars, connecting to `connectAuthEmulator` when `import.meta.env.VITE_USE_AUTH_EMULATOR === 'true'`) and `contexts/AuthContext.tsx`:

```typescript
// contexts/AuthContext.tsx (Conceptual Interface)
export interface AuthContextValue {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  authError: string | null;
  isModalOpen: boolean;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  signInWithGoogle: (schoolDomain?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string, ageBracket: UserConsentMetadata['ageBracket']) => Promise<void>;
  sendMagicLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}
```

Wrap `<ThemeProvider>` inside `<AuthProvider>` in [`App.tsx`](../App.tsx#L72-L76):
```tsx
return (
  <AuthProvider>
    <ThemeProvider>
      {content}
    </ThemeProvider>
  </AuthProvider>
);
```

### 4.2 Token Injection in `services/apiService.ts` & `services/hardwareCompilerService.ts`

To avoid circular React imports while keeping [`services/apiService.ts`](../services/apiService.ts) and [`services/hardwareCompilerService.ts`](../services/hardwareCompilerService.ts) framework-agnostic, create a tiny token-provider bridge `services/authTokenBridge.ts`:

```typescript
// services/authTokenBridge.ts
type TokenGetter = (forceRefresh?: boolean) => Promise<string | null>;

let tokenGetter: TokenGetter | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function registerAuthBridge(
  getter: TokenGetter,
  onUnauthorized: () => void
) {
  tokenGetter = getter;
  onUnauthorizedCallback = onUnauthorized;
}

export async function getAuthHeaders(forceRefresh = false): Promise<Record<string, string>> {
  if (!tokenGetter) return {};
  const token = await tokenGetter(forceRefresh);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function notifyUnauthorized() {
  onUnauthorizedCallback?.();
}
```

#### Updating `services/apiService.ts`
Update `BACKEND_URL` (Line 5) to use `import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'`, and update [`callApi`](../services/apiService.ts#L9-L59):

```typescript
// services/apiService.ts
import { getAuthHeaders, notifyUnauthorized } from './authTokenBridge';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

async function callApi<T>(
  baseUrl: string,
  endpoint: string,
  method: 'POST' | 'PUT' | 'GET' | 'DELETE',
  body?: any,
  retryOn401 = true
): Promise<T> {
  const authHeaders = await getAuthHeaders(false);
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
  };
  if (body && method !== 'GET') {
    options.body = JSON.stringify(body);
  }

  let url = `${baseUrl}/api${endpoint}`;
  if (method === 'GET' && body) {
    const params = new URLSearchParams(body);
    url += `?${params.toString()}`;
  }

  const response = await fetch(url, options);

  // Automatic 1-time forced JWT refresh if token just expired or claims updated
  if (response.status === 401 && retryOn401) {
    const refreshedHeaders = await getAuthHeaders(true);
    if (refreshedHeaders.Authorization) {
      const retryRes = await fetch(url, {
        ...options,
        headers: { ...options.headers, ...refreshedHeaders },
      });
      if (retryRes.ok) {
        return retryRes.status === 204 ? ({} as T) : await retryRes.json();
      }
    }
    notifyUnauthorized(); // Opens AuthModal with "Session expired"
  }

  // ... existing 422 feasibility & error handling
```

#### Updating `services/hardwareCompilerService.ts`
Update [`compileCodeForBoard`](../services/hardwareCompilerService.ts#L239-L260) and [`validateRaspberryPiCode`](../services/hardwareCompilerService.ts#L262-L282) to attach `...(await getAuthHeaders())` and also read `import.meta.env.VITE_HARDWARE_COMPILER_URL || HARDWARE_COMPILER_BASE_URL`:

```typescript
// services/hardwareCompilerService.ts
import { getAuthHeaders, notifyUnauthorized } from './authTokenBridge';

export async function compileCodeForBoard(
  boardId: string,
  code: string
): Promise<CompileResponse> {
  const endpointBoard = encodeURIComponent(boardId);
  const authHeaders = await getAuthHeaders();
  const res = await fetchWithTimeout(
    `${HARDWARE_COMPILER_BASE_URL}/api/v1/compile/${endpointBoard}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({ code, board: boardId }),
    },
    45000
  );

  if (res.status === 401) {
    notifyUnauthorized();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Compiler API returned HTTP ${res.status}: ${errText || res.statusText}`);
  }
  return (await res.json()) as CompileResponse;
}
```
*(Apply the identical `getAuthHeaders()` injection to `validateRaspberryPiCode`.)*

### 4.3 Frontend UI Components & Navigation

```mermaid
flowchart LR
    Home["Home.tsx Top Nav"] -->|Unauthenticated| SignInBtn["Sign In / Join Pill"]
    Home -->|Authenticated| AvatarPill["User Avatar + Role Badge"]
    SignInBtn --> AuthModal["AuthModal.tsx<br/>(Google / Email / Magic Link + Age Gate)"]
    AvatarPill --> UserMenu["Dropdown Menu"]
    UserMenu --> ProfileDrawer["ProfileDrawer.tsx<br/>(Board Pref, Quotas, Classrooms, Privacy/Export)"]
    UserMenu -->|"role == school_admin / super_admin"| AdminPage["AdminPage.tsx<br/>(Protected by RoleGuard)"]
    UserMenu --> SignOut["Sign Out"]
```

1. **Login / Signup Modal (`components/auth/AuthModal.tsx`):**
   - Styled with Tailwind matching [`SaveProjectModal.tsx`](../components/SaveProjectModal.tsx) (`bg-white dark:bg-gray-800`, `cyan-600` primary actions, Escape & backdrop click close).
   - **Sign-In Tabs:**
     - *Continue with Google* (primary prominent CTA).
     - *Email & Password* (Sign In / Create Account toggle).
     - *Magic Link* (enter email → confirmation screen).
   - **Signup Age & School Consent Step:** When creating a new account (or on first Google login before `users/{uid}` is complete), prompt for:
     - *Role / Account Type:* Student / Independent Maker / Teacher.
     - *Age Bracket:* Under 13 / 13–17 / 18+ (never store exact date of birth unless legally required—age bracket minimizes PII!).
     - *Optional School Join Code* (auto-links `schoolId` & `classroomId`, enabling school-managed consent when applicable).
2. **Header Integration (`Home.tsx` & `LabApp.tsx`):**
   - In [`Home.tsx`](../Home.tsx#L261-L269), add a User Pill to the right of the navigation bar:
     - Shows *"Sign In"* button if `firebaseUser === null`.
     - Shows user avatar/initials, display name, and role badge (`Teacher`, `School Admin`, `Super Admin`) when logged in.
     - Only renders the `Admin` button when `role === 'school_admin' || role === 'super_admin'`.
   - Highlight the user's `preferredBoardId` card on `Home.tsx` with a `"Default Board"` badge.
3. **User Profile & Settings Drawer (`components/profile/ProfileDrawer.tsx`):**
   - Slide-over drawer accessible from both `Home.tsx` and `LabApp.tsx` header:
     - **Identity:** Display name (editable), email + verification badge, role & school/classroom memberships (`Join Classroom` input).
     - **Lab Preferences:** Preferred Default Board dropdown (populated from `getAllBoards()`), Theme toggle (integrating `ThemeContext`).
     - **Plan & Quota Meter:** Visual progress bars for Saved Projects (`projectCount / projectLimit`), Monthly AI Tokens (`aiTotalTokens / tokenLimit`), and Cloud Compiles (`compileJobs / compileLimit`), with `Upgrade Plan` CTA.
     - **Privacy & Data Rights:** `Download My Data (JSON)` (`GET /api/me/export`) and `Delete My Account` (`DELETE /api/me` with confirmation modal).
4. **Updating `SaveProjectModal.tsx` & `LoadProjectModal.tsx`:**
   - [`SaveProjectModal.tsx`](../components/SaveProjectModal.tsx#L14): Pre-fill `authorName` from `userProfile.displayName` (or lock to pseudonymized handle for `<13` users). Replace the single `Share this project with the community` checkbox with a 3-way visibility selector (`Private` / `Share with My Classroom` / `Public Community` — disabling `Public Community` when `consent.ageBracket === 'under_13'` or `consent.status === 'pending_parent'`).
   - [`LoadProjectModal.tsx`](../components/LoadProjectModal.tsx): Catch `401` errors cleanly and show a *"Sign in to access your cloud projects"* CTA button that opens `AuthModal`.

---

## 5. Privacy & Compliance for Minors / Students

Because Hardware Lab targets schools and STEM learners, minor privacy compliance must be enforced in **architecture and code**, not just in a Privacy Policy page.

### 5.1 Regulatory Requirements & Engineering Controls

| Regulation | Age Threshold | Core Legal Mandate | Concrete Implementation in Hardware Lab |
| :--- | :--- | :--- | :--- |
| **India DPDP Act, 2023** | **Under 18 (`< 18`)** | 1. Verifiable parental/guardian consent before processing personal data of a child.<br>2. **Strict ban** on tracking, behavioral monitoring, or targeted advertising aimed at children.<br>3. Data Principal rights (access, correction, erasure, grievance redressal). | • Users selecting `under_13` or `13_to_17` with `jurisdiction == 'IN_DPDP'` enter `consent.status = 'pending_parent'` unless enrolled via a verified school deployment (`granted_school`).<br>• **Zero third-party ad/behavioral SDKs** (no Meta Pixel, no Google Ads, no session-replay trackers).<br>• Self-service `GET /api/me/export`, `DELETE /api/me`, and Grievance Officer email in footer/profile. |
| **US COPPA** | **Under 13 (`< 13`)** | 1. Verifiable Parental Consent (VPC) or **School Official Exception** (school consents on behalf of parents strictly for educational use).<br>2. Prohibit public disclosure of a child's personal information.<br>3. Data minimization & retention limits. | • Block `isPublic: true` and public community publishing for `under_13` accounts (`403 MINOR_PUBLIC_SHARE_BLOCKED` on backend `POST`/`PUT /api/projects`).<br>• Require non-identifying display names (e.g., `Maker-4821`) rather than real full names on any shared classroom view.<br>• Collect only age bracket + email (or school-provisioned SSO), never phone numbers or home addresses. |
| **US FERPA** | **All K-12 & Higher-Ed Students** | 1. Student projects, teacher feedback, and logs created via school accounts are **Education Records** controlled by the school.<br>2. Third-party EdTech vendors act as "School Officials" with legitimate educational interest and cannot sell or reuse student data (including AI training). | • Strict tenant isolation via `schoolId` claim + Firestore security rules + backend query scoping.<br>• **Mandatory `GEMINI_AUTH_MODE=vertex`** in production (Vertex AI enterprise terms guarantee **zero data retention for model training**, unlike consumer AI Studio API keys).<br>• School Admin can export or purge all student records for their `schoolId` upon contract termination. |
| **EU / UK GDPR** | **13–16** *(varies by Member State, default 16 under Art. 8)* | 1. Lawful basis (Consent or School Public Task), Art. 8 parental consent.<br>2. Data Minimization (Art. 5), Portability (Art. 20), Right to Erasure (Art. 17).<br>3. Regional data residency & DPA. | • Deploy Cloud Run (`backend`, `hardware-compiler-service`) and Firestore in `europe-west1` for EU school tenants (or document data transfer SCCs if hosted in `asia-south1`).<br>• Enable **30-day Firestore TTL** on `api_logs.timestamp`.<br>• Provide 1-click JSON export and cascading account deletion. |

### 5.2 Consent Gating State Machine & PII Scrubbing Rules

1. **Consent Gate Middleware (`requireConsentedUser`):**
   - When `userProfile.consent.status === 'pending_parent'` or `'revoked'`:
     - Allow: `GET /api/auth/me`, `POST /api/auth/request-parent-consent`, `GET /api/me/export`, `DELETE /api/me`, and local client-side simulation.
     - Block (`403 CONSENT_REQUIRED`): All AI endpoints (`/api/*`), Cloud Compile (`/api/v1/compile/*`), and Cloud Project Saves (`POST /api/projects`).
   - **Parent Consent Flow:** Parent receives a signed, time-limited verification link (`POST /api/auth/verify-parent-consent?token=...`) or joins via verified school `schoolId` (`granted_school` authorized by `school_admin` who attested parental/school authority).
2. **`api_logs` PII Scrubbing ([`backend/src/index.ts`](../backend/src/index.ts#L134-L140)):**
   - Currently `requestPayloadSummary.idea` logs raw `payload.projectIdea` and `errorDetails.stack`.
   - Enforce:
     - Strip `errorDetails.stack` before writing to Firestore (keep stack traces only in structured Cloud Logging with 30-day retention).
     - Truncate and redact email/phone patterns from `requestPayloadSummary.idea` (max 120 chars), or store only `ideaLength` + `boardName` + `componentCount` for `school` / minor accounts (`<18`).
     - Configure a **Firestore TTL policy** on `api_logs.expiresAt` (`now + 30 days`).
3. **Right to Erasure (`DELETE /api/me`):**
   - Atomically:
     1. Delete all `projects` where `userId == uid` (or if a teacher/public project was forked, anonymize `author` to `"Deleted User"`).
     2. Pseudonymize `api_logs` where `userId == uid` (set `userId = 'deleted-user'`, scrub `requestPayloadSummary`).
     3. Delete `users/{uid}` document.
     4. Call `admin.auth().deleteUser(uid)` last so client signs out cleanly.

---

## 6. Implementation Effort, Edge Cases & Rollout Plan

### 6.1 Implementation Effort Breakdown

| Workstream | Key Files Touched / Created | Est. Effort |
| :--- | :--- | :---: |
| **1. Backend Auth, RBAC & Quota Engine** | `backend/src/middleware/auth.ts`, `rbac.ts`, `quota.ts`, `backend/src/index.ts` (remove `DUMMY_USER_ID`, ADC init, CORS, `/api/auth/bootstrap`, `/api/me/*`, scoped `/api/api-logs`, `/api/projects*`) | **3.5 – 4.5 days** |
| **2. Catalog Migration (Backend + Seed)** | `backend/src/routes/catalog.ts`, `backend/scripts/seedCatalog.ts`, `backend/scripts/setUserRole.ts` | **1.5 – 2 days** |
| **3. FastAPI Compiler Auth & CORS** | `hardware-compiler-service/app/main.py`, `auth.py`, `requirements.txt` (`firebase-admin` token check + usage increment) | **1 – 1.5 days** |
| **4. Frontend Auth, Profile & API Bridge** | `services/firebaseClient.ts`, `services/authTokenBridge.ts`, `contexts/AuthContext.tsx`, `AuthModal.tsx`, `ProfileDrawer.tsx`, `apiService.ts`, `hardwareCompilerService.ts`, `types.ts` | **4 – 5 days** |
| **5. Frontend Guards & Catalog Sync** | `App.tsx`, `Home.tsx`, `data/store.ts`, `AdminPage.tsx`, `ApiInsightsDashboard.tsx`, `SaveProjectModal.tsx`, `LoadProjectModal.tsx` | **2 – 3 days** |
| **6. Minor Compliance, TTL & E2E Tests** | Parental consent email endpoint, `DELETE /api/me` cascade, `api_logs` PII scrubber + TTL, Playwright/Vitest/Jest integration tests with Firebase Emulator | **2.5 – 3.5 days** |
| **Total Estimated Effort** | | **14.5 – 19.5 engineer-days (~3–4 weeks for 1 engineer, ~2 weeks with 2 engineers)** |

### 6.2 Key Edge Cases & Mitigations

1. **Guest / Unauthenticated Sandbox Funnel ("Try Before You Sign Up"):**
   - *Edge Case:* Forcing login on initial page load (`Home.tsx`) kills conversion and breaks quick classroom demos.
   - *Mitigation:* Allow anonymous visitors to open `Home.tsx`, read `Blog` / `Academy`, and open the `LabApp` canvas with local-only simulation (`DEFAULT_BOARDS` / `DEFAULT_COMPONENTS`). Trigger `AuthModal` lazily with a friendly prompt only when clicking **AI Generate**, **Compile & Flash**, **Save Project**, or **Load Project**.
2. **Legacy `"Dummy"` Projects Migration:**
   - *Edge Case:* Existing Firestore documents in `projects` have `userId: "Dummy"`. Once `DUMMY_USER_ID` is removed, those projects become inaccessible.
   - *Mitigation:* Run a one-time migration script (`backend/scripts/migrateDummyProjects.ts`) reassigning `userId == "Dummy"` either to the founder's `super_admin` UID or marking historical sample projects `isPublic: true, userId: "system-showcase"` so they remain visible in Community Projects.
3. **Custom Claims Propagation Lag:**
   - *Edge Case:* When a `super_admin` promotes a user to `teacher` or `school_admin` via `setCustomUserClaims()`, the user's current browser JWT still contains the old `role: 'student'` claim for up to 1 hour.
   - *Mitigation:* Store `claimsVersion` in both `users/{uid}` and JWT claims; when `ProfileDrawer` or `AuthContext` detects `profile.claimsVersion > tokenClaims.claimsVersion`, automatically call `firebaseUser.getIdToken(true)` to pull the fresh JWT immediately.
4. **Token Expiration During Long Lab Sessions or Web Serial Flashing:**
   - *Edge Case:* A student leaves the Lab tab open for 90 minutes, then clicks "Save" or "Compile".
   - *Mitigation:* `firebaseUser.getIdToken()` automatically refreshes expired tokens client-side; additionally, `apiService.ts` and `hardwareCompilerService.ts` catch `401` and retry once with `getIdToken(true)` before prompting re-login.
5. **Firebase Admin SDK Local Development Without `serviceAccountKey.json`:**
   - *Edge Case:* Contributors running `npm run dev` locally shouldn't commit or pass around production `serviceAccountKey.json`.
   - *Mitigation:* Support **Firebase Emulator Suite** (`firebase emulators:start --only auth,firestore`) controlled by `FIREBASE_AUTH_EMULATOR_HOST=localhost:9099` and `FIRESTORE_EMULATOR_HOST=localhost:8080`. Both `firebase-admin` and `firebase/auth` client SDK talk to the emulators automatically with zero credentials.
6. **Shared School Computers / Chromebooks:**
   - *Edge Case:* Student B uses a browser where Student A forgot to sign out.
   - *Mitigation:* Add a visible *"Sign Out"* button in the top-right user pill and a configurable `Inactivity Auto-Signout` toggle in School Admin settings (e.g., `setPersistence(auth, browserSessionPersistence)` for shared lab kiosks when `?kiosk=1` or school policy is enabled).

### 6.3 Phased Rollout Plan

- **Phase 0 — Infrastructure & Emulator Setup (Days 1–3):**
  - Enable Firebase Authentication (Google, Email/Password, Email Link) in GCP/Firebase console.
  - Remove `serviceAccountKey.json` dependency in `backend/src/index.ts`; switch Cloud Run to ADC with dedicated least-privilege runtime SA (`roles/datastore.user`, `roles/aiplatform.user`, `roles/firebaseauth.admin`).
  - Configure Firestore Security Rules (deny all direct client writes; allow client reads only if explicitly needed, or keep Firestore 100% behind backend APIs).
- **Phase 1 — Shadow Auth & Catalog Seeding (Days 4–8):**
  - Deploy `catalog_boards` & `catalog_components` seed script and `GET /api/catalog`.
  - Deploy `AuthContext`, `AuthModal`, `ProfileDrawer`, and `authTokenBridge.ts` on frontend while backend runs `optionalAuth` in **audit mode** (logs verified `uid` if present, falls back to legacy mode only in staging).
  - Run `migrateDummyProjects.ts` for existing `"Dummy"` projects.
- **Phase 2 — Enforce Auth, RBAC & Quotas (Days 9–13):**
  - Remove `DUMMY_USER_ID` completely from `backend/src/index.ts`; enable `requireAuth()` on AI and `/api/projects*` routes, `requireRole(['school_admin', 'super_admin'])` on `/api/api-logs`, and `requireRole(['super_admin'])` on `/api/admin/*`.
  - Enable `verify_firebase_token` and restricted CORS on `hardware-compiler-service`.
  - Bootstrap initial `super_admin` account via `setUserRole.ts`.
- **Phase 3 — Compliance Hardening & School Pilot (Days 14–19):**
  - Enable minor consent gating (`IN_DPDP`, `US_COPPA`, `EU_GDPR`), `api_logs` PII scrubber + 30-day Firestore TTL, and `GET /api/me/export` + `DELETE /api/me`.
  - Pilot with one test classroom (1 `school_admin`, 1 `teacher`, 5 `student` accounts including `<13` and `13–17` test cases) to verify tenant isolation, quota rollover, and Google Classroom incremental scope flow before production GA.
