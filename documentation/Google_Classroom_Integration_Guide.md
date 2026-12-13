# AI Powered Interactive Hardware Lab™ — Google Classroom Integration Guide

This guide defines the production architecture, API contracts, OAuth 2.0 security model, Google App Verification / CASA Tier 2 compliance plan, and non-Google classroom fallbacks for integrating **Google Classroom** into the **AI Powered Interactive Hardware Lab™**.

It maps directly onto existing application components, types, and backend services:
- **Frontend Entry & Routing**: [`App.tsx`](../App.tsx), [`Home.tsx`](../Home.tsx), [`LabApp.tsx`](../LabApp.tsx)
- **Challenges & Projects**: [`types.ts`](../types.ts) (`Challenge`, `ChallengeEvaluationResponse`, `SavedProject`), [`data/challenges.ts`](../data/challenges.ts), [`constants.ts`](../constants.ts)
- **Export & Hardware Verification**: [`LabCanvas.tsx`](../LabCanvas.tsx) (`jsPDF` / `html2canvas` export), [`components/HardwareBurnPanel.tsx`](../components/HardwareBurnPanel.tsx), [`services/hardwareCompilerService.ts`](../services/hardwareCompilerService.ts)
- **Backend & Persistence**: [`backend/src/index.ts`](../backend/src/index.ts) (`unified-backend` on Express + Firebase Admin + Cloud Firestore), [`services/apiService.ts`](../services/apiService.ts)

---

## 1. Integration Architecture & User Flows

### Architectural Overview & Key Design Principles

1. **Backend-for-Frontend (BFF) OAuth Proxy**:
   - The React SPA **never** holds Google OAuth `client_secret`, **never** receives Google Classroom `refresh_token`s, and **never** calls `classroom.googleapis.com` directly from browser JavaScript.
   - All Google Classroom REST API v1 calls are executed server-side by `unified-backend` ([`backend/src/index.ts`](../backend/src/index.ts)) on behalf of the authenticated Firebase user (`req.user.uid`, replacing the current `DUMMY_USER_ID` placeholder).
2. **Classroom `courseWork` Ownership Rule (Critical API Constraint)**:
   - Under Google Classroom REST API v1, **only the Google Cloud Project (OAuth Client ID) that created a `courseWork` item via `courses.courseWork.create` is allowed to modify attachments (`modifyAttachments`) or patch grades (`studentSubmissions.patch`) on that assignment**.
   - Therefore, teachers **must** publish Hardware Lab assignments from inside our Teacher Dashboard (not manually paste URLs inside Google Classroom's web UI) if automated turn-in attachments and auto-grade syncing are required.
3. **Deep-Link Assignment Resolution**:
   - Currently, [`App.tsx`](../App.tsx) manages navigation via React state (`view: 'home' | 'lab' | 'admin' | 'academy'`) rather than URL routes.
   - To support launching directly from Google Classroom assignment links, `App.tsx` must parse query parameters on mount (`?courseId=...&courseWorkId=...`, plus optional `&challengeId=...` or `&projectId=...`), resolve assignment metadata from `GET /api/classroom/assignments/resolve`, and invoke `handleSelectBoardForLab(boardId, { challenge, project })`.

```mermaid
flowchart LR
    Teacher["Teacher Browser (SPA)"] -->|"Firebase ID Token"| Backend["unified-backend (Cloud Run)"]
    Student["Student Browser (SPA + Web Serial)"] -->|"Firebase ID Token"| Backend
    Student -->|"Compile / Validate"| Compiler["hardware-compiler-service (Cloud Run)"]

    Backend -->|"OAuth2 Access/Refresh Tokens"| ClassroomAPI["Google Classroom API v1"]
    Backend -->|"Optional PDF Upload (drive.file)"| DriveAPI["Google Drive API v3"]
    Backend -->|"Encrypt/Decrypt Refresh Tokens"| KMS["Google Cloud KMS"]
    Backend -->|"Assignments, Submissions, Tokens, Rosters"| Firestore["Cloud Firestore"]
    Backend -->|"AI Solution Evaluation"| Vertex["Vertex AI (Gemini)"]
```

---

### 1.1 Teacher Flow: Connect, Sync Roster & Publish Assignment

#### Codebase Mapping
- **Publishable Entities**:
  - **Built-in & Custom Challenges** (`Challenge` in [`types.ts`](../types.ts#L173-L186)): e.g., `pi-blink-led`, `pi-button-led`, `arduino-fade-led` in [`data/challenges.ts`](../data/challenges.ts). Note that `Challenge.boardId` maps to `DEFAULT_BOARDS` in [`constants.ts`](../constants.ts#L20-L37) (`raspberry-pi` or `arduino`).
  - **Lab Templates** (`SavedProject` in [`types.ts`](../types.ts#L93-L107)): Pre-wired sandbox templates created by a teacher in [`LabApp.tsx`](../LabApp.tsx) and saved with `isTemplate: true` in Firestore `projects/{projectId}`.
- **Assignment Deep-Link URL Format**:
  ```text
  https://app.hardwarelab.example/launch?courseId=6841920145&courseWorkId=7123901122
  ```
  *(Storing `challengeId`, `templateProjectId`, `boardId`, and grading rubric weights in Firestore `classroom_assignments/{courseId}_{courseWorkId}` keeps the URL short and prevents students from tampering with rubric parameters via query strings.)*

#### Teacher Flow Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Teacher
    participant SPA as "Frontend SPA (Home / Teacher Modal)"
    participant BE as "unified-backend (/api/classroom/*)"
    participant KMS as "Cloud KMS"
    participant FS as "Firestore"
    participant GC as "Google Classroom API v1"

    Teacher->>SPA: Click "Connect Google Classroom"
    SPA->>BE: GET /api/classroom/oauth/start?role=teacher (Firebase ID Token)
    BE->>FS: Store CSRF state nonce + uid + requested role
    BE-->>SPA: Return Google OAuth Consent URL (incremental teacher scopes)
    Teacher->>GC: Approve OAuth Consent Screen
    GC-->>BE: GET /api/classroom/oauth/callback?code=...&state=...
    BE->>GC: Exchange auth code for access_token + refresh_token
    BE->>KMS: Encrypt refresh_token with KEK
    BE->>FS: Save encrypted token in classroom_tokens/{uid} & set role=teacher
    BE-->>SPA: Redirect to /teacher/classroom?connected=true

    Teacher->>SPA: Click "Sync Courses & Roster"
    SPA->>BE: POST /api/classroom/sync
    BE->>GC: GET /v1/courses?teacherId=me&courseStates=ACTIVE
    GC-->>BE: Return list of Courses
    loop For each selected course
        BE->>GC: GET /v1/courses/{courseId}/students (paginated)
        GC-->>BE: Return Student Roster (userId, profile.name, emailAddress)
    end
    BE->>FS: Upsert classroom_courses/{courseId} & classroom_rosters/{courseId}
    BE-->>SPA: Return synced courses & student counts

    Teacher->>SPA: Select Challenge ("pi-blink-led") or SavedProject Template + Course + Max Points (100)
    SPA->>BE: POST /api/classroom/assignments
    BE->>GC: POST /v1/courses/{courseId}/courseWork (workType=ASSIGNMENT, materials=[link])
    GC-->>BE: Return created courseWork (id, alternateLink)
    BE->>FS: Write classroom_assignments/{courseId}_{courseWorkId} (challengeId, boardId, rubricWeights)
    BE-->>SPA: Return assignment summary & Classroom URL
```

#### Concrete `courses.courseWork.create` Request Payload
```json
{
  "title": "Lab 01: Blinking an LED (Raspberry Pi 4 B)",
  "description": "1. Open the Hardware Lab link below.\n2. Answer the prerequisite MCQ.\n3. Wire the LED to GPIO + GND via breadboard and write Python code to blink at 1Hz.\n4. Verify compilation/validation and click 'Turn In to Classroom'.",
  "materials": [
    {
      "link": {
        "url": "https://app.hardwarelab.example/?courseId=6841920145&courseWorkId=PENDING_OR_CALLBACK",
        "title": "Launch Interactive Hardware Lab"
      }
    }
  ],
  "workType": "ASSIGNMENT",
  "state": "PUBLISHED",
  "maxPoints": 100,
  "dueDate": { "year": 2026, "month": 12, "day": 18 },
  "dueTime": { "hours": 18, "minutes": 0, "seconds": 0 },
  "submissionModificationMode": "MODIFIABLE_UNTIL_TURNED_IN"
}
```
> **Implementation Tip**: Because Google Classroom assigns `courseWorkId` *during* `courses.courseWork.create`, create the `courseWork` first with a stable internal `assignmentId` query param (`?assignmentId=<uuid>`) or immediately call `courses.courseWork.patch` (`updateMask=materials`) to inject `?courseId=...&courseWorkId=...`. Using an internal `assignmentId` UUID generated before `courses.courseWork.create` avoids a second API write.

---

### 1.2 Student Flow: Launch, Build, Validate/Burn & Turn In

#### Codebase Mapping
1. **Launch & Hydrate ([`App.tsx`](../App.tsx), [`LabApp.tsx`](../LabApp.tsx))**:
   - Student clicks the assignment link in Google Classroom -> opens `/?assignmentId=...` (or `?courseId=...&courseWorkId=...`).
   - If not signed in, prompt Firebase Google Sign-In (`openid email profile`).
   - Frontend fetches `GET /api/classroom/assignments/resolve?courseId=...&courseWorkId=...` and boots `LabApp` with `board`, `challenge` (or `initialProject` template), and a new `classroomContext` prop (`{ courseId, courseWorkId, submissionId, maxPoints }`).
   - If `challenge` is present, [`ChallengeMCQModal.tsx`](../LabApp.tsx#L1180-L1186) gates entry until `isMcqPassed` is `true` (recording `mcqAttempts` for optional grading telemetry).
2. **Circuit Build, AI Evaluation & Hardware Burn**:
   - Student wires components on [`LabCanvas.tsx`](../LabCanvas.tsx) (`userConnections`) and edits code in [`LabCodePanel.tsx`](../LabCodePanel.tsx) (`userCode`).
   - Student runs **"Check Solution"** (`handleCheckSolution` at [`LabApp.tsx:1065-1091`](../LabApp.tsx#L1065-L1091)) -> calls `POST /api/evaluateChallengeSolution`.
   - Student opens **"Burn to Hardware"** ([`components/HardwareBurnPanel.tsx`](../components/HardwareBurnPanel.tsx)) and runs either:
     - **Verify / Compile** (`compileOnly = true`) or **Burn Code** (`compileOnly = false`) for `arduino-uno`, `arduino-nano`, `arduino-mega`, `esp32`, `esp8266` via `compileCodeForBoard()` in [`services/hardwareCompilerService.ts`](../services/hardwareCompilerService.ts#L239-L260) -> returns `CompileResponse` (`success`, `compileTimeMs`, `memoryUsage`).
     - **Verify Syntax** or **Validate & Deploy** for `raspberry-pi` via `validateRaspberryPiCode()` ([`services/hardwareCompilerService.ts:262-282`](../services/hardwareCompilerService.ts#L262-L282)) -> returns `PythonValidateResponse` (`valid`, `errors`, `warnings`).
   - `LabApp.tsx` tracks the latest verification artifact (`lastCompileStatus`, `lastEvaluationResult`, `lastBurnSuccess`) in `classroomSubmissionTelemetry` state.
3. **Export Snapshot / PDF & Turn In**:
   - Currently, [`LabCanvas.tsx:457-563`](../LabCanvas.tsx#L457-L563) exports the wiring diagram JPEG (`html2canvas` on `captureRef.current`) or multi-page A4 PDF (`jsPDF` + `autoTable`) directly to the user's downloads folder (`pdf.save(...)`).
   - Refactor `handleDownloadPdf` / `handleDownloadImage` into reusable generators (`generateLabReportPdfBlob()` and `generateWiringSnapshotBlob()`) so clicking **"Turn In to Classroom"** automatically:
     1. Saves the student's `SavedProject` to Firestore (`POST /api/projects` with `classroomAssignmentId`), producing a read-only/teacher-reviewable project URL (`?viewProjectId=...`).
     2. Captures the wiring PNG / PDF report Blob (`jsPDF.output('blob')`) and uploads it via `unified-backend` (either to the student's Google Drive using the non-restricted `drive.file` scope so it attaches natively as a `driveFile` in Classroom, **or** to a private Cloud Storage bucket with a teacher-authenticated download endpoint attached as a `link`).
     3. Calls `POST /api/classroom/submissions/turn-in`.

#### Student Flow Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant GCUI as "Google Classroom UI"
    participant SPA as "Hardware Lab SPA (LabApp + HardwareBurnPanel)"
    participant HC as "hardware-compiler-service"
    participant BE as "unified-backend (/api/classroom/*)"
    participant Drive as "Google Drive API (drive.file)"
    participant GCAPI as "Google Classroom API v1"

    Student->>GCUI: Click assignment link (?courseId=...&courseWorkId=...)
    GCUI->>SPA: Open Hardware Lab SPA
    SPA->>BE: GET /api/classroom/assignments/resolve (Firebase ID Token)
    BE->>GCAPI: GET /v1/courses/{courseId}/courseWork/{courseWorkId}/studentSubmissions?userId=me
    GCAPI-->>BE: Return studentSubmission (id, state)
    BE-->>SPA: Return Challenge / Template + submissionId

    Student->>SPA: Complete ChallengeMCQModal + wire circuit + write code
    Student->>SPA: Click "Verify / Compile" or "Burn Code" in HardwareBurnPanel
    SPA->>HC: POST /api/v1/compile/{board} or /api/v1/validate/raspberry-pi
    HC-->>SPA: CompileResponse (success=true) / PythonValidateResponse (valid=true)

    Student->>SPA: Click "Check Solution" (Challenge Mode)
    SPA->>BE: POST /api/evaluateChallengeSolution
    BE-->>SPA: ChallengeEvaluationResponse { isCorrect, feedback }

    Student->>SPA: Click "Turn In to Classroom"
    Note over SPA: Check if student granted classroom.coursework.me + drive.file
    opt Incremental Student OAuth not yet granted
        SPA->>BE: GET /api/classroom/oauth/start?role=student
        BE-->>SPA: Google OAuth URL (classroom.coursework.me + drive.file)
        Student->>BE: Approve scopes -> callback stores encrypted refresh_token
    end
    SPA->>SPA: Generate PDF Report Blob (jsPDF + html2canvas) & wiring PNG
    SPA->>BE: POST /api/classroom/submissions/turn-in (SavedProject + PDF Blob + telemetry)
    BE->>BE: Persist SavedProject in Firestore + compute Auto-Grade
    BE->>Drive: Multipart upload PDF to student's Drive (drive.file)
    Drive-->>BE: Return driveFileId
    BE->>GCAPI: POST .../studentSubmissions/{id}:modifyAttachments (driveFile + project link)
    BE->>GCAPI: POST .../studentSubmissions/{id}:turnIn
    BE->>GCAPI: PATCH .../studentSubmissions/{id}?updateMask=draftGrade,assignedGrade
    GCAPI-->>BE: 200 OK (TURNED_IN + grade synced)
    BE-->>SPA: Show "Turned In to Google Classroom" confirmation
```

#### Attachment Options: `driveFile` vs `link`
In Google Classroom `studentSubmissions.modifyAttachments`, `Attachment` supports only `driveFile`, `youTubeVideo`, `link`, or `form` (raw binary PDFs cannot be uploaded directly to Classroom).

| Attachment Strategy | Scopes Required | Teacher Experience in Classroom Grader | Recommendation |
| :--- | :--- | :--- | :--- |
| **Option A: Google Drive Upload (`driveFile`) + Lab Deep Link (`link`)** | `classroom.coursework.me` + `drive.file` | **Best**: PDF lab report renders inline in Google Classroom's SpeedGrader pane alongside a clickable link to inspect the live circuit in Hardware Lab. | **Recommended** (`drive.file` is **not** a Restricted scope; it only accesses files created by Hardware Lab). |
| **Option B: GCS Signed URL / Authenticated Viewer Link (`link` only)** | `classroom.coursework.me` only | **Good**: Student attaches two links (Live Project Link + PDF Report Viewer Link). Fewer OAuth scopes, zero Drive quota issues. | **Fallback** if a school's Workspace Admin blocks Google Drive API for third-party apps. |

---

### 1.3 Auto-Grading Sync Architecture

#### Mapping Existing Repo Signals to Classroom Grades
The codebase already produces two authoritative evaluation signals—and in Challenge Mode, a prerequisite MCQ check—that combine cleanly into a transparent, auditable grade out of `maxPoints` (default `100`):

| Signal | Source in Repo | Weight (Default Rubric) | Pass / Fail Logic |
| :--- | :--- | :--- | :--- |
| **1. Concept Check (MCQ)** | `Challenge.mcq` & `isMcqPassed` in [`LabApp.tsx:109,1180`](../LabApp.tsx#L109) *(Challenge mode only)* | **15 pts** | `15` if passed on first attempt, `10` if passed after retry (`0` if Sandbox template without MCQ; redistribute weights). |
| **2. Hardware Compile / Python Validation** | [`CompileResponse.success`](../services/hardwareCompilerService.ts#L34) or [`PythonValidateResponse.valid`](../services/hardwareCompilerService.ts#L58) | **35 pts** | `35` if `success === true` (C++ `arduino-cli` exit 0) or `valid === true` (Python AST parse clean). Optional **+5 bonus / badge** if physical Web Serial burn (`phase === 'success'` in [`HardwareBurnPanel.tsx:393,410`](../components/HardwareBurnPanel.tsx#L393)) succeeded. |
| **3. AI Circuit & Code Evaluation** | [`ChallengeEvaluationResponse`](../types.ts#L188-L191) from `POST /api/evaluateChallengeSolution` ([`backend/src/index.ts:209`](../backend/src/index.ts#L209)) | **50 pts** | `50` if `isCorrect === true` **and** `wiringErrors.length === 0`; `20` partial credit if wired without short-circuit (`wiringErrors.length === 0`) and student submitted attempt; `0` if unverified or critical `WiringError` (`Short Circuit`, `GPIO to Power`). |

> **Security Requirement — Server-Side Score Verification**: Never trust a score integer sent from the browser! When the student clicks **Turn In**, `unified-backend` must re-run (or verify signed server-side receipts for) `evaluateChallengeSolution` and `hardware-compiler-service` compilation/validation before patching Classroom grades.

#### `draftGrade` vs `assignedGrade` Policy (Teacher-Configurable)
Google Classroom supports two distinct grade fields on `studentSubmissions.patch`:
- **`draftGrade`**: Visible **only to the teacher** in Classroom until the teacher reviews and clicks *Return*.
- **`assignedGrade`**: Immediately visible to the student (and finalized when returned).

**Recommended Default**:
- For **AI-evaluated challenges** (`evaluateChallengeSolution`), write **`draftGrade` only** by default so teachers can spot-check AI feedback (`ChallengeEvaluationResponse.feedback` posted as a teacher-visible note or stored in the linked Hardware Lab submission viewer) before returning grades—protecting against LLM false positives/negatives.
- Provide a per-assignment toggle **"Auto-publish final grade (`assignedGrade`)"** for deterministic checks (MCQ + compiler pass) or large college labs.

#### Exact Classroom Grade Patch Call
Note the **credential rule**: `studentSubmissions.patch` requires a **teacher** OAuth token (`classroom.coursework.students`), **not** the student's token! Therefore, `unified-backend` loads the **course teacher's** encrypted refresh token from `classroom_tokens/{teacherUid}` (referenced via `classroom_assignments/{assignmentKey}.teacherUid`) to execute the grade patch asynchronously after the student turns in.

```http
PATCH https://classroom.googleapis.com/v1/courses/{courseId}/courseWork/{courseWorkId}/studentSubmissions/{submissionId}?updateMask=draftGrade
Authorization: Bearer <TEACHER_ACCESS_TOKEN>
Content-Type: application/json

{
  "draftGrade": 85
}
```
*(If "Auto-publish final grade" is enabled by the teacher, set `updateMask=draftGrade,assignedGrade` and include both fields, followed optionally by `studentSubmissions.return`.)*

---

## 2. GCP OAuth 2.0, Scopes & Token Management

### 2.1 Exact Google Classroom API v1 Scopes

| Scope URI | Classification | Used By | Purpose in Hardware Lab |
| :--- | :--- | :--- | :--- |
| `openid`, `email`, `profile` | Standard (Non-sensitive) | All Users | Basic Firebase Sign-In & account matching. |
| `https://www.googleapis.com/auth/classroom.courses.readonly` | Sensitive | Teacher (and Student optionally) | `courses.list` to display active classes in Teacher Dashboard. |
| `https://www.googleapis.com/auth/classroom.rosters.readonly` | Sensitive | Teacher | `courses.students.list` to sync student names/IDs into `classroom_rosters`. |
| `https://www.googleapis.com/auth/classroom.profile.emails` | Sensitive | Teacher | Required alongside `rosters.readonly` so `students.list` returns `profile.emailAddress` to match students to Hardware Lab UIDs. |
| `https://www.googleapis.com/auth/classroom.coursework.students` | Sensitive | Teacher | `courses.courseWork.create/patch` and `studentSubmissions.patch` (auto-grading sync). |
| `https://www.googleapis.com/auth/classroom.coursework.me` | Sensitive | Student | `studentSubmissions.list`, `modifyAttachments`, and `turnIn`. |
| `https://www.googleapis.com/auth/drive.file` | Sensitive (Non-Restricted) | Student | Upload **only** the student's exported Lab PDF/PNG to their Drive for attachment (`driveFile`). |

> **Scope Minimization Rule**: **Never** request `https://www.googleapis.com/auth/drive` (full Drive access) or `https://www.googleapis.com/auth/classroom.rosters` (write rosters). Full `drive` is a **Restricted Scope** that drastically increases CASA Tier 2 cost and rejection risk. `drive.file` grants access strictly to files created by our app.

---

### 2.2 Incremental Authorization Strategy

**Do NOT ask for Google Classroom scopes during initial login or basic Sandbox usage.**
1. **Tier 0 — Basic Login (`Firebase Auth`)**:
   - Requests only `openid email profile`. Users exploring Sandbox mode, Academy, or public Challenges never see a Classroom permission prompt.
2. **Tier 1 — Student Turn-In Flow**:
   - Triggered **only** when a student clicks **"Connect & Turn In to Classroom"** inside an assignment launched from Classroom.
   - Requests `classroom.coursework.me` + `drive.file` with `include_granted_scopes=true`.
   - Students are **never** asked for `classroom.coursework.students` or `classroom.rosters.readonly`.
3. **Tier 2 — Teacher Classroom Sync Flow**:
   - Triggered **only** when a user with `teacher` / `school_admin` intent clicks **"Connect Google Classroom"** in the Teacher Dashboard.
   - Requests `classroom.courses.readonly`, `classroom.rosters.readonly`, `classroom.profile.emails`, and `classroom.coursework.students` with `include_granted_scopes=true`.

#### OAuth Authorization URL Parameters (`unified-backend`)
```ts
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_OAUTH_CLIENT_ID,
  process.env.GOOGLE_OAUTH_CLIENT_SECRET,
  `${process.env.BACKEND_PUBLIC_URL}/api/classroom/oauth/callback`
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',          // Required to receive a refresh_token
  include_granted_scopes: true,    // Incremental authorization preserves earlier scopes
  prompt: hasStoredRefreshToken ? 'select_account' : 'consent',
  scope: scopesForRole(role),
  state: signedCsrfStateToken,     // Random nonce stored in Firestore (5-min TTL)
  login_hint: req.user.email,      // Pre-selects the user's Workspace email
});
```
> **Important Gotcha**: Google only returns `refresh_token` when `prompt=consent` (or on the user's very first authorization). If a user already authorized Tier 0 via Firebase Auth, omitting `prompt=consent` on Tier 1/2 can cause `tokens.refresh_token` to be `undefined`. Always set `prompt: 'consent'` when `classroom_tokens/{uid}` does not yet hold a valid encrypted refresh token, and guard against overwriting an existing `refresh_token` if Google omits it on re-auth.

---

### 2.3 Encrypted Refresh-Token Storage (Firestore + Cloud KMS)

Never store plaintext OAuth `refresh_token`s in Firestore. Use **Google Cloud KMS** symmetric encryption in `asia-south1` (matching the production region in [`GCP_Production_Deployment_Guide.md`](./GCP_Production_Deployment_Guide.md)).

#### IAM & KMS Setup
- **Key Ring**: `hardware-lab-keyring` (`asia-south1`)
- **CryptoKey**: `classroom-oauth-refresh-key` (Symmetric encrypt/decrypt, 90-day automatic rotation)
- **IAM Binding**: Grant `roles/cloudkms.cryptoKeyEncrypterDecrypter` **only** to `backend-runner-sa` (Cloud Run `unified-backend`). `compiler-runner-sa` (`hardware-compiler-service`) must have **zero** KMS or Firestore access.

#### Firestore Schema (`classroom_tokens/{uid}`)
```ts
// Collection: classroom_tokens/{uid} (Server-only: blocked for all client SDK reads/writes in firestore.rules)
interface ClassroomTokenDoc {
  uid: string;                        // Firebase Auth UID
  googleSub: string;                  // Google account immutable ID
  googleEmail: string;
  roleScopeSet: 'student' | 'teacher';
  grantedScopes: string[];
  encryptedRefreshTokenBase64: string; // KMS ciphertext (Buffer -> base64)
  kmsKeyVersionName: string;
  tokenStatus: 'active' | 'revoked' | 'needs_reauth';
  updatedAt: FirebaseFirestore.Timestamp;
}
```

#### Backend Encrypt / Decrypt Helpers (`backend/src/services/kmsTokenService.ts`)
```ts
import { KeyManagementServiceClient } from '@google-cloud/kms';

const kms = new KeyManagementServiceClient();
const keyName = kms.cryptoKeyPath(
  process.env.GOOGLE_CLOUD_PROJECT!,
  process.env.GCP_REGION || 'asia-south1',
  'hardware-lab-keyring',
  'classroom-oauth-refresh-key'
);

export async function encryptRefreshToken(plaintextToken: string): Promise<string> {
  const [result] = await kms.encrypt({
    name: keyName,
    plaintext: Buffer.from(plaintextToken, 'utf8'),
  });
  return Buffer.from(result.ciphertext as Uint8Array).toString('base64');
}

export async function decryptRefreshToken(ciphertextBase64: string): Promise<string> {
  const [result] = await kms.decrypt({
    name: keyName,
    ciphertext: Buffer.from(ciphertextBase64, 'base64'),
  });
  return Buffer.from(result.plaintext as Uint8Array).toString('utf8');
}
```

#### Token Lifecycle & Revocation Handling
1. **Short-lived Access Tokens**: Mint `access_token` on demand in memory inside `unified-backend` (or cache in-memory with `expiry_date - 60s` buffer); never persist `access_token` to Firestore or send it to the client.
2. **Revoked / Expired Tokens (`invalid_grant`)**: If a teacher revokes access in Google Account Security or an institutional admin changes policy, Google returns `400 invalid_grant` on refresh. Immediately set `tokenStatus = 'needs_reauth'` on `classroom_tokens/{uid}` and return `409 CLASSROOM_REAUTH_REQUIRED` to the UI so the user sees a one-click "Reconnect Google Classroom" button.
3. **Security Rules**: Add `match /classroom_tokens/{uid} { allow read, write: if false; }` in `firestore.rules` so Firebase Client SDKs can never read ciphertext or metadata.

---

## 3. Practical Reality Check: Google App Verification & CASA Tier 2

Teams often underestimate how long and expensive Google OAuth approval is for Classroom scopes. Plan product launches around these real-world constraints.

### 3.1 What Happens in Production Without Verification

If your GCP OAuth Consent Screen is set to **External** and has not passed Google's verification:
- **In `Testing` mode**: Hard cap of **100 total test users** (manually listed by email in GCP Console). Any 101st user gets `Error 403: access_denied`. Refresh tokens issued in `Testing` mode also **expire after 7 days**, forcing weekly re-logins.
- **In `In Production` (Unverified) mode**: Users see the scary **"Google hasn't verified this app"** warning screen with a hidden *"Advanced -> Go to app (unsafe)"* link—and **Google Workspace for Education domains block unverified apps completely by default**, meaning students and teachers cannot proceed past the warning at all.

### 3.2 Google OAuth Verification Process

Because Classroom scopes (`classroom.courses.readonly`, `classroom.rosters.readonly`, `classroom.coursework.students`, `classroom.coursework.me`) are **Sensitive Scopes** (and `drive.file` is also checked during brand/scope review):
1. **Domain & Brand Verification**: Verify domain ownership in Google Search Console; ensure homepage, Privacy Policy, and Terms of Service live on that exact verified domain and explain Classroom/student data handling.
2. **YouTube Scope Demo Video**: Record an unlisted YouTube video showing:
   - The exact OAuth consent screen with your GCP `client_id` visible in the browser URL bar.
   - Each requested scope mapped to a live product action (Teacher syncing courses -> publishing assignment -> Student turning in -> Grade patching).
3. **Timeline**: **2–6 weeks** for brand + sensitive scope review (usually 2–4 back-and-forth emails with Google Trust & Safety questioning why each scope is needed—especially `rosters.readonly` vs `profile.emails`).

### 3.3 CASA Tier 2 Security Assessment (Cost & Timeline Reality)

Google's **Cloud Application Security Assessment (CASA)** framework (administered with the App Defense Alliance) governs third-party apps accessing sensitive/restricted Google user data:
- **When CASA Tier 2 Is Triggered**:
  - **Mandatory** if your app requests any **Restricted Scope** (e.g., full `drive`, `gmail.readonly`). Even though `classroom.*` and `drive.file` are classified as Sensitive rather than Restricted, Google Trust & Safety increasingly requires **CASA Tier 2** for EdTech apps handling student data at scale or requesting Workspace roster/coursework write access, and many US/EU school districts require a CASA Tier 2 Letter of Assessment (LOA) during procurement.
  - **Tier 1 (Self-Assessment)** is free when eligible, whereas **CASA Tier 2 (Lab-Verified Assessment)** requires an authorized ADA assessor (e.g., **TAC Security, Leviathan Security, Bishop Fox, DEKRA**).
- **Real-World Cost & Timeline**:
  - **Cost**: **~$540–$1,800+ USD/year** (entry-level Tier 2 scans via Google partner assessors such as TAC Security start around ~$540–$720 for small apps, rising to $1,500–$3,000+ if multi-service scopes or remediation re-scans are needed). **Annual re-certification** is required every 12 months.
  - **Timeline**: **4–8 weeks** (application scoping -> automated SAST/DAST scan + OWASP ASVS Level 2 questionnaire -> fixing findings such as missing CSP headers, HSTS, rate limiting, or dependency CVEs -> final Letter of Assessment submission to Google).
- **Pre-CASA Hardening Checklist (Matches Repo Gaps)**:
  - Before paying an assessor, resolve the frontend/backend readiness items noted in [`GCP_Production_Deployment_Guide.md`](./GCP_Production_Deployment_Guide.md#2-pre-deployment-codebase-readiness-checklist): remove `https://cdn.tailwindcss.com` JIT script from `index.html` to enable strict **Content-Security-Policy (CSP)**, replace `DUMMY_USER_ID` in `backend/src/index.ts` with Firebase Auth JWT verification, enforce strict CORS allowlists (no wildcard `*` on `unified-backend`), and ensure no JSON credentials exist in container images.

---

### 3.4 Practical Pilot Workaround: School Workspace Admin "Trusted App" Allowlisting

You do **not** need to wait 8 weeks for public OAuth verification / CASA Tier 2 before onboarding your first **5–20 pilot schools**.

If a pilot school uses **Google Workspace for Education** (`@schoolname.edu` / `@school.edu.in`), their IT Admin can allowlist your OAuth Client ID internally:

1. Keep your OAuth Consent Screen in **`In Production` (Unverified)**—**not** `Testing` mode (because `Testing` mode still enforces the 100-user cap and 7-day token expiry!).
2. Provide the school's Google Workspace Admin with your **OAuth 2.0 Client ID** (e.g., `1234567890-abc...apps.googleusercontent.com`) and a 1-page setup guide:
   - Open **Google Admin Console** (`admin.google.com`).
   - Navigate to **Security -> Access and data control -> API controls -> App access control -> Manage Third-Party App Access**.
   - Click **Add app -> OAuth App Name or Client ID**, search your Client ID, and select it.
   - Assign access for the pilot Org Units (e.g., `/Teachers` and `/Students/Grade-8`) as **Trusted** (*"Can access all Google services"* or *"Specific Google data"*).
3. **Result for Pilot Schools**:
   - Teachers and students inside that Workspace domain bypass the *"Google hasn't verified this app"* block screen and receive normal long-lived refresh tokens while your public Google OAuth Verification & CASA Tier 2 review runs in parallel.
4. **Limitation of This Workaround**:
   - **Only works for managed Google Workspace domains** where an IT Admin trusts your Client ID. It **does not** work for personal `@gmail.com` accounts (see Section 4.1).

---

## 4. Edge Cases & Fallback Strategies

### 4.1 Personal `@gmail.com` Classroom vs. Google Workspace for Education

Many Indian coaching academies, ATL mentors, and independent tutors run Google Classroom on free personal `@gmail.com` accounts rather than a paid/free Workspace for Education domain. Handle these differences explicitly:

| Dimension | Google Workspace for Education (`@school.edu`) | Personal `@gmail.com` Classroom | Product Handling in Hardware Lab |
| :--- | :--- | :--- | :--- |
| **Unverified App Bypass** | IT Admin can mark Client ID as **Trusted**. | **Impossible** — users hit the unverified warning (or 100-user Testing cap) until OAuth Verification passes. | For `@gmail.com` beta tutors before verification, add up to 100 emails as OAuth Test Users or use Magic Class Links (Section 4.3). |
| **Cross-Domain Enrollment** | Workspace Admins often restrict Classroom so external `@gmail.com` students cannot join Workspace classes (and Workspace students cannot join `@gmail.com` classes). | Only personal `@gmail.com` users can join by default. | Surface a clear error when `403 PERMISSION_DENIED` / `CourseNotAccessible` occurs; tell student to sign in with the exact Google account enrolled in that Classroom. |
| **Roster Email Visibility** | `courses.students.list` + `classroom.profile.emails` returns student `emailAddress`. | Email may be omitted if restricted or mismatched; `userId` (Google `sub`) is always returned. | Match students primarily by **Google `userId` (`sub`)** from Firebase Auth `providerData` rather than email alone! |
| **Student Age / Consent Controls** | Workspace Admins configure age-based access (Under-18 restrictions block unconfigured third-party apps since 2023 Google Workspace updates!). | No central admin consent toggle. | Remind Workspace Admins to configure **Third-Party App Access for Under-18 OUs** in Google Admin Console—otherwise students under 18 get `Error 400: admin_policy_enforced`. |

---

### 4.2 Rate Limits, Quotas & Exponential Backoff

Google Classroom API v1 enforces strict per-project and per-user rate limits (typically ~100–300 queries/minute per user/project depending on method, with burst limits on `studentSubmissions.patch` and `courses.students.list`). In a 40-student computer lab where everyone clicks **Turn In** within the same 30 seconds, naive synchronous calls will trigger `429 RESOURCE_EXHAUSTED` or `403 rateLimitExceeded`.

**Production Mitigation Rules**:
1. **Cache Courses & Rosters in Firestore**:
   - Store `courses` and `students` in `classroom_courses/{courseId}` and `classroom_rosters/{courseId}` with a `lastSyncedAt` timestamp.
   - Serve the Teacher Dashboard from Firestore; only call Google `courses.list` / `students.list` when the teacher clicks **"Sync"** or when `lastSyncedAt` is older than 6 hours.
2. **Truncated Exponential Backoff with Jitter**:
   - Wrap all Classroom & Drive API calls in `unified-backend` with retry logic on HTTP `429`, `500`, `502`, `503`, and `403` (`rateLimitExceeded` / `userRateLimitExceeded`):
     ```ts
     async function withClassroomBackoff<T>(fn: () => Promise<T>, maxRetries = 4): Promise<T> {
       for (let attempt = 0; attempt <= maxRetries; attempt++) {
         try {
           return await fn();
         } catch (err: any) {
           const status = err?.code || err?.response?.status;
           const reason = err?.response?.data?.error?.errors?.[0]?.reason;
           const retryable = status === 429 || status >= 500 ||
             (status === 403 && ['rateLimitExceeded', 'userRateLimitExceeded'].includes(reason));
           if (!retryable || attempt === maxRetries) throw err;

           const baseMs = Math.min(16000, 1000 * Math.pow(2, attempt));
           const jitterMs = Math.floor(Math.random() * 500);
           await new Promise((r) => setTimeout(r, baseMs + jitterMs));
         }
       }
       throw new Error('Unreachable');
     }
     ```
3. **Decouple Turn-In from Teacher Grade Patch**:
   - On student **Turn In**, immediately record the submission in Firestore (`classroom_submissions/{submissionDocId}`), attach + `turnIn` using the student's token, and return success to the student.
   - Enqueue the teacher-token `studentSubmissions.patch` grade sync via **Cloud Tasks** (throttled to e.g. `10 dispatches/sec` per teacher/course) so a simultaneous class turn-in never exhausts the teacher's per-user quota.

---

### 4.3 Non-Google Schools Fallback (ATL Labs, CBSE, Microsoft Teams, Canvas/Moodle)

Many Indian **Atal Tinkering Labs (ATL)**, CBSE/ICSE schools, and universities using **Microsoft Teams for Education**, **Moodle**, or **Canvas** do not use Google Classroom. Never lock classroom workflows exclusively behind Google OAuth.

1. **Phase 1 Fallback (Zero-Integration): Shareable Class Links + CSV Gradebook Export**
   - **Class Assignment Links**: Teachers create a **Hardware Lab Class** in Firestore (`classes/{classId}`) and share a simple URL (`?classId=...&challengeId=pi-blink-led`) or 6-character Join Code (`ATL-482`). Students log in with Email/Password or Google Sign-In (basic `openid` only, no Classroom scopes), complete the lab, and click **"Submit to Class"**.
   - **CSV Gradebook Export (`GET /api/classes/{classId}/export.csv`)**:
     Exports a ready-to-import spreadsheet compatible with Excel, Google Sheets, Moodle grade import, and Indian school ERPs:
     ```csv
     Student Name,Email,Roll No,Assignment Title,Board,MCQ Score (15),Compile/Validate (35),AI Eval (50),Total Score (100),Hardware Burn Verified,Submitted At,Project Link
     Aarav Sharma,aarav@school.in,101,Blinking an LED,raspberry-pi,15,35,50,100,No,2026-12-09T10:14:22Z,https://app.hardwarelab.example/?viewProjectId=abc123
     ```
2. **Phase 2 Roadmap: LTI 1.3 (Canvas, Moodle, Blackboard, Schoology) & Microsoft Graph Education**
   - **LTI 1.3 Advantage**: Implement OIDC Third-Party Initiated Login (`/api/lti/login`, `/api/lti/launch` via `ltijs` or custom Express handler), **Deep Linking** (so teachers pick `CHALLENGES` or `SavedProject` templates inside Canvas/Moodle), and **Assignment and Grade Services (AGS)** to push scores from `evaluateChallengeSolution` + `CompileResponse` back into Canvas/Moodle gradebooks without Google Classroom.
   - **Microsoft Teams for Education**: Optional Microsoft Graph `/education/classes/{id}/assignments` adapter reusing the exact same `classroom_assignments` / rubric scoring engine in `unified-backend`.

---

## 5. Implementation Summary & Phased Rollout

| Phase | Scope | Key Deliverables |
| :--- | :--- | :--- |
| **Phase 1 (Weeks 1–2): Core Auth & Deep-Linking** | Replace `DUMMY_USER_ID` in `backend/src/index.ts`; URL query-param routing in `App.tsx` + `LabApp.tsx`; Class Join Codes + CSV Gradebook Export. | Immediate value for ATL & non-Google schools without waiting on OAuth review. |
| **Phase 2 (Weeks 3–5): Google Classroom Teacher & Student Flows** | Cloud KMS `classroom_tokens`; incremental OAuth endpoints; `courses.list`, `students.list`, `courseWork.create`; `LabCanvas.tsx` Blob PDF export -> `drive.file` + `modifyAttachments` + `turnIn`; Auto-Grading (`draftGrade`) via Cloud Tasks. | Pilot launch with 5–10 Google Workspace schools via Admin **"Trusted App"** allowlisting. |
| **Phase 3 (Weeks 6–12): Public Launch & Compliance** | Google OAuth Brand & Sensitive Scope Verification + CASA Tier 2 lab assessment (~$540–$1,800, 4–8 weeks); LTI 1.3 Advantage for Canvas/Moodle. | Open self-serve Google Classroom onboarding for all Workspace & `@gmail.com` teachers. |
