# AI Proto School — GCP Production Deployment Guide

This guide provides the end-to-end, DIY-ready production blueprint for deploying **AI Proto School** onto **Google Cloud Platform (GCP)** in `asia-south1` (Mumbai). It covers the production architecture, codebase readiness checklist, cost and scaling governance, step-by-step manual provisioning (PowerShell & Bash), keyless GitHub Actions CI/CD pipelines, and post-deploy verification & rollback runbooks.

> **Related Guide:** For the single-service quickstart covering only `hardware-compiler-service`, see [`Cloud_Run_Deployment_Guide.md`](./Cloud_Run_Deployment_Guide.md).  
> **Scope & Verification:** Every file path, route, port, environment variable, and Terraform configuration in this guide is verified against the repository (`backend/`, `hardware-compiler-service/`, `services/`, `firebase.ts`, `index.html`, `package.json`, `types.ts`, and `.github/workflows/deploy.yaml`).

---

## Table of Contents

- [1. Production Architecture Overview](#1-production-architecture-overview)
  - [End-to-End Request & Data Flow](#end-to-end-request--data-flow)
  - [Production CI/CD & Infrastructure Pipeline](#production-cicd--infrastructure-pipeline)
  - [Component Summary](#component-summary)
- [2. Codebase Readiness: Implemented vs. Pre-Deployment Hardening Checklist](#2-codebase-readiness-implemented-vs-pre-deployment-hardening-checklist)
  - [2A. Already Implemented in Codebase (Verified)](#2a-already-implemented-in-codebase-verified)
  - [2B. Pre-Deployment Hardening Checklist](#2b-pre-deployment-hardening-checklist)
- [3. Architecture Rationale, Cost Governance & Scaling Blueprint](#3-architecture-rationale-cost-governance--scaling-blueprint)
  - [3.1 Hosting Choice: Firebase Hosting (`/api/**` Rewrite) vs. GCS + External HTTPS LB + Cloud CDN](#31-hosting-choice-firebase-hosting-api-rewrite-vs-gcs--external-https-lb--cloud-cdn)
  - [3.2 Cloud Run v2 Scale-to-Zero + Optional Cloud Scheduler School-Hours Warmup](#32-cloud-run-v2-scale-to-zero--optional-cloud-scheduler-school-hours-warmup)
  - [3.3 Single Unified GCP Project vs. Hybrid Cross-Project Setup](#33-single-unified-gcp-project-vs-hybrid-cross-project-setup)
  - [3.4 AI Token Cost Governance (Largest Unit-Cost Lever)](#34-ai-token-cost-governance-largest-unit-cost-lever)
  - [3.5 Cloud Run v2 Scaling & Concurrency Tuning Matrix](#35-cloud-run-v2-scaling--concurrency-tuning-matrix)
  - [3.6 Monthly Cost Estimates by Traffic Tier (`asia-south1`)](#36-monthly-cost-estimates-by-traffic-tier-asia-south1)
  - [3.7 GCP Billing Budgets & Automated Cost Guardrails](#37-gcp-billing-budgets--automated-cost-guardrails)
- [4. Step-by-Step DIY Manual Provisioning & First-Time Setup](#4-step-by-step-diy-manual-provisioning--first-time-setup)
  - [Prerequisites & Local Tooling](#prerequisites--local-tooling)
  - [Step 1: GCP Project Selection, Topology Choice, Billing Check & Required APIs](#step-1-gcp-project-selection-topology-choice-billing-check--required-apis)
  - [Step 2: Least-Privilege Service Accounts, Artifact Registry & GCS Terraform State Bucket](#step-2-least-privilege-service-accounts-artifact-registry--gcs-terraform-state-bucket)
  - [Step 3: Workload Identity Federation (OIDC) & GitHub Secrets/Variables](#step-3-workload-identity-federation-oidc--github-secretsvariables)
  - [Step 4: Firestore Native Mode (`asia-south1`), Composite Indexes, 30-Day TTL & Initial `super_admin`](#step-4-firestore-native-mode-asia-south1-composite-indexes-30-day-ttl--initial-super_admin)
  - [Step 5: Unified Backend (`backend/`) Containerization & Deployment](#step-5-unified-backend-backend-containerization--deployment)
  - [Step 6: Hardware Compiler (`hardware-compiler-service/`) Hardening & Deployment](#step-6-hardware-compiler-hardware-compiler-service-hardening--deployment)
  - [Step 7: Frontend SPA (`firebase.json`, Vite Build & Firebase Hosting)](#step-7-frontend-spa-firebasejson-vite-build--firebase-hosting)
- [5. Copy-Paste GitHub Actions CI/CD Pipelines](#5-copy-paste-github-actions-cicd-pipelines)
  - [Pipeline A: `.github/workflows/deploy.yaml` (`hardware-compiler-service`)](#pipeline-a-githubworkflowsdeployyaml-hardware-compiler-service)
  - [Pipeline B: `.github/workflows/deploy-backend.yaml` (`unified-backend`)](#pipeline-b-githubworkflowsdeploy-backendyaml-unified-backend)
  - [Pipeline C: `.github/workflows/deploy-frontend.yaml` (Frontend SPA → Firebase Hosting)](#pipeline-c-githubworkflowsdeploy-frontendyaml-frontend-spa--firebase-hosting)
- [6. Post-Deploy Verification, Security Hardening & Zero-Downtime Rollback Runbook](#6-post-deploy-verification-security-hardening--zero-downtime-rollback-runbook)
  - [6.1 Post-Deploy Verification Smoke Tests](#61-post-deploy-verification-smoke-tests)
  - [6.2 Production Security Hardening Checklist](#62-production-security-hardening-checklist)
  - [6.3 Zero-Downtime Rollback Runbook](#63-zero-downtime-rollback-runbook)

---

## 1. Production Architecture Overview

**AI Proto School** runs on a serverless, scale-to-zero **Google Cloud Platform (GCP)** architecture in `asia-south1` engineered around two platform constraints:

1. **Browser Web Serial API (`navigator.serial`) Requires HTTPS**: Flashing physical Arduino, ESP8266, and ESP32 boards directly from Chrome/Edge requires a secure HTTPS origin with low-latency edge delivery.
2. **Workload Separation (I/O-Bound Gateway vs. CPU/RAM-Bound Cross-Compiler)**:
   - `unified-backend` (Node.js 20 + Express) is **I/O-bound** (Firebase Auth verification, Firestore reads/writes, Vertex AI JSON generation, high HTTP concurrency).
   - `hardware-compiler-service` (Python 3.11 + FastAPI + `arduino-cli` with pre-baked AVR, ESP8266, and ESP32 cores) is **CPU/RAM-bound** (parallel GCC/Xtensa linking in `/tmp/compiler_workspace`, low per-container concurrency).
   - Deploying them as independent **Cloud Run v2** services under separate least-privilege Service Accounts (`backend-runner-sa` vs. `compiler-runner-sa`) prevents compilation spikes from starving AI/auth traffic and ensures the compiler container has **zero access** to Firestore, Vertex AI, Firebase Auth, or Secret Manager.

### End-to-End Request & Data Flow

```mermaid
flowchart LR
    User["Browser SPA (React 19 + Monaco + Web Serial API)"] -->|"HTTPS Anycast CDN (dist/)"| Hosting["Firebase Hosting (AI Proto School SPA)"]
    Hosting -->|"Same-Origin Rewrite /api/** (Zero CORS Preflight)"| Backend["Cloud Run v2: unified-backend (Node.js 20 + Express)"]
    User -->|"HTTPS /api/v1/* (VITE_HARDWARE_COMPILER_URL + CORS Allowlist)"| Compiler["Cloud Run v2: hardware-compiler-service (FastAPI + arduino-cli)"]

    Backend -->|"verifyIdToken() and Custom Claims"| FBAuth["Firebase Authentication"]
    Backend -->|"ADC (roles/aiplatform.user)"| Vertex["Vertex AI (Gemini Models)"]
    Backend -->|"ADC (roles/datastore.user)"| Firestore["Cloud Firestore Native (users, projects, api_logs, catalog/hardware_catalog, admin_audit_logs)"]
    Backend -->|"Optional External Keys (roles/secretmanager.secretAccessor)"| Secrets["Secret Manager"]

    Scheduler["Cloud Scheduler (Optional School-Hours Warmup)"] -->|"GET / every 12m (08:00-18:00 IST)"| Backend
    Scheduler -->|"GET /health every 12m (08:00-18:00 IST)"| Compiler

    GAR["Artifact Registry (asia-south1-docker.pkg.dev/hardware-lab-images)"] -->|"Container Images (keep_count=3)"| Backend
    GAR -->|"Container Images (keep_count=3)"| Compiler
```

### Production CI/CD & Infrastructure Pipeline

```mermaid
flowchart TD
    Push["Git Push or Tag (GitHub)"] -->|"OIDC Token (Zero JSON Keys)"| WIF["GCP Workload Identity Federation"]
    WIF -->|"Impersonates github-actions-deployer"| Jobs{"Path-Filtered CI/CD Jobs"}

    Jobs -->|"Frontend changes"| BuildSPA["Vite Build (npm ci and npm run build)"]
    BuildSPA --> DeployFH["Firebase Hosting Deploy (SPA + /api/** Rewrite)"]

    Jobs -->|"backend/** or types.ts"| BuildBE["Docker Buildx (Repo Root Context, -f backend/Dockerfile .)"]
    BuildBE -->|"Push SHA Tag"| GAR["Artifact Registry (hardware-lab-images)"]
    GAR --> TFBE["Terraform Apply (GCS Remote State: unified-backend/)"]
    TFBE --> CloudRunBE["Cloud Run v2: unified-backend"]

    Jobs -->|"hardware-compiler-service/**"| BuildHC["Docker Buildx (GHA Cache + --provenance=false --sbom=false)"]
    BuildHC -->|"Push vBuild and SHA Tags"| GAR
    GAR --> TFHC["Terraform Apply (GCS Remote State: hardware-compiler-service/)"]
    TFHC --> CloudRunHC["Cloud Run v2: hardware-compiler-service"]
```

### Component Summary

| Layer | Repository Path | GCP Target Service | Runtime Identity & Access |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | Root ([`index.html`](../index.html), [`package.json`](../package.json), [`App.tsx`](../App.tsx), [`firebase.ts`](../firebase.ts), `services/`) | **Firebase Hosting** *(recommended)* | Managed by Firebase Hosting; proxies `/api/**` to `unified-backend` via `firebase.json` |
| **Unified AI & DB Backend** | [`backend/`](../backend/) ([`src/index.ts`](../backend/src/index.ts), [`src/config/firebaseAdmin.ts`](../backend/src/config/firebaseAdmin.ts), [`src/middleware/auth.ts`](../backend/src/middleware/auth.ts), [`src/middleware/rbac.ts`](../backend/src/middleware/rbac.ts), [`src/services/catalogService.ts`](../backend/src/services/catalogService.ts), [`src/services/quotaService.ts`](../backend/src/services/quotaService.ts), [`src/config/plans.ts`](../backend/src/config/plans.ts), [`src/providers/geminiProvider.ts`](../backend/src/providers/geminiProvider.ts)) | **Cloud Run v2** (`unified-backend`, `asia-south1`) | `backend-runner-sa` (`roles/datastore.user`, `roles/aiplatform.user`, `roles/firebaseauth.admin`, `roles/secretmanager.secretAccessor`, `roles/logging.logWriter`) |
| **Hardware Compiler** | [`hardware-compiler-service/`](../hardware-compiler-service/) ([`app/main.py`](../hardware-compiler-service/app/main.py), [`app/compiler.py`](../hardware-compiler-service/app/compiler.py), [`app/config.py`](../hardware-compiler-service/app/config.py), [`Dockerfile`](../hardware-compiler-service/Dockerfile), [`terraform/`](../hardware-compiler-service/terraform/)) | **Cloud Run v2** (`hardware-compiler-service`, `asia-south1`) | `compiler-runner-sa` (`roles/logging.logWriter` only — **zero** Firestore, Vertex AI, Firebase Auth, or Secret Manager IAM roles) |
| **Database & Catalog** | `users`, `projects`, `api_logs` (30-day TTL), `admin_audit_logs`, `catalog/hardware_catalog` | **Cloud Firestore (Native Mode)** (`asia-south1`) | Accessed via Cloud Run ADC from `unified-backend` |
| **AI Engine** | `GeminiProvider` (`GEMINI_AUTH_MODE=vertex`, `GOOGLE_CLOUD_LOCATION=global`) | **Vertex AI (Gemini)** | Accessed via Cloud Run ADC from `unified-backend` |
| **Container Registry** | Built from repo root (`backend/Dockerfile`) and `hardware-compiler-service/Dockerfile` | **Artifact Registry** (`hardware-lab-images`, `asia-south1`) | Pulled by Cloud Run Service Agent; 3-version cleanup policy (`keep_count = 3`) |

> **Note on Legacy Empty Files:** `database/package.json`, `database/src/index.ts`, and `services/geminiService.ts` in the repository are 0-byte legacy stubs. All active AI, auth, catalog, quota, and Firestore routes live in [`backend/src/index.ts`](../backend/src/index.ts).

---

## 2. Codebase Readiness: Implemented vs. Pre-Deployment Hardening Checklist

An audit of the repository shows that core multi-tenant auth, RBAC, quota enforcement, and catalog caching are **already implemented**, while targeted production-hardening changes remain before promoting to production.

### 2A. Already Implemented in Codebase (Verified)

- [x] **Firebase Auth ID Token Verification ([`backend/src/middleware/auth.ts`](../backend/src/middleware/auth.ts))**:
  - `requireAuth()` and `optionalAuth()` verify Bearer ID tokens via `auth.verifyIdToken(token, false)` and extract `{ uid, email, emailVerified, role, schoolId, plan, claims }`.
  - Enforces email verification (`403 EMAIL_NOT_VERIFIED`) on protected routes and returns `503 AUTH_NOT_CONFIGURED` cleanly if Firebase Admin is unconfigured.
- [x] **Role-Based Access Control ([`backend/src/middleware/rbac.ts`](../backend/src/middleware/rbac.ts) & [`backend/src/index.ts`](../backend/src/index.ts))**:
  - `requireRole(allowedRoles)` enforces `student`, `teacher`, `school_admin`, and `super_admin` permissions.
  - Applied to AI catalog generation routes (`POST /api/getComponentDetails`, `POST /api/getBoardDetails`, `POST /api/getBoardNameSuggestions` → `teacher | school_admin | super_admin`), `GET /api/api-logs` (`school_admin` scoped by `schoolId`, or `super_admin`), `PUT /api/admin/catalog` (`super_admin`), and `POST /api/admin/users/:uid/role` (`super_admin`).
  - `canAccessProject()` (`backend/src/index.ts:169`) enforces project ownership, public reads, `school_admin` school scoping, and `teacher` `classroomIds` read access.
- [x] **Single-Document Consolidated Firestore Catalog ([`backend/src/services/catalogService.ts`](../backend/src/services/catalogService.ts) & [`backend/src/index.ts:331-347`](../backend/src/index.ts#L331-L347))**:
  - Stores all boards and components in a single Firestore document (`catalog/hardware_catalog`) seeded from [`backend/src/data/defaultCatalog.json`](../backend/src/data/defaultCatalog.json), eliminating `N+M` per-item reads.
  - Uses an in-memory Node.js cache (`DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000`, overridable via `CATALOG_CACHE_TTL_MS`), SHA-256 weak `ETag` (`W/"..."`), `If-None-Match` → `304 Not Modified`, `Cache-Control: public, max-age=300, stale-while-revalidate=600`, and immediate `invalidateCatalogCache()` on `PUT /api/admin/catalog`.
- [x] **Strict `25K` Explorer Monthly Token Cap & Plan Quotas ([`backend/src/config/plans.ts`](../backend/src/config/plans.ts) & [`backend/src/services/quotaService.ts`](../backend/src/services/quotaService.ts))**:
  - `PLAN_QUOTAS.explorer` (`plans.ts:10-20`) enforces `monthlyTokens: 25000`, `monthlyAiRequests: 60`, `projectLimit: 5`, and `monthlyCompiles: 40` (`creator`: `1.2M` tokens, `school`: `1.5M` tokens, `pro`: `6.0M` tokens).
  - `enforcePreFlightQuota()` (`backend/src/index.ts:227-249`) calls `checkAiQuota()` (30-second in-memory cache + UTC monthly rollover) and blocks over-quota requests with HTTP `429 QUOTA_EXCEEDED` before invoking `AIProvider`. `recordAiUsage()` atomically increments `usage.aiRequestsUsed` and `usage.aiTokensUsed`.
- [x] **Backend URL & CORS Allowlist ([`services/apiService.ts:24`](../services/apiService.ts#L24) & [`backend/src/index.ts:209-224`](../backend/src/index.ts#L209-L224))**:
  - `services/apiService.ts:24` reads `import.meta.env.VITE_BACKEND_URL`.
  - `backend/src/index.ts:209-224` configures `cors()` from `process.env.ALLOWED_ORIGINS`, allowing `Authorization` and `If-None-Match` and exposing `ETag` and `Cache-Control`.
- [x] **Cloud Run ADC Initialization ([`backend/src/config/firebaseAdmin.ts`](../backend/src/config/firebaseAdmin.ts))**:
  - `initFirebaseAdmin()` supports `FIREBASE_SERVICE_ACCOUNT_PATH` or local `serviceAccountKey.json` in dev and automatically uses Cloud Run Application Default Credentials (`K_SERVICE`, `GOOGLE_CLOUD_PROJECT`, `GOOGLE_APPLICATION_CREDENTIALS`) in production (`firebaseAdmin.ts:39-89`).
- [x] **Monorepo TypeScript Build Layout ([`backend/tsconfig.json`](../backend/tsconfig.json) & [`backend/package.json`](../backend/package.json))**:
  - `backend/tsconfig.json` sets `"rootDir": ".."`, `"outDir": "./dist"`, and `"resolveJsonModule": true` so root [`types.ts`](../types.ts) compiles cleanly alongside `backend/src/**` into `dist/backend/src/index.js` and auto-copies `backend/src/data/defaultCatalog.json` into `dist/backend/src/data/defaultCatalog.json` (matching `"main": "dist/backend/src/index.js"` and `"start": "node dist/backend/src/index.js"` in `backend/package.json:5,8`).
- [x] **Firestore Query Caps & Community Cache ([`backend/src/index.ts`](../backend/src/index.ts))**:
  - `GET /api/projects` (`line 970`) and `GET /api/community-projects` (`line 358`) enforce `.limit(50)`; `/api/community-projects` sets `Cache-Control: public, max-age=60, s-maxage=300` (`line 374`); `GET /api/api-logs` (`lines 771-844`) enforces cursor pagination (default `limit = 50`, max `200`) and strips stack traces (`errorDetails` returns only `{ message, name }`).

### 2B. Pre-Deployment Hardening Checklist

Apply these targeted fixes before promoting to production:

- [ ] **Fix `VITE_BACKEND_URL` Empty-String Fallback ([`services/apiService.ts:24`](../services/apiService.ts#L24)) & Externalize Compiler URL ([`services/hardwareCompilerService.ts:6-7`](../services/hardwareCompilerService.ts#L6-L7))**:
  - `services/apiService.ts:24` currently uses `import.meta.env.VITE_BACKEND_URL?.trim() || 'http://localhost:3001'`. In JavaScript, `"" || 'http://localhost:3001'` resolves to `'http://localhost:3001'`, breaking production builds if you intend to proxy `/api/**` via Firebase Hosting with `VITE_BACKEND_URL=""`! Either switch `||` to `??` / `!== undefined` (`const raw = import.meta.env.VITE_BACKEND_URL; export const BACKEND_URL = raw !== undefined ? raw.trim().replace(/\/+$/, '') : 'http://localhost:3001';`) **or** set `VITE_BACKEND_URL` to the full `https://...` origin (e.g., `https://<PROJECT_ID>.web.app` or the direct `https://unified-backend-...a.run.app` URL).
  - `services/hardwareCompilerService.ts:6-7` hardcodes `export const HARDWARE_COMPILER_BASE_URL = 'https://hardware-compiler-service-17998072712.asia-south1.run.app';`. Update it to read `import.meta.env.VITE_HARDWARE_COMPILER_URL?.trim() || 'https://hardware-compiler-service-17998072712.asia-south1.run.app'` so new projects and staging environments can inject their compiler URL at Vite build time.
- [ ] **Clean Up [`index.html`](../index.html) & [`package.json`](../package.json) Before Strict CSP**:
  - Remove the runtime Tailwind CDN `<script src="https://cdn.tailwindcss.com"></script>` (`index.html:8`) and compile Tailwind CSS at Vite build time so CSS is purged, deterministic, and compatible with a strict Content Security Policy (CSP).
  - Remove `<link rel="stylesheet" href="/index.css">` (`index.html:131`), which currently returns a `404` in production builds (or create `public/index.css` / import CSS from `index.tsx`).
  - Remove the `<script type="importmap">` block (`index.html:113-130`) pointing to `https://aistudiocdn.com/...` and server-only packages (`express`, `dotenv`, `cors`, `openai`, `firebase-admin`, `module`).
  - In root [`package.json`](../package.json), remove unused `@google/genai` (`line 12`, since all Gemini traffic goes through `backend/`) and align `@types/react` / `@types/react-dom` (`lines 18-19`) with `react@^19.1.1`.
- [ ] **Startup Probe Path (`GET /` vs. Optional `GET /health`) in [`backend/src/index.ts:320-322`](../backend/src/index.ts#L320-L322)**:
  - Currently `backend/src/index.ts` serves `GET /` (`'Unified Backend Service is running.'`), `GET /api/plans`, `GET /api/catalog`, and `GET /api/community-projects` — there is **no** `/health` route on `unified-backend`.
  - Keep Terraform's `startup_probe.http_get.path = "/"` (as configured in Step 5C) unless you add a dedicated `GET /health` route returning `{ status: 'ok', firestoreReady: Boolean(db), authReady: Boolean(auth), provider: process.env.LLM_PROVIDER || 'gemini' }`.
- [ ] **Add `maxOutputTokens` & `thinkingConfig` Guardrails and Verify `GEMINI_MODEL` ([`backend/src/providers/geminiProvider.ts:168,190-198`](../backend/src/providers/geminiProvider.ts#L168-L198) & [`backend/src/index.ts:101`](../backend/src/index.ts#L101))**:
  - `GeminiProvider.generate()` currently passes only `responseMimeType: 'application/json'` and `responseSchema`, with no `maxOutputTokens` or `thinkingConfig`. Add per-method `maxOutputTokens` caps (e.g., `512` for feasibility/hints/suggestions; `4096–8192` for scaffolding/unified code+wiring) and `thinkingConfig: { thinkingBudget: 0 }` (or `<=1024`) on fast JSON classification calls.
  - Explicitly set `GEMINI_MODEL` via Cloud Run environment variables (recommended: `gemini-2.5-flash`) instead of relying on the `'gemini-4-argon'` code fallback.
- [ ] **Restrict CORS on Hardware Compiler ([`hardware-compiler-service/app/main.py:46-52`](../hardware-compiler-service/app/main.py#L46-L52))**:
  - Currently uses `allow_origins=["*"]` with `allow_credentials=True` (invalid/insecure combination for production browsers).
  - Parse `ALLOWED_ORIGINS` from `os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000")` and set `allow_credentials=False` (compiler endpoints are stateless).
- [ ] **Harden Hardware Compiler Concurrency, Resources & Service Account ([`hardware-compiler-service/Dockerfile:72`](../hardware-compiler-service/Dockerfile#L72), [`terraform/main.tf`](../hardware-compiler-service/terraform/main.tf), [`terraform/variables.tf`](../hardware-compiler-service/terraform/variables.tf))**:
  - Currently `Dockerfile:72` launches `uvicorn ... --workers 2`, creating two separate `_COMPILATION_SEMAPHORE` instances (`app/compiler.py:33-41`) with `MAX_CONCURRENT_COMPILATIONS=4` (`terraform/main.tf:112`), allowing up to `2 * 4 = 8` simultaneous `arduino-cli` compiles inside a `1 vCPU / 1Gi` container (`variables.tf:51,57`) while `max_instance_request_concurrency = 80` (`main.tf:129`) queues excess requests in Python until `QUEUE_WAIT_TIMEOUT_SECONDS = 20` fails.
  - Update `Dockerfile:72` to `--workers 1`, bind `service_account = var.compiler_service_account_email` (`compiler-runner-sa@...`) in `terraform/main.tf`, and set `cpu = "2"`, `memory = "2Gi"`, `max_instance_request_concurrency = 4`, `MAX_CONCURRENT_COMPILATIONS = "2"`, `QUEUE_WAIT_TIMEOUT_SECONDS = "10"`, and `COMPILATION_TIMEOUT_SECONDS = "25"`.
- [ ] **Upgrade CI/CD Auth, Remote State & Build Caching ([`.github/workflows/deploy.yaml`](../.github/workflows/deploy.yaml) & [`hardware-compiler-service/cloudbuild.yaml`](../hardware-compiler-service/cloudbuild.yaml))**:
  - Replace `credentials_json: ${{ secrets.GCP_SA_KEY }}` (`deploy.yaml:33`) with **Workload Identity Federation (OIDC)** and delete exported JSON keys.
  - Make `GCS_TF_STATE_BUCKET` mandatory (remove the local runner state fallback at `deploy.yaml:163-167`), add Docker Buildx GHA layer caching (`--cache-from=type=gha`, `--cache-to=type=gha,mode=max`), keep `--provenance=false --sbom=false` and Artifact Registry `keep_count = 3`, and deprecate `hardware-compiler-service/cloudbuild.yaml` (which has drifted to `cpu=1`, `memory=1Gi`, `timeout=30s`, `concurrency=80`).

---

## 3. Architecture Rationale, Cost Governance & Scaling Blueprint

### 3.1 Hosting Choice: Firebase Hosting (`/api/**` Rewrite) vs. GCS + External HTTPS LB + Cloud CDN

| Criterion | **Firebase Hosting + `/api/**` Cloud Run Rewrite *(Recommended)* | GCS Bucket + External HTTPS LB + Cloud CDN |
| :--- | :--- | :--- |
| **Fixed Monthly Base Cost** | **$0.00 / mo** (free tier: 10 GB storage, 360 MB/day egress) | **~$18.00+ / mo minimum** before any traffic (Global Forwarding Rule + static IPv4 + LB processing) |
| **Web Serial HTTPS & Custom Domain** | Automatic Anycast CDN + Google-managed TLS certificates | Requires manual SSL certificate + URL map + Backend Bucket + Serverless NEG wiring |
| **CORS Preflight Latency** | **Eliminated** for `/api/*`: SPA calls same-origin `/api/...`, proxied by Firebase Hosting directly to `unified-backend` in `asia-south1` | Cross-origin calls to `*.run.app` trigger `OPTIONS` preflight requests on authenticated routes |
| **60s Proxy Limit Consideration** | Proxy timeout is 60s; `hardware-compiler-service` uses direct `VITE_HARDWARE_COMPILER_URL` | Configurable LB timeout; needed only in Tier 2 if adding Cloud Armor WAF |

**Result**: Firebase Hosting saves **~$18/month** immediately in fixed Load Balancer fees, gives free Anycast TLS for Web Serial API, and removes CORS preflight overhead on every backend API call. *(Keep `hardware-compiler-service` called directly via `VITE_HARDWARE_COMPILER_URL` with strict `ALLOWED_ORIGINS` so binary `.bin`/`.hex` payloads do not traverse an extra proxy hop.)*

### 3.2 Cloud Run v2 Scale-to-Zero + Optional Cloud Scheduler School-Hours Warmup

Both Cloud Run services use **request-based billing**:
- `min_instance_count = 0`
- `cpu_idle = true` (CPU is throttled and billed **only** while handling requests; **$0.00 idle spend**)
- `startup_cpu_boost = true` (allocates extra CPU during startup to cut cold starts to ~1–3s on Node.js and ~4–8s on Python + `arduino-cli`)

**Why `min=0` + Cloud Scheduler Beats `min=1` 24/7 for Schools & EdTech**:
- Running `hardware-compiler-service` (`2 vCPU / 2Gi`) at `min_instance_count = 1` 24/7 costs **~$25–$35/month** even overnight, weekends, and school holidays.
- Running `unified-backend` (`1 vCPU / 512Mi`) at `min_instance_count = 1` 24/7 costs **~$6–$9/month**.
- **School-Hours Warmup Pattern**: Keep `min_instance_count = 0` on both services, and create **Cloud Scheduler** jobs (first 3 jobs per billing account are **$0.00/mo**) that ping `GET /` on `unified-backend` and `GET /health` on `hardware-compiler-service` every **12 minutes** during active lab hours (e.g., `*/12 8-18 * * 1-6`, `Asia/Kolkata`). Because Cloud Run retains idle instances for ~15 minutes after traffic, 1 warm instance stays resident throughout the 10-hour school day while dropping to `$0` nights and Sundays—cutting baseline idle compute spend by **>60%** compared to `min=1` 24/7.

### 3.3 Single Unified GCP Project vs. Hybrid Cross-Project Setup

| Architecture Option | How It Works | Pros & Cons | Required IAM / Code Considerations |
| :--- | :--- | :--- | :--- |
| **Option A: Single Unified Project *(Recommended)*** (e.g., `ai-hardware-lab`) | Firebase Hosting, Firebase Auth, Firestore Native, `unified-backend`, `hardware-compiler-service`, Vertex AI, Artifact Registry, and Secret Manager all live in one GCP project. | • **Firebase Hosting `/api/**` rewrite works natively** (Firebase rewrites require Cloud Run in the *same* project).<br>• Zero cross-project IAM headaches.<br>• Single Cloud Billing budget & unified logs. | Standard single-project IAM for `backend-runner-sa` (`datastore.user`, `aiplatform.user`, `firebaseauth.admin`, `secretmanager.secretAccessor`) and `compiler-runner-sa` (`logging.logWriter` only). |
| **Option B: Hybrid Cross-Project Split** (e.g., Cloud Run + Vertex AI in `adk-bot-485514`, Firebase Auth + Firestore + Hosting in `ai-hardware-lab`) | `unified-backend` runs in `adk-bot-485514` (calling Vertex AI there) or keeps `hardware-compiler-service` in `adk-bot-485514` while authenticating users and storing data in `ai-hardware-lab`. | • Useful if Vertex AI quota or the live compiler (`17998072712`) already lives in `adk-bot-485514`.<br>• **Loses Firebase Hosting `/api/**` rewrite** if `unified-backend` is in another project (must set full `https://...` `VITE_BACKEND_URL` + `ALLOWED_ORIGINS`).<br>• Higher risk of `PERMISSION_DENIED` or project mismatch if misconfigured. | **1. Explicit Firebase Project Separation**: `backend/src/config/firebaseAdmin.ts:81-83` reads `GOOGLE_CLOUD_PROJECT` for `admin.initializeApp()`. If `GOOGLE_CLOUD_PROJECT=adk-bot-485514` (for Vertex AI), add a separate `FIREBASE_PROJECT_ID=ai-hardware-lab` env var in `firebaseAdmin.ts` (`projectId: process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT`).<br>**2. Cross-Project IAM on `ai-hardware-lab`**: Grant `serviceAccount:backend-runner-sa@adk-bot-485514.iam.gserviceaccount.com` `roles/datastore.user` and `roles/firebaseauth.admin` on `ai-hardware-lab`, while keeping `roles/aiplatform.user` on `adk-bot-485514`.<br>**3. Compiler (`hardware-compiler-service`)**: Needs **zero** cross-project IAM for DB/AI—just include `https://ai-hardware-lab.web.app` in `ALLOWED_ORIGINS` and set `VITE_HARDWARE_COMPILER_URL`. |

### 3.4 AI Token Cost Governance (Largest Unit-Cost Lever)

Infrastructure (Cloud Run + Firestore + Firebase Hosting) costs fractions of a cent per active user, whereas **LLM tokens account for >98% of unit COGS**:

1. **Model Selection (`GEMINI_MODEL`: `gemini-4-argon` vs. Gemini Flash Tier)**:
   - **Current Code Default (`backend/src/index.ts:101`, `geminiProvider.ts:168`)**: `gemini-4-argon` (`$4.00 / 1M` input tokens, `$20.00 / 1M` output tokens). A typical full project generation flow (~5,000 input + ~1,800–2,400 output tokens) costs **`~$0.056 – $0.068` per project**.
   - **Recommended Production Default (`GEMINI_MODEL=gemini-2.5-flash`)**: Setting `GEMINI_MODEL=gemini-2.5-flash` via Cloud Run environment variable reduces token cost by **~75%–81%** (`~$0.011 – $0.017` per project) without code changes.
2. **Hard `25K` Monthly Explorer Token Cap (`backend/src/config/plans.ts:16` & `quotaService.ts`)**:
   - Every free `explorer` user is capped at `25,000` tokens/month (`60` AI requests, `40` compiles, `5` saved projects) enforced pre-flight before calling Vertex AI. This bounds worst-case free-tier COGS to **~$0.15–$0.25/active user/mo** on `gemini-4-argon` and **~$0.03–$0.05/active user/mo** on Gemini Flash.
3. **Output & Thinking Token Caps (`backend/src/providers/geminiProvider.ts:190-198`)**:
   - Adding `maxOutputTokens` (`512` for feasibility/hints/suggestions; `4096–8192` for scaffolding/code) and `thinkingConfig: { thinkingBudget: 0 }` on structured JSON classification calls prevents hidden reasoning tokens from multiplying output spend.
4. **Single-Doc Catalog Caching (`catalog/hardware_catalog` in `backend/src/services/catalogService.ts`)**:
   - Consolidating all boards and components into **1 Firestore document** with a **5-minute server memory cache** (`CATALOG_CACHE_TTL_MS=300000`) + browser **`ETag`/`304`** keeps Firestore reads **100% inside the 50,000 reads/day Always-Free tier ($0.00/mo)** even at tens of thousands of daily sessions.
5. **`api_logs` 30-Day Firestore TTL**:
   - Every AI call writes one telemetry record to `api_logs` (`backend/src/index.ts:160-163`). A 30-day Firestore TTL policy keeps storage well inside the 1 GiB free tier (see Step 4C for the `expiresAt` implementation note).

### 3.5 Cloud Run v2 Scaling & Concurrency Tuning Matrix

The matrix below fixes the `hardware-compiler-service` worker/semaphore contention (`--workers 2` × `MAX_CONCURRENT_COMPILATIONS=4` on `1 vCPU / 1Gi` with `concurrency=80`) and establishes the canonical production configuration used in Steps 5–6 and Section 5:

| Parameter | `unified-backend` (Node.js 20 — I/O-Bound) | `hardware-compiler-service` (Python 3.11 + `arduino-cli` — CPU/RAM-Bound) | Why This Setting |
| :--- | :--- | :--- | :--- |
| `cpu` | `"1"` | **`"2"`** *(up from `"1"`)* | `xtensa-esp32` GCC linking saturates 1 vCPU quickly |
| `memory` | `"512Mi"` | **`"2Gi"`** *(up from `"1Gi"`)* | Covers ESP32 linker peak + `/tmp/compiler_workspace` (`tmpfs` in RAM on Cloud Run) |
| `cpu_idle` | `true` | `true` | Request-based billing; `$0` CPU spend between requests |
| `startup_cpu_boost` | `true` | `true` | Cuts cold starts to ~1–3s (Node.js) and ~4–8s (`arduino-cli` container) |
| `min_instance_count` | `0` (Dev/Tier 1 + Scheduler) / **`1`** (Tier 2) | `0` (Dev/Tier 1 + Scheduler) / **`1`** (Tier 2) | `0` + Cloud Scheduler school-hours warmup avoids paying 24/7 idle compute |
| `max_instance_count` | `3` (Dev) / `10` (Tier 1) / `20` (Tier 2) | `5` (Dev) / `10` (Tier 1) / `25` (Tier 2) | Hard ceiling prevents runaway autoscaling bills |
| `max_instance_request_concurrency` | `80` | **`4`** *(down from `80`)* | Triggers Cloud Run horizontal scale-out instead of queuing compiles in Python |
| `timeout` | **`"120s"`** | `"60s"` | Covers large `getProjectScaffold*` / `getUnifiedProjectInfo` AI responses |
| `startup_probe` | `GET /` *(port `8080`)* | `GET /health` *(port `8080`)* | Matches verified endpoints in `backend/src/index.ts:320` and `app/main.py:55` |
| Uvicorn `--workers` | N/A | **`1`** *(down from `2`)* | Keeps `_COMPILATION_SEMAPHORE` exact per container and saves ~100 MiB RAM |
| `MAX_CONCURRENT_COMPILATIONS` | N/A | **`"2"`** *(down from `"4"`)* | Matches 2 vCPUs cleanly; remaining 2 slots at concurrency `4` queue briefly |
| `QUEUE_WAIT_TIMEOUT_SECONDS` | N/A | **`"10"`** *(down from `"20"`)* | Fails fast cleanly if all slots are saturated |
| `COMPILATION_TIMEOUT_SECONDS` | N/A | **`"25"`** *(up from `"20"`)* | Safe headroom for cold ESP32 sketches on 2 vCPU |
| `service_account` | `backend-runner-sa` | **`compiler-runner-sa`** | Zero DB/AI/Secret blast radius for untrusted C++ compile jobs |

### 3.6 Monthly Cost Estimates by Traffic Tier (`asia-south1`)

> **Always-Free Quotas Included:** Cloud Run (`180k` vCPU-s, `360k` GiB-s, `2M` requests/mo), Cloud Firestore (`50k` reads/day, `20k` writes/day, `1 GiB` storage), Artifact Registry (`0.5 GB` storage), Firebase Hosting (`10 GB` storage, `360 MB/day` egress), Cloud Scheduler (`3` jobs/billing account).  
> **AI token spend is broken out separately** because model selection (`gemini-2.5-flash` vs. `gemini-4-argon`) dominates total cost.

| GCP Service | Tier 0: Idle / Dev (<100 users/mo) | Tier 1: Growth (5k–10k active users/mo; ~50k AI req + ~25k compiles) | Tier 2: Scale (50k+ active users/mo; ~350k AI req + ~175k compiles) | Primary Cost Drivers & Optimization Controls |
| :--- | :--- | :--- | :--- | :--- |
| **Cloud Run: `unified-backend`** | **$0.00** (`min=0`, Always-Free) | **$0 – $9 / mo** (`$0–$3` with `min=0` + Scheduler; `~$6–$9` if `min=1` 24/7) | **$18 – $45 / mo** (`min=1` + concurrency `80`) | `1 vCPU / 512Mi`, `cpu_idle=true`; Cloud Scheduler warmup removes cold starts during school hours |
| **Cloud Run: `hardware-compiler-service`** | **$0.00** (`min=0`, Always-Free) | **$4 – $11 / mo** (`min=0` + `cpu_idle=true`) | **$57 – $115 / mo** (`min=1` + ~175k compiles @ 2 vCPU / 2Gi) | `min=0` saves ~$25–$35/mo idle vs `min=1`; `concurrency=4` scales cleanly on bursts |
| **Artifact Registry (`hardware-lab-images`)** | **$0.80 – $1.00 / mo** | **$0.80 – $1.00 / mo** | **$0.80 – $1.00 / mo** | Compiler image (~2.2–2.5 GB) + backend (~0.25 GB) × `keep_count=3` (~8–9 GB total @ `$0.10/GB-mo`) |
| **Cloud Firestore (Native)** | **$0.00** (Free tier) | **$0.00 – $3.00 / mo** | **$8 – $25 / mo** | Single-doc `catalog/hardware_catalog` + 5m cache + `ETag`; `api_logs` 30-day TTL + `.limit(50)` |
| **Firebase Hosting** | **$0.00** | **$0.00 – $2.00 / mo** | **$5 – $20 / mo** | Saves **~$18/mo** vs GCS + External HTTPS LB; immutable `/assets/**` caching |
| **Secret Manager & Cloud Scheduler** | **$0.00** | **$0.00 – $0.25 / mo** | **$0.15 – $0.50 / mo** | ADC removes Gemini key; ≤3 Scheduler jobs free; external keys cached on startup |
| **Infrastructure Subtotal** | **~$1 / mo** | **~$5 – $26 / mo** *(~$5–$16 with Scheduler warmup)* | **~$89 – $207 / mo** *(+$18–$30 if adding Tier 2 Cloud Armor LB)* | Predictable, linear infrastructure scaling |
| **Vertex AI — Gemini Flash Tier (`gemini-2.5-flash`) *(Recommended)*** | **<$0.50 / mo** | **$15 – $45 / mo** | **$105 – $315 / mo** | ~75%–81% cheaper than `gemini-4-argon`; paired with `25K` Explorer cap + `thinkingBudget` caps |
| **Vertex AI — `gemini-4-argon` *(Current Default, Not Recommended for Prod)*** | **<$1.50 / mo** | **$70 – $200 / mo** | **$490 – $1,400 / mo** | `$4/1M` in, `$20/1M` out (`~$0.056–$0.068/project`); switch `GEMINI_MODEL` env var to Flash before launch |

### 3.7 GCP Billing Budgets & Automated Cost Guardrails

1. **Monthly Billing Budgets & Multi-Threshold Alerts**:
   - In **GCP Console → Billing → Budgets & alerts** (or via `gcloud billing budgets create`), configure monthly budgets at **$25 (Tier 0 Dev)**, **$150 (Tier 1 Growth)**, and **$600 (Tier 2 Scale)** with alert rules on both **Actual** and **Forecasted** spend at **50%**, **80%**, **100%**, and **120%**.
   - Route budget notifications to a **Cloud Pub/Sub** topic connected to Slack/email alerts (and an optional Cloud Run/Cloud Function circuit breaker that scales down non-essential services or temporarily disables public AI generation if spend hits 100%).
2. **Pre-Flight Quota Circuit Breakers (Already in Code)**:
   - `enforcePreFlightQuota()` (`backend/src/index.ts:227-249`) + `PLAN_QUOTAS.explorer` (`25,000` tokens/mo, `60` requests/mo) prevents any single free user or script from draining Vertex AI budget before hourly billing syncs.
3. **Production Cost Hygiene Checklist**:
   - **Never set `min_instance_count = 1` on `hardware-compiler-service` in Tier 0/1** — use `min=0` + optional Cloud Scheduler warmup during class hours (`08:00–18:00 IST`).
   - **Keep `CATALOG_CACHE_TTL_MS=300000` (5 min)** and deploy Firestore TTL on `api_logs` so Firestore reads and storage stay flat as MAU grows.
   - **Add `express-rate-limit`** (e.g., 20 AI req/min per IP/UID) and **Firebase App Check** before opening public registration at Tier 1/2 scale.

---

## 4. Step-by-Step DIY Manual Provisioning & First-Time Setup

### Prerequisites & Local Tooling

| Tool | Minimum Version | Purpose |
| :--- | :--- | :--- |
| **Google Cloud CLI (`gcloud`)** | Latest | Project setup, APIs, IAM, WIF, Artifact Registry, GCS, Cloud Run |
| **Terraform** | `>= 1.5.0` (CI uses `1.7.5`) | Infrastructure-as-Code provisioning for Cloud Run services |
| **Docker** (with Buildx) | `>= 24.x` | Building `linux/amd64` container images with `--provenance=false --sbom=false` |
| **Node.js & npm** | Node `20.x` | Building frontend (`vite`), backend (`tsc`), and running admin CLI scripts |
| **Firebase CLI (`firebase-tools`)** | `>= 13.x` | Deploying `firestore.indexes.json` and Firebase Hosting SPA (`npm i -g firebase-tools`) |

Authenticate your local CLI sessions once:

**Windows PowerShell**
```powershell
gcloud auth login
gcloud auth application-default login
firebase login
```

**Bash / Google Cloud Shell**
```bash
gcloud auth login
gcloud auth application-default login
firebase login
```

---

### Step 1: GCP Project Selection, Topology Choice, Billing Check & Required APIs

If following **Option A (Unified Single Project, recommended)**, all resources live in one `$PROJECT_ID` (e.g., `ai-hardware-lab`). If keeping `hardware-compiler-service` in `adk-bot-485514` (Option B), repeat the Artifact Registry, `compiler-runner-sa`, and WIF binding commands against `adk-bot-485514`.

#### Set Environment Variables & Verify Billing

**Windows PowerShell**
```powershell
$PROJECT_ID   = "ai-hardware-lab"               # Replace with your GCP/Firebase Project ID
$REGION       = "asia-south1"                   # Mumbai (lowest latency for India)
$GITHUB_OWNER = "<YOUR_GITHUB_USERNAME_OR_ORG>"
$GITHUB_REPO  = "<YOUR_REPO_NAME>"             # e.g., ai-proto-school

gcloud config set project $PROJECT_ID
$PROJECT_NUMBER = (gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
Write-Host "Project: $PROJECT_ID ($PROJECT_NUMBER) | Region: $REGION"

# Verify active billing account is linked (must show billingEnabled: true)
gcloud billing projects describe $PROJECT_ID
```

**Bash / Google Cloud Shell**
```bash
export PROJECT_ID="ai-hardware-lab"           # Replace with your GCP/Firebase Project ID
export REGION="asia-south1"                   # Mumbai (lowest latency for India)
export GITHUB_OWNER="<YOUR_GITHUB_USERNAME_OR_ORG>"
export GITHUB_REPO="<YOUR_REPO_NAME>"         # e.g., ai-proto-school

gcloud config set project "$PROJECT_ID"
export PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format="value(projectNumber)")
echo "Project: $PROJECT_ID ($PROJECT_NUMBER) | Region: $REGION"

# Verify active billing account is linked (must show billingEnabled: true)
gcloud billing projects describe "$PROJECT_ID"
```

#### Enable All 12 Required GCP & Firebase APIs

**Windows PowerShell**
```powershell
gcloud services enable `
  run.googleapis.com `
  artifactregistry.googleapis.com `
  firestore.googleapis.com `
  aiplatform.googleapis.com `
  secretmanager.googleapis.com `
  iam.googleapis.com `
  iamcredentials.googleapis.com `
  cloudscheduler.googleapis.com `
  billingbudgets.googleapis.com `
  firebase.googleapis.com `
  firebasehosting.googleapis.com `
  cloudresourcemanager.googleapis.com `
  --project=$PROJECT_ID
```

**Bash / Google Cloud Shell**
```bash
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  firestore.googleapis.com \
  aiplatform.googleapis.com \
  secretmanager.googleapis.com \
  iam.googleapis.com \
  iamcredentials.googleapis.com \
  cloudscheduler.googleapis.com \
  billingbudgets.googleapis.com \
  firebase.googleapis.com \
  firebasehosting.googleapis.com \
  cloudresourcemanager.googleapis.com \
  --project="$PROJECT_ID"
```

---

### Step 2: Least-Privilege Service Accounts, Artifact Registry & GCS Terraform State Bucket

#### 2A. Create the Three Least-Privilege Service Accounts

| Service Account | Role in Architecture | Least-Privilege IAM Roles |
| :--- | :--- | :--- |
| `github-actions-deployer` | Impersonated by GitHub Actions via WIF OIDC | `roles/run.admin`, `roles/artifactregistry.admin`, `roles/iam.serviceAccountUser` (scoped to the two runner SAs), `roles/firebasehosting.admin`, `roles/serviceusage.serviceUsageConsumer`, `roles/storage.objectAdmin` (on TF state bucket) |
| `backend-runner-sa` | Runtime identity for `unified-backend` Cloud Run | `roles/datastore.user`, `roles/aiplatform.user`, `roles/firebaseauth.admin`, `roles/secretmanager.secretAccessor`, `roles/logging.logWriter` |
| `compiler-runner-sa` | Runtime identity for `hardware-compiler-service` Cloud Run | `roles/logging.logWriter` only (**zero** Firestore, Vertex AI, Auth, or Secret Manager access) |

**Windows PowerShell**
```powershell
# 1. Create Service Accounts
gcloud iam service-accounts create github-actions-deployer `
  --display-name="GitHub Actions OIDC Deployer" --project=$PROJECT_ID

gcloud iam service-accounts create backend-runner-sa `
  --display-name="Unified Backend Cloud Run Runtime SA" --project=$PROJECT_ID

gcloud iam service-accounts create compiler-runner-sa `
  --display-name="Hardware Compiler Cloud Run Runtime SA" --project=$PROJECT_ID

$DEPLOYER_SA = "github-actions-deployer@$PROJECT_ID.iam.gserviceaccount.com"
$BACKEND_SA  = "backend-runner-sa@$PROJECT_ID.iam.gserviceaccount.com"
$COMPILER_SA = "compiler-runner-sa@$PROJECT_ID.iam.gserviceaccount.com"

# 2. Grant Deployer Roles
foreach ($role in @(
  "roles/run.admin",
  "roles/artifactregistry.admin",
  "roles/firebasehosting.admin",
  "roles/serviceusage.serviceUsageConsumer"
)) {
  gcloud projects add-iam-policy-binding $PROJECT_ID `
    --member="serviceAccount:$DEPLOYER_SA" `
    --role="$role" --condition=None | Out-Null
}

# Scope ServiceAccountUser strictly to the two Cloud Run runtime SAs
gcloud iam service-accounts add-iam-policy-binding $BACKEND_SA `
  --member="serviceAccount:$DEPLOYER_SA" --role="roles/iam.serviceAccountUser" --project=$PROJECT_ID
gcloud iam service-accounts add-iam-policy-binding $COMPILER_SA `
  --member="serviceAccount:$DEPLOYER_SA" --role="roles/iam.serviceAccountUser" --project=$PROJECT_ID

# 3. Grant Unified Backend Runtime Roles
foreach ($role in @(
  "roles/datastore.user",
  "roles/aiplatform.user",
  "roles/firebaseauth.admin",
  "roles/secretmanager.secretAccessor",
  "roles/logging.logWriter"
)) {
  gcloud projects add-iam-policy-binding $PROJECT_ID `
    --member="serviceAccount:$BACKEND_SA" `
    --role="$role" --condition=None | Out-Null
}

# 4. Grant Hardware Compiler Minimal Runtime Role (Isolated: No DB, No AI, No Secrets)
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$COMPILER_SA" `
  --role="roles/logging.logWriter" --condition=None | Out-Null
```

**Bash / Google Cloud Shell**
```bash
# 1. Create Service Accounts
gcloud iam service-accounts create github-actions-deployer \
  --display-name="GitHub Actions OIDC Deployer" --project="$PROJECT_ID"

gcloud iam service-accounts create backend-runner-sa \
  --display-name="Unified Backend Cloud Run Runtime SA" --project="$PROJECT_ID"

gcloud iam service-accounts create compiler-runner-sa \
  --display-name="Hardware Compiler Cloud Run Runtime SA" --project="$PROJECT_ID"

export DEPLOYER_SA="github-actions-deployer@${PROJECT_ID}.iam.gserviceaccount.com"
export BACKEND_SA="backend-runner-sa@${PROJECT_ID}.iam.gserviceaccount.com"
export COMPILER_SA="compiler-runner-sa@${PROJECT_ID}.iam.gserviceaccount.com"

# 2. Grant Deployer Roles
for role in \
  roles/run.admin \
  roles/artifactregistry.admin \
  roles/firebasehosting.admin \
  roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:${DEPLOYER_SA}" \
    --role="$role" --condition=None >/dev/null
done

# Scope ServiceAccountUser strictly to the two Cloud Run runtime SAs
gcloud iam service-accounts add-iam-policy-binding "$BACKEND_SA" \
  --member="serviceAccount:${DEPLOYER_SA}" --role="roles/iam.serviceAccountUser" --project="$PROJECT_ID"
gcloud iam service-accounts add-iam-policy-binding "$COMPILER_SA" \
  --member="serviceAccount:${DEPLOYER_SA}" --role="roles/iam.serviceAccountUser" --project="$PROJECT_ID"

# 3. Grant Unified Backend Runtime Roles
for role in \
  roles/datastore.user \
  roles/aiplatform.user \
  roles/firebaseauth.admin \
  roles/secretmanager.secretAccessor \
  roles/logging.logWriter; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:${BACKEND_SA}" \
    --role="$role" --condition=None >/dev/null
done

# 4. Grant Hardware Compiler Minimal Runtime Role (Isolated: No DB, No AI, No Secrets)
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${COMPILER_SA}" \
  --role="roles/logging.logWriter" --condition=None >/dev/null
```

#### 2B. Create Artifact Registry Repository (`hardware-lab-images`) with 3-Rule Cleanup Policy

Matches [`hardware-compiler-service/terraform/main.tf:30-69`](../hardware-compiler-service/terraform/main.tf#L30-L69): deletes untagged manifests older than `1d`, deletes tagged images older than `7d`, and always retains the `3` most recent versions (`keepCount: 3`).

**Windows PowerShell**
```powershell
$GAR_REPO = "hardware-lab-images"

gcloud artifacts repositories create $GAR_REPO `
  --repository-format=docker `
  --location=$REGION `
  --description="Docker repository for AI Proto School microservices" `
  --project=$PROJECT_ID

@'
[
  {
    "name": "delete-untagged",
    "action": { "type": "Delete" },
    "condition": { "tagState": "UNTAGGED", "olderThan": "1d" }
  },
  {
    "name": "delete-old-versions",
    "action": { "type": "Delete" },
    "condition": { "tagState": "ANY", "olderThan": "7d" }
  },
  {
    "name": "keep-recent-versions",
    "action": { "type": "Keep" },
    "mostRecentVersions": { "keepCount": 3 }
  }
]
'@ | Set-Content -Path "$env:TEMP\gar-cleanup-policy.json" -Encoding utf8

gcloud artifacts repositories set-cleanup-policies $GAR_REPO `
  --location=$REGION `
  --project=$PROJECT_ID `
  --policy="$env:TEMP\gar-cleanup-policy.json" `
  --no-dry-run
```

**Bash / Google Cloud Shell**
```bash
export GAR_REPO="hardware-lab-images"

gcloud artifacts repositories create "$GAR_REPO" \
  --repository-format=docker \
  --location="$REGION" \
  --description="Docker repository for AI Proto School microservices" \
  --project="$PROJECT_ID"

cat << 'EOF' > /tmp/gar-cleanup-policy.json
[
  {
    "name": "delete-untagged",
    "action": { "type": "Delete" },
    "condition": { "tagState": "UNTAGGED", "olderThan": "1d" }
  },
  {
    "name": "delete-old-versions",
    "action": { "type": "Delete" },
    "condition": { "tagState": "ANY", "olderThan": "7d" }
  },
  {
    "name": "keep-recent-versions",
    "action": { "type": "Keep" },
    "mostRecentVersions": { "keepCount": 3 }
  }
]
EOF

gcloud artifacts repositories set-cleanup-policies "$GAR_REPO" \
  --location="$REGION" \
  --project="$PROJECT_ID" \
  --policy=/tmp/gar-cleanup-policy.json \
  --no-dry-run
```

#### 2C. Create Versioned GCS Bucket for Terraform State (`gs://<PROJECT_ID>-tf-state`)

**Windows PowerShell**
```powershell
$TF_STATE_BUCKET = "$PROJECT_ID-tf-state"

gcloud storage buckets create "gs://$TF_STATE_BUCKET" `
  --project=$PROJECT_ID `
  --location=$REGION `
  --uniform-bucket-level-access `
  --public-access-prevention

gcloud storage buckets update "gs://$TF_STATE_BUCKET" --versioning

gcloud storage buckets add-iam-policy-binding "gs://$TF_STATE_BUCKET" `
  --member="serviceAccount:$DEPLOYER_SA" `
  --role="roles/storage.objectAdmin"
```

**Bash / Google Cloud Shell**
```bash
export TF_STATE_BUCKET="${PROJECT_ID}-tf-state"

gcloud storage buckets create "gs://${TF_STATE_BUCKET}" \
  --project="$PROJECT_ID" \
  --location="$REGION" \
  --uniform-bucket-level-access \
  --public-access-prevention

gcloud storage buckets update "gs://${TF_STATE_BUCKET}" --versioning

gcloud storage buckets add-iam-policy-binding "gs://${TF_STATE_BUCKET}" \
  --member="serviceAccount:${DEPLOYER_SA}" \
  --role="roles/storage.objectAdmin"
```

---

### Step 3: Workload Identity Federation (OIDC) & GitHub Secrets/Variables

Do **not** create or store `GCP_SA_KEY` JSON files in GitHub Secrets. Configure **Workload Identity Federation (WIF)** so GitHub Actions exchanges short-lived OIDC tokens for `github-actions-deployer` impersonation.

#### 3A. Create WIF Pool, OIDC Provider & Repository Binding

**Windows PowerShell**
```powershell
# 1. Create Workload Identity Pool
gcloud iam workload-identity-pools create "github-pool" `
  --project=$PROJECT_ID `
  --location="global" `
  --display-name="GitHub Actions OIDC Pool"

# 2. Create OIDC Provider scoped strictly to your GitHub owner/org
gcloud iam workload-identity-pools providers create-oidc "github-provider" `
  --project=$PROJECT_ID `
  --location="global" `
  --workload-identity-pool="github-pool" `
  --display-name="GitHub Actions Provider" `
  --attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner" `
  --attribute-condition="assertion.repository_owner == '$GITHUB_OWNER'" `
  --issuer-uri="https://token.actions.githubusercontent.com"

# 3. Allow ONLY your specific repository to impersonate github-actions-deployer
gcloud iam service-accounts add-iam-policy-binding $DEPLOYER_SA `
  --project=$PROJECT_ID `
  --role="roles/iam.workloadIdentityUser" `
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github-pool/attribute.repository/$GITHUB_OWNER/$GITHUB_REPO"

# 4. Print the exact GCP_WIF_PROVIDER value to copy into GitHub Secrets
$WIF_PROVIDER = (gcloud iam workload-identity-pools providers describe "github-provider" `
  --project=$PROJECT_ID --location="global" --workload-identity-pool="github-pool" `
  --format="value(name)")
Write-Host "GCP_WIF_PROVIDER = $WIF_PROVIDER"
Write-Host "GCP_DEPLOYER_SA  = $DEPLOYER_SA"
```

**Bash / Google Cloud Shell**
```bash
# 1. Create Workload Identity Pool
gcloud iam workload-identity-pools create "github-pool" \
  --project="$PROJECT_ID" \
  --location="global" \
  --display-name="GitHub Actions OIDC Pool"

# 2. Create OIDC Provider scoped strictly to your GitHub owner/org
gcloud iam workload-identity-pools providers create-oidc "github-provider" \
  --project="$PROJECT_ID" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --display-name="GitHub Actions Provider" \
  --attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner" \
  --attribute-condition="assertion.repository_owner == '${GITHUB_OWNER}'" \
  --issuer-uri="https://token.actions.githubusercontent.com"

# 3. Allow ONLY your specific repository to impersonate github-actions-deployer
gcloud iam service-accounts add-iam-policy-binding "$DEPLOYER_SA" \
  --project="$PROJECT_ID" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/attribute.repository/${GITHUB_OWNER}/${GITHUB_REPO}"

# 4. Print the exact GCP_WIF_PROVIDER value to copy into GitHub Secrets
export WIF_PROVIDER=$(gcloud iam workload-identity-pools providers describe "github-provider" \
  --project="$PROJECT_ID" --location="global" --workload-identity-pool="github-pool" \
  --format="value(name)")
echo "GCP_WIF_PROVIDER = $WIF_PROVIDER"
echo "GCP_DEPLOYER_SA  = $DEPLOYER_SA"
```

#### 3B. GitHub Repository Secrets & Variables Checklist

In **GitHub → Repository → Settings → Secrets and variables → Actions**, configure:

**Repository Secrets (`Secrets` tab):**

| Secret Name | Example Value | Used By |
| :--- | :--- | :--- |
| `GCP_PROJECT_ID` | `ai-hardware-lab` | `deploy.yaml`, `deploy-backend.yaml` |
| `GCP_WIF_PROVIDER` | `projects/123456789/locations/global/workloadIdentityPools/github-pool/providers/github-provider` | All 3 workflows |
| `GCP_DEPLOYER_SA` | `github-actions-deployer@ai-hardware-lab.iam.gserviceaccount.com` | All 3 workflows |
| `GCS_TF_STATE_BUCKET` | `ai-hardware-lab-tf-state` | `deploy.yaml`, `deploy-backend.yaml` |
| `FIREBASE_PROJECT_ID` | `ai-hardware-lab` | `deploy-frontend.yaml` (and `deploy-backend.yaml` if cross-project) |

**Repository Variables (`Variables` tab):**

| Variable Name | Example Value | Used By |
| :--- | :--- | :--- |
| `VITE_FIREBASE_API_KEY` | `AIzaSy...` (Firebase Console → Project Settings → Web App) | `deploy-frontend.yaml` (read by `firebase.ts`) |
| `VITE_FIREBASE_AUTH_DOMAIN` | `ai-hardware-lab.firebaseapp.com` | `deploy-frontend.yaml` (read by `firebase.ts`) |
| `VITE_FIREBASE_PROJECT_ID` | `ai-hardware-lab` | `deploy-frontend.yaml` (read by `firebase.ts`) |
| `VITE_FIREBASE_STORAGE_BUCKET` | `ai-hardware-lab.firebasestorage.app` | `deploy-frontend.yaml` (read by `firebase.ts`) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `123456789012` | `deploy-frontend.yaml` (read by `firebase.ts`) |
| `VITE_FIREBASE_APP_ID` | `1:123456789012:web:abcdef...` | `deploy-frontend.yaml` (read by `firebase.ts`) |
| `ALLOWED_ORIGINS` | `https://ai-hardware-lab.web.app,https://ai-hardware-lab.firebaseapp.com` | `deploy.yaml` & `deploy-backend.yaml` |
| `VITE_BACKEND_URL` | `https://ai-hardware-lab.web.app` *(safe with current `\|\|` code)*, or `""` *(only after updating `services/apiService.ts:24` from `\|\|` to `??` / `!== undefined`)* | `deploy-frontend.yaml` (read by `services/apiService.ts:24`) |
| `VITE_HARDWARE_COMPILER_URL` *(recommended)* | `https://hardware-compiler-service-...a.run.app` | `deploy-frontend.yaml` (read by `services/hardwareCompilerService.ts` once externalized) |
| `GEMINI_MODEL` *(recommended)* | `gemini-2.5-flash` *(recommended for prod; code fallback is `gemini-4-argon`)* | `deploy-backend.yaml` |

> [!NOTE]
> `VITE_FIREBASE_*` values are public client-side identifiers compiled into the browser Vite bundle (`firebase.ts:10-17`), so storing them in GitHub **Variables** keeps build logs clean without security exposure.

---

### Step 4: Firestore Native Mode (`asia-south1`), Composite Indexes, 30-Day TTL & Initial `super_admin`

#### 4A. Create Firestore Database in Native Mode (`asia-south1`)

**Windows PowerShell**
```powershell
gcloud firestore databases list --project=$PROJECT_ID

# If none exists, create Native Mode in asia-south1 (region is permanent once created):
gcloud firestore databases create `
  --location=$REGION `
  --type=firestore-native `
  --project=$PROJECT_ID
```

**Bash / Google Cloud Shell**
```bash
gcloud firestore databases list --project="$PROJECT_ID"

# If none exists, create Native Mode in asia-south1 (region is permanent once created):
gcloud firestore databases create \
  --location="$REGION" \
  --type=firestore-native \
  --project="$PROJECT_ID"
```

#### 4B. Create `firestore.indexes.json` (All 3 Required Composite Indexes)

Verified directly against [`backend/src/index.ts`](../backend/src/index.ts):
1. `projects (userId ASC, boardType ASC)` — backs `GET /api/projects?boardType=...` (`backend/src/index.ts:962-970`).
2. `projects (isPublic ASC, createdAt DESC)` — backs `GET /api/community-projects` (`backend/src/index.ts:354-359`).
3. `api_logs (schoolId ASC, timestamp DESC)` — backs `GET /api/api-logs` for `school_admin` (`backend/src/index.ts:785-797`).

*(Note: Hardware boards and components are stored in a single consolidated document `catalog/hardware_catalog` via [`backend/src/services/catalogService.ts`](../backend/src/services/catalogService.ts) and require zero composite indexes.)*

Save `firestore.indexes.json` in the repository root:

```json
{
  "indexes": [
    {
      "collectionGroup": "projects",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "boardType", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "projects",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "isPublic", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "api_logs",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "schoolId", "order": "ASCENDING" },
        { "fieldPath": "timestamp", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Deploy all 3 composite indexes with `gcloud` (or `firebase deploy --only firestore:indexes` after Step 7):

**Windows PowerShell**
```powershell
# Index 1: projects (userId ASC, boardType ASC)
gcloud firestore indexes composite create --collection-group=projects --query-scope=COLLECTION `
  --field-config=field-path=userId,order=ascending `
  --field-config=field-path=boardType,order=ascending --project=$PROJECT_ID

# Index 2: projects (isPublic ASC, createdAt DESC)
gcloud firestore indexes composite create --collection-group=projects --query-scope=COLLECTION `
  --field-config=field-path=isPublic,order=ascending `
  --field-config=field-path=createdAt,order=descending --project=$PROJECT_ID

# Index 3: api_logs (schoolId ASC, timestamp DESC)
gcloud firestore indexes composite create --collection-group=api_logs --query-scope=COLLECTION `
  --field-config=field-path=schoolId,order=ascending `
  --field-config=field-path=timestamp,order=descending --project=$PROJECT_ID
```

**Bash / Google Cloud Shell**
```bash
# Index 1: projects (userId ASC, boardType ASC)
gcloud firestore indexes composite create --collection-group=projects --query-scope=COLLECTION \
  --field-config=field-path=userId,order=ascending \
  --field-config=field-path=boardType,order=ascending --project="$PROJECT_ID"

# Index 2: projects (isPublic ASC, createdAt DESC)
gcloud firestore indexes composite create --collection-group=projects --query-scope=COLLECTION \
  --field-config=field-path=isPublic,order=ascending \
  --field-config=field-path=createdAt,order=descending --project="$PROJECT_ID"

# Index 3: api_logs (schoolId ASC, timestamp DESC)
gcloud firestore indexes composite create --collection-group=api_logs --query-scope=COLLECTION \
  --field-config=field-path=schoolId,order=ascending \
  --field-config=field-path=timestamp,order=descending --project="$PROJECT_ID"
```

#### 4C. Enable 30-Day TTL on `api_logs`

**Windows PowerShell**
```powershell
gcloud firestore fields ttls update timestamp `
  --collection-group=api_logs `
  --enable-ttl `
  --project=$PROJECT_ID
```

**Bash / Google Cloud Shell**
```bash
gcloud firestore fields ttls update timestamp \
  --collection-group=api_logs \
  --enable-ttl \
  --project="$PROJECT_ID"
```

> [!WARNING]
> **Critical Firestore TTL Behavior Check (`backend/src/index.ts:160-163`):**
> Native Firestore TTL deletes a document **shortly after the timestamp stored in the target field has passed** (usually within 24 hours) — `gcloud firestore fields ttls update` does not accept a `+30 days` offset flag. Because `logApiCall()` in `backend/src/index.ts:162` currently writes `timestamp: admin.firestore.FieldValue.serverTimestamp()`, enabling TTL directly on `timestamp` purges logs within ~24 hours of creation.
>
> To retain `api_logs` for **30 days** while preserving `timestamp` for `GET /api/api-logs` sorting, add an `expiresAt` field (`admin.firestore.Timestamp.fromMillis(Date.now() + 30 * 24 * 60 * 60 * 1000)`) in `logApiCall()` and point the TTL policy at `expiresAt` (`gcloud firestore fields ttls update expiresAt --collection-group=api_logs --enable-ttl`).

#### 4D. Promote Your Initial `super_admin` Account

1. Enable Email/Password and/or Google Sign-In in **Firebase Console → Authentication → Sign-in method**.
2. Sign up / sign in once with your admin email so the user record exists in Firebase Auth.
3. Run [`backend/scripts/setUserRole.ts`](../backend/scripts/setUserRole.ts) using ADC:

**Windows PowerShell**
```powershell
$env:GOOGLE_CLOUD_PROJECT = $PROJECT_ID
npm --prefix backend ci
npm --prefix backend exec -- ts-node --project backend/tsconfig.json backend/scripts/setUserRole.ts --email admin@yourdomain.com --role super_admin
```

**Bash / Google Cloud Shell**
```bash
export GOOGLE_CLOUD_PROJECT="$PROJECT_ID"
npm --prefix backend ci
npm --prefix backend exec -- ts-node --project backend/tsconfig.json backend/scripts/setUserRole.ts --email admin@yourdomain.com --role super_admin
```

*(Compiled JS fallback if `ts-node` is unavailable locally: `npm --prefix backend run build && node backend/dist/backend/scripts/setUserRole.js --email admin@yourdomain.com --role super_admin`. Sign out and sign back in on the frontend after promotion so your browser fetches a fresh ID token with the `role: "super_admin"` custom claim.)*

---

### Step 5: Unified Backend (`backend/`) Containerization & Deployment

#### Why Repo-Root Build Context Is Mandatory

In [`backend/tsconfig.json`](../backend/tsconfig.json), `"rootDir": ".."` and `"outDir": "./dist"` because `backend/src/index.ts` imports `../../types` (root [`types.ts`](../types.ts)). Compiling with `npm --prefix backend run build` emits `backend/dist/types.js`, `backend/dist/backend/src/index.js`, and automatically copies [`backend/src/data/defaultCatalog.json`](../backend/src/data/defaultCatalog.json) to `backend/dist/backend/src/data/defaultCatalog.json` (via `"resolveJsonModule": true`), matching [`backend/package.json`](../backend/package.json) (`"main": "dist/backend/src/index.js"`, `"start": "node dist/backend/src/index.js"`). Always build `backend/Dockerfile` from the **repository root** (`-f backend/Dockerfile .`).

#### 5A. Copy-Paste Root `.dockerignore`

Create `.dockerignore` at the repository root:

```dockerignore
node_modules/
backend/node_modules/
dist/
backend/dist/
.git/
.github/
.env
.env.*
!.env.example
*.local
serviceAccountKey.json
*sa-key*.json
*service-account*.json
hardware-compiler-service/
database/
documentation/
*.tfstate*
.terraform/
```

#### 5B. Copy-Paste `backend/Dockerfile`

Create `backend/Dockerfile`:

```dockerfile
# ==============================================================================
# Unified Backend Service - Multi-Stage Production Dockerfile
# Build from repository root: docker build -f backend/Dockerfile -t unified-backend .
# ==============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# 1. Install backend dependencies (including devDependencies for tsc)
COPY backend/package.json backend/package-lock.json ./backend/
RUN npm --prefix backend ci

# 2. Copy shared root types.ts and backend TypeScript sources/config
#    backend/tsconfig.json uses rootDir=".." and outDir="./dist",
#    emitting dist/backend/src/index.js, dist/types.js, and dist/backend/src/data/defaultCatalog.json
COPY types.ts ./types.ts
COPY backend/tsconfig.json ./backend/tsconfig.json
COPY backend/src ./backend/src
COPY backend/scripts ./backend/scripts

RUN npm --prefix backend run build

# ==============================================================================
# Production Runtime Stage
# ==============================================================================
FROM node:20-alpine AS runner

WORKDIR /app/backend

ENV NODE_ENV=production
ENV PORT=8080

# Install production-only dependencies
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled JS + auto-copied defaultCatalog.json
COPY --from=builder /app/backend/dist ./dist

# Run as non-root user provided by node:alpine
USER node

EXPOSE 8080

# Executes backend/package.json "start": "node dist/backend/src/index.js"
CMD ["npm", "start"]
```

#### 5C. Copy-Paste `backend/terraform/variables.tf`, `main.tf` & `outputs.tf`

Create `backend/terraform/variables.tf`:

```hcl
variable "project_id" {
  description = "Google Cloud Project ID"
  type        = string
}

variable "region" {
  description = "GCP deployment region"
  type        = string
  default     = "asia-south1"
}

variable "service_name" {
  description = "Cloud Run service name"
  type        = string
  default     = "unified-backend"
}

variable "repository_name" {
  description = "Artifact Registry Docker repository name"
  type        = string
  default     = "hardware-lab-images"
}

variable "container_image" {
  description = "Fully qualified Docker image URI"
  type        = string
}

variable "service_account_email" {
  description = "Least-privilege runtime service account (backend-runner-sa)"
  type        = string
}

variable "allowed_origins" {
  description = "Comma-separated CORS allowed origins"
  type        = string
}

variable "gemini_model" {
  description = "Vertex AI Gemini model ID"
  type        = string
  default     = "gemini-2.5-flash"
}

variable "catalog_cache_ttl_ms" {
  description = "In-memory hardware catalog cache TTL in milliseconds"
  type        = string
  default     = "300000"
}

variable "min_instances" {
  type    = number
  default = 0
}

variable "max_instances" {
  type    = number
  default = 10
}

variable "cpu" {
  type    = string
  default = "1"
}

variable "memory" {
  type    = string
  default = "512Mi"
}

variable "build_version" {
  type    = string
  default = "1"
}

variable "commit_sha" {
  type    = string
  default = "manual"
}

variable "revision_name" {
  type    = string
  default = ""
}
```

Create `backend/terraform/main.tf` *(note: `startup_probe` probes `path = "/"` because `backend/src/index.ts:320` serves `GET /`, and `timeout = "120s"` matches the Section 3.5 Tuning Matrix)*:

```hcl
terraform {
  required_version = ">= 1.5.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
  # Remote GCS backend configured via -backend-config in CI/CD and manual runs
  # backend "gcs" {}
}

provider "google" {
  project = var.project_id
  region  = var.region
}

resource "google_cloud_run_v2_service" "unified_backend" {
  name     = var.service_name
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    revision        = var.revision_name != "" ? var.revision_name : null
    service_account = var.service_account_email

    labels = {
      "build-version" = lower("v${var.build_version}")
      "commit-sha"    = lower(substr(var.commit_sha, 0, min(7, length(var.commit_sha))))
    }

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    containers {
      image = var.container_image

      resources {
        limits = {
          cpu    = var.cpu
          memory = var.memory
        }
        cpu_idle          = true
        startup_cpu_boost = true
      }

      ports {
        container_port = 8080
      }

      # backend/src/index.ts:320 serves GET / -> 200 OK ("Unified Backend Service is running.")
      # Probe "/" unless a dedicated GET /health route is added to backend/src/index.ts
      startup_probe {
        http_get {
          path = "/"
          port = 8080
        }
        initial_delay_seconds = 2
        period_seconds        = 5
        failure_threshold     = 6
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "LLM_PROVIDER"
        value = "gemini"
      }
      env {
        name  = "GEMINI_AUTH_MODE"
        value = "vertex"
      }
      env {
        name  = "GOOGLE_CLOUD_PROJECT"
        value = var.project_id
      }
      env {
        name  = "GOOGLE_CLOUD_LOCATION"
        value = "global"
      }
      env {
        name  = "GEMINI_MODEL"
        value = var.gemini_model
      }
      env {
        name  = "CATALOG_CACHE_TTL_MS"
        value = var.catalog_cache_ttl_ms
      }
      env {
        name  = "ALLOWED_ORIGINS"
        value = var.allowed_origins
      }
    }

    timeout                          = "120s"
    max_instance_request_concurrency = 80
  }

  traffic {
    type    = "TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST"
    percent = 100
  }
}

# Public Cloud Run invoker required for Firebase Hosting /api/** rewrite & browser clients;
# Application security is enforced by Firebase ID token verification (requireAuth) inside Express.
resource "google_cloud_run_v2_service_iam_member" "public_access" {
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.unified_backend.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
```

Create `backend/terraform/outputs.tf`:

```hcl
output "service_url" {
  description = "Public URL of the deployed Cloud Run unified-backend service"
  value       = google_cloud_run_v2_service.unified_backend.uri
}

output "service_name" {
  value = google_cloud_run_v2_service.unified_backend.name
}

output "latest_revision" {
  value = google_cloud_run_v2_service.unified_backend.latest_ready_revision
}
```

#### 5D. Build, Push & Deploy `unified-backend` (Terraform OR Quick `gcloud`)

**Option 1: Build + Terraform Deploy (Matches CI/CD)**

**Windows PowerShell**
```powershell
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet
$BACKEND_IMAGE   = "$REGION-docker.pkg.dev/$PROJECT_ID/hardware-lab-images/unified-backend:v1"
$ALLOWED_ORIGINS = "https://$PROJECT_ID.web.app,https://$PROJECT_ID.firebaseapp.com"

docker buildx build --platform linux/amd64 --provenance=false --sbom=false --push `
  -f backend/Dockerfile -t $BACKEND_IMAGE .

Push-Location backend/terraform
@'
terraform {
  backend "gcs" {}
}
'@ | Set-Content -Path backend.tf -Encoding utf8

terraform init -backend-config="bucket=$TF_STATE_BUCKET" -backend-config="prefix=unified-backend" -reconfigure
terraform apply -auto-approve `
  -var="project_id=$PROJECT_ID" `
  -var="region=$REGION" `
  -var="container_image=$BACKEND_IMAGE" `
  -var="service_account_email=$BACKEND_SA" `
  -var="allowed_origins=$ALLOWED_ORIGINS"
Pop-Location
```

**Bash / Google Cloud Shell**
```bash
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
export BACKEND_IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/hardware-lab-images/unified-backend:v1"
export ALLOWED_ORIGINS="https://${PROJECT_ID}.web.app,https://${PROJECT_ID}.firebaseapp.com"

docker buildx build --platform linux/amd64 --provenance=false --sbom=false --push \
  -f backend/Dockerfile -t "$BACKEND_IMAGE" .

pushd backend/terraform
printf 'terraform {\n  backend "gcs" {}\n}\n' > backend.tf
terraform init -backend-config="bucket=${TF_STATE_BUCKET}" -backend-config="prefix=unified-backend" -reconfigure
terraform apply -auto-approve \
  -var="project_id=${PROJECT_ID}" \
  -var="region=${REGION}" \
  -var="container_image=${BACKEND_IMAGE}" \
  -var="service_account_email=${BACKEND_SA}" \
  -var="allowed_origins=${ALLOWED_ORIGINS}"
popd
```

**Option 2: Quick Direct `gcloud run deploy` (No Terraform)**

**Windows PowerShell**
```powershell
gcloud run deploy unified-backend `
  --image=$BACKEND_IMAGE `
  --region=$REGION `
  --project=$PROJECT_ID `
  --platform=managed `
  --service-account=$BACKEND_SA `
  --port=8080 `
  --cpu=1 --memory=512Mi `
  --min-instances=0 --max-instances=10 --concurrency=80 --timeout=120 `
  --allow-unauthenticated `
  --set-env-vars="NODE_ENV=production,LLM_PROVIDER=gemini,GEMINI_AUTH_MODE=vertex,GOOGLE_CLOUD_PROJECT=$PROJECT_ID,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-2.5-flash,CATALOG_CACHE_TTL_MS=300000" `
  --set-env-vars="^|^ALLOWED_ORIGINS=$ALLOWED_ORIGINS"
```

**Bash / Google Cloud Shell**
```bash
gcloud run deploy unified-backend \
  --image="$BACKEND_IMAGE" \
  --region="$REGION" \
  --project="$PROJECT_ID" \
  --platform=managed \
  --service-account="$BACKEND_SA" \
  --port=8080 \
  --cpu=1 --memory=512Mi \
  --min-instances=0 --max-instances=10 --concurrency=80 --timeout=120 \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,LLM_PROVIDER=gemini,GEMINI_AUTH_MODE=vertex,GOOGLE_CLOUD_PROJECT=${PROJECT_ID},GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-2.5-flash,CATALOG_CACHE_TTL_MS=300000" \
  --set-env-vars="^|^ALLOWED_ORIGINS=${ALLOWED_ORIGINS}"
```

*(Note the `^|^` delimiter so commas inside `ALLOWED_ORIGINS` are preserved instead of splitting into separate env vars.)*

---

### Step 6: Hardware Compiler (`hardware-compiler-service/`) Hardening & Deployment

Before deploying [`hardware-compiler-service/`](../hardware-compiler-service/) for production traffic, apply these hardening updates matching the Section 3.5 Tuning Matrix:

1. **[`hardware-compiler-service/Dockerfile:72`](../hardware-compiler-service/Dockerfile#L72):** Change `--workers 2` to **`--workers 1`**. Two uvicorn workers create two separate `_COMPILATION_SEMAPHORE` instances (`app/compiler.py:33-41`) and double peak memory usage during concurrent ESP32/ESP8266 builds.
2. **[`hardware-compiler-service/app/main.py:46-52`](../hardware-compiler-service/app/main.py#L46-L52):** Parse `ALLOWED_ORIGINS` from `os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000")` and set `allow_credentials=False`.
3. **[`hardware-compiler-service/terraform/variables.tf`](../hardware-compiler-service/terraform/variables.tf) & [`main.tf`](../hardware-compiler-service/terraform/main.tf):**
   - Set **`cpu = "2"`**, **`memory = "2Gi"`**, and **`max_instance_request_concurrency = 4`**.
   - Set **`MAX_CONCURRENT_COMPILATIONS = "2"`**, **`QUEUE_WAIT_TIMEOUT_SECONDS = "10"`**, and **`COMPILATION_TIMEOUT_SECONDS = "25"`** (plus pass `ALLOWED_ORIGINS` as an env var).
   - Add `variable "service_account_email"` and bind **`service_account = var.service_account_email`** (`compiler-runner-sa@...`) on `google_cloud_run_v2_service.compiler_service`.
   - Add a `startup_probe` on `/health` (`hardware-compiler-service/app/main.py:55`).

#### Build, Push & Deploy `hardware-compiler-service`

**Windows PowerShell**
```powershell
$COMPILER_IMAGE  = "$REGION-docker.pkg.dev/$PROJECT_ID/hardware-lab-images/hardware-compiler-service:v1"
$ALLOWED_ORIGINS = "https://$PROJECT_ID.web.app,https://$PROJECT_ID.firebaseapp.com"

docker buildx build --platform linux/amd64 --provenance=false --sbom=false --push `
  -t $COMPILER_IMAGE ./hardware-compiler-service

# Option A: Terraform deploy (after applying the hardening updates above)
Push-Location hardware-compiler-service/terraform
@'
terraform {
  backend "gcs" {}
}
'@ | Set-Content -Path backend.tf -Encoding utf8

terraform init -backend-config="bucket=$TF_STATE_BUCKET" -backend-config="prefix=hardware-compiler-service" -reconfigure
terraform apply -auto-approve `
  -var="project_id=$PROJECT_ID" `
  -var="region=$REGION" `
  -var="repository_name=hardware-lab-images" `
  -var="create_repository=false" `
  -var="container_image=$COMPILER_IMAGE" `
  -var="cpu=2" `
  -var="memory=2Gi"
Pop-Location

# Option B: Direct gcloud run deploy (enforces all hardened flags immediately)
gcloud run deploy hardware-compiler-service `
  --image=$COMPILER_IMAGE `
  --region=$REGION --project=$PROJECT_ID `
  --service-account=$COMPILER_SA `
  --port=8080 --cpu=2 --memory=2Gi `
  --min-instances=0 --max-instances=10 --concurrency=4 --timeout=60 `
  --allow-unauthenticated `
  --set-env-vars="COMPILATION_TIMEOUT_SECONDS=25,MAX_CONCURRENT_COMPILATIONS=2,QUEUE_WAIT_TIMEOUT_SECONDS=10" `
  --set-env-vars="^|^ALLOWED_ORIGINS=$ALLOWED_ORIGINS"
```

**Bash / Google Cloud Shell**
```bash
export COMPILER_IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/hardware-lab-images/hardware-compiler-service:v1"
export ALLOWED_ORIGINS="https://${PROJECT_ID}.web.app,https://${PROJECT_ID}.firebaseapp.com"

docker buildx build --platform linux/amd64 --provenance=false --sbom=false --push \
  -t "$COMPILER_IMAGE" ./hardware-compiler-service

# Option A: Terraform deploy (after applying the hardening updates above)
pushd hardware-compiler-service/terraform
printf 'terraform {\n  backend "gcs" {}\n}\n' > backend.tf
terraform init -backend-config="bucket=${TF_STATE_BUCKET}" -backend-config="prefix=hardware-compiler-service" -reconfigure
terraform apply -auto-approve \
  -var="project_id=${PROJECT_ID}" \
  -var="region=${REGION}" \
  -var="repository_name=hardware-lab-images" \
  -var="create_repository=false" \
  -var="container_image=${COMPILER_IMAGE}" \
  -var="cpu=2" \
  -var="memory=2Gi"
popd

# Option B: Direct gcloud run deploy (enforces all hardened flags immediately)
gcloud run deploy hardware-compiler-service \
  --image="$COMPILER_IMAGE" \
  --region="$REGION" --project="$PROJECT_ID" \
  --service-account="$COMPILER_SA" \
  --port=8080 --cpu=2 --memory=2Gi \
  --min-instances=0 --max-instances=10 --concurrency=4 --timeout=60 \
  --allow-unauthenticated \
  --set-env-vars="COMPILATION_TIMEOUT_SECONDS=25,MAX_CONCURRENT_COMPILATIONS=2,QUEUE_WAIT_TIMEOUT_SECONDS=10" \
  --set-env-vars="^|^ALLOWED_ORIGINS=${ALLOWED_ORIGINS}"
```

> [!NOTE]
> If deploying `hardware-compiler-service` to your own `$PROJECT_ID` (instead of reusing `adk-bot-485514`), externalize [`services/hardwareCompilerService.ts:6-7`](../services/hardwareCompilerService.ts#L6-L7) to read `import.meta.env.VITE_HARDWARE_COMPILER_URL?.trim()` and pass the deployed `https://hardware-compiler-service-...a.run.app` URL during the Vite build.

---

### Step 7: Frontend SPA (`firebase.json`, Vite Build & Firebase Hosting)

#### 7A. Critical `services/apiService.ts:24` `VITE_BACKEND_URL` Check

Currently [`services/apiService.ts:24`](../services/apiService.ts#L24) reads:
```ts
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL?.trim() || 'http://localhost:3001';
```
Because `||` treats an empty string `""` as falsy, setting `VITE_BACKEND_URL=""` with the current code **silently falls back to `http://localhost:3001`**, which breaks production!

Choose one of two options before building the frontend:
- **Option 1 (Pass Full `https://...` Origin — Works Out of the Box):** Set `VITE_BACKEND_URL="https://<PROJECT_ID>.web.app"` (uses Firebase Hosting's `/api/**` rewrite) or `VITE_BACKEND_URL="https://unified-backend-...a.run.app"` (direct Cloud Run URL). Never leave `VITE_BACKEND_URL` unset or empty with `||`.
- **Option 2 (Switch `||` to `??` / `!== undefined` in `services/apiService.ts:24`):** Update line 24 so an explicitly empty `VITE_BACKEND_URL=""` emits same-origin `/api/...` paths:
  ```ts
  const rawBackendUrl = import.meta.env.VITE_BACKEND_URL;
  export const BACKEND_URL =
    rawBackendUrl !== undefined ? rawBackendUrl.trim().replace(/\/+$/, '') : 'http://localhost:3001';
  ```

#### 7B. Copy-Paste `firebase.json` (Repo Root)

```json
{
  "firestore": {
    "indexes": "firestore.indexes.json"
  },
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "/api/**",
        "run": {
          "serviceId": "unified-backend",
          "region": "asia-south1"
        }
      },
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "/assets/**",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      },
      {
        "source": "/index.html",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache"
          }
        ]
      }
    ]
  }
}
```

> [!IMPORTANT]
> Firebase Hosting `"run"` rewrites only work when `unified-backend` is deployed in the **same GCP project** as Firebase Hosting (`$PROJECT_ID`). If you split `unified-backend` into a different GCP project, remove the `/api/**` rewrite from `firebase.json` and set `VITE_BACKEND_URL` to the full `https://unified-backend-...a.run.app` URL.

#### 7C. Build & Deploy SPA to Firebase Hosting

**Windows PowerShell**
```powershell
# Use full "https://$PROJECT_ID.web.app" unless you switched services/apiService.ts:24 from `||` to `!== undefined`
$env:VITE_BACKEND_URL                 = "https://$PROJECT_ID.web.app"
$env:VITE_HARDWARE_COMPILER_URL       = (gcloud run services describe hardware-compiler-service --region=$REGION --project=$PROJECT_ID --format="value(status.url)")
$env:VITE_FIREBASE_API_KEY            = "<YOUR_FIREBASE_API_KEY>"
$env:VITE_FIREBASE_AUTH_DOMAIN        = "$PROJECT_ID.firebaseapp.com"
$env:VITE_FIREBASE_PROJECT_ID         = $PROJECT_ID
$env:VITE_FIREBASE_STORAGE_BUCKET     = "$PROJECT_ID.firebasestorage.app"
$env:VITE_FIREBASE_MESSAGING_SENDER_ID = "<YOUR_MESSAGING_SENDER_ID>"
$env:VITE_FIREBASE_APP_ID             = "<YOUR_FIREBASE_APP_ID>"

npm ci
npm run build
firebase deploy --only hosting,firestore:indexes --project $PROJECT_ID
```

**Bash / Google Cloud Shell**
```bash
# Use full "https://${PROJECT_ID}.web.app" unless you switched services/apiService.ts:24 from `||` to `!== undefined`
export VITE_BACKEND_URL="https://${PROJECT_ID}.web.app"
export VITE_HARDWARE_COMPILER_URL=$(gcloud run services describe hardware-compiler-service --region="$REGION" --project="$PROJECT_ID" --format="value(status.url)")
export VITE_FIREBASE_API_KEY="<YOUR_FIREBASE_API_KEY>"
export VITE_FIREBASE_AUTH_DOMAIN="${PROJECT_ID}.firebaseapp.com"
export VITE_FIREBASE_PROJECT_ID="$PROJECT_ID"
export VITE_FIREBASE_STORAGE_BUCKET="${PROJECT_ID}.firebasestorage.app"
export VITE_FIREBASE_MESSAGING_SENDER_ID="<YOUR_MESSAGING_SENDER_ID>"
export VITE_FIREBASE_APP_ID="<YOUR_FIREBASE_APP_ID>"

npm ci
npm run build
firebase deploy --only hosting,firestore:indexes --project "$PROJECT_ID"
```

#### 7D. Mandatory: Add Authorized Domains in Firebase Console

Google OAuth (`GoogleAuthProvider` in [`firebase.ts:46`](../firebase.ts#L46)) will fail with `auth/unauthorized-domain` unless every production hostname is allowlisted:

1. Open **Firebase Console → Authentication → Settings → Authorized domains**.
2. Click **Add domain** and ensure all production origins are listed:
   - `<PROJECT_ID>.web.app`
   - `<PROJECT_ID>.firebaseapp.com`
   - Any custom domain (e.g., `app.aiprotoschool.com`)

---

## 5. Copy-Paste GitHub Actions CI/CD Pipelines

All three workflows authenticate via **Workload Identity Federation (OIDC)** (`id-token: write`) with **zero `GCP_SA_KEY` secrets**, enforce **mandatory GCS Terraform remote state**, and enable **Docker Buildx GHA layer caching** with `--provenance=false --sbom=false`.

### Pipeline A: `.github/workflows/deploy.yaml` (`hardware-compiler-service`)

Replaces the legacy `GCP_SA_KEY` auth and local state fallback in [`.github/workflows/deploy.yaml`](../.github/workflows/deploy.yaml). *(Ensure you also apply the Step 6 `service_account`, `MAX_CONCURRENT_COMPILATIONS=2`, `QUEUE_WAIT_TIMEOUT_SECONDS=10`, `COMPILATION_TIMEOUT_SECONDS=25`, `max_instance_request_concurrency=4`, and `/health` probe updates inside `hardware-compiler-service/terraform/main.tf`.)*

```yaml
name: CI/CD - Hardware Compiler Service

on:
  push:
    branches:
      - main
    paths:
      - 'hardware-compiler-service/**'
      - '.github/workflows/deploy.yaml'
  workflow_dispatch:

permissions:
  contents: read
  id-token: write

env:
  PROJECT_ID: ${{ secrets.GCP_PROJECT_ID }}
  REGION: asia-south1
  GAR_REPOSITORY: hardware-lab-images
  IMAGE_NAME: hardware-compiler-service
  TF_WORKING_DIR: ./hardware-compiler-service/terraform

jobs:
  build-and-deploy:
    name: Build, Push & Deploy Compiler to Cloud Run
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Source Code
        uses: actions/checkout@v4

      - name: Authenticate to GCP via WIF (OIDC)
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: ${{ secrets.GCP_WIF_PROVIDER }}
          service_account: ${{ secrets.GCP_DEPLOYER_SA }}

      - name: Setup Google Cloud SDK
        uses: google-github-actions/setup-gcloud@v2
        with:
          project_id: ${{ env.PROJECT_ID }}

      - name: Authorize Docker to Artifact Registry
        run: gcloud auth configure-docker ${{ env.REGION }}-docker.pkg.dev --quiet

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build, Tag & Push Compiler Image (GHA Cache, No Provenance/SBOM)
        uses: docker/build-push-action@v6
        with:
          context: ./hardware-compiler-service
          platforms: linux/amd64
          push: true
          provenance: false
          sbom: false
          cache-from: type=gha,scope=hardware-compiler
          cache-to: type=gha,mode=max,scope=hardware-compiler
          tags: |
            ${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}:v${{ github.run_number }}
            ${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
            ${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}:latest

      - name: Export Image Metadata
        run: |
          IMAGE_URI="${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}"
          COMMIT_SHORT=$(echo "${{ github.sha }}" | cut -c1-7)
          echo "DEPLOY_IMAGE=${IMAGE_URI}:v${{ github.run_number }}" >> $GITHUB_ENV
          echo "BUILD_VERSION=${{ github.run_number }}" >> $GITHUB_ENV
          echo "REVISION_NAME=${{ env.IMAGE_NAME }}-v${{ github.run_number }}-${{ github.run_attempt }}-${COMMIT_SHORT}" >> $GITHUB_ENV

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.7.5

      - name: Terraform Init (Mandatory GCS Remote State)
        working-directory: ${{ env.TF_WORKING_DIR }}
        run: |
          if [ -z "${{ secrets.GCS_TF_STATE_BUCKET }}" ]; then
            echo "::error::GCS_TF_STATE_BUCKET secret is required for stateless CI/CD Terraform state."
            exit 1
          fi
          printf 'terraform {\n  backend "gcs" {}\n}\n' > backend.tf
          terraform init \
            -backend-config="bucket=${{ secrets.GCS_TF_STATE_BUCKET }}" \
            -backend-config="prefix=hardware-compiler-service" \
            -reconfigure

      - name: Reconcile Existing Cloud Run State (If Pre-Existing)
        working-directory: ${{ env.TF_WORKING_DIR }}
        run: |
          if gcloud run services describe ${{ env.IMAGE_NAME }} --region ${{ env.REGION }} --project ${{ env.PROJECT_ID }} >/dev/null 2>&1; then
            CURRENT_STATE=$(terraform state list 2>/dev/null || true)
            if ! echo "$CURRENT_STATE" | grep -q "google_cloud_run_v2_service.compiler_service"; then
              terraform import \
                -var="project_id=${{ env.PROJECT_ID }}" \
                -var="region=${{ env.REGION }}" \
                -var="repository_name=${{ env.GAR_REPOSITORY }}" \
                -var="create_repository=false" \
                -var="container_image=${{ env.DEPLOY_IMAGE }}" \
                -var="build_version=${{ env.BUILD_VERSION }}" \
                -var="commit_sha=${{ github.sha }}" \
                -var="revision_name=${{ env.REVISION_NAME }}" \
                -var="cpu=2" \
                -var="memory=2Gi" \
                google_cloud_run_v2_service.compiler_service "projects/${{ env.PROJECT_ID }}/locations/${{ env.REGION }}/services/${{ env.IMAGE_NAME }}" || true
            fi
          fi

      - name: Terraform Apply
        working-directory: ${{ env.TF_WORKING_DIR }}
        run: |
          terraform apply -auto-approve \
            -var="project_id=${{ env.PROJECT_ID }}" \
            -var="region=${{ env.REGION }}" \
            -var="repository_name=${{ env.GAR_REPOSITORY }}" \
            -var="create_repository=false" \
            -var="container_image=${{ env.DEPLOY_IMAGE }}" \
            -var="build_version=${{ env.BUILD_VERSION }}" \
            -var="commit_sha=${{ github.sha }}" \
            -var="revision_name=${{ env.REVISION_NAME }}" \
            -var="cpu=2" \
            -var="memory=2Gi"

      - name: Smoke Probe /health
        working-directory: ${{ env.TF_WORKING_DIR }}
        run: |
          SERVICE_URL=$(terraform output -raw service_url)
          echo "Compiler Service URL: $SERVICE_URL"
          curl -fsS --retry 3 --retry-delay 5 "$SERVICE_URL/health"
```

### Pipeline B: `.github/workflows/deploy-backend.yaml` (`unified-backend`)

```yaml
name: CI/CD - Unified Backend Service

on:
  push:
    branches:
      - main
    paths:
      - 'backend/**'
      - 'types.ts'
      - '.dockerignore'
      - '.github/workflows/deploy-backend.yaml'
  workflow_dispatch:

permissions:
  contents: read
  id-token: write

env:
  PROJECT_ID: ${{ secrets.GCP_PROJECT_ID }}
  REGION: asia-south1
  GAR_REPOSITORY: hardware-lab-images
  IMAGE_NAME: unified-backend
  TF_WORKING_DIR: ./backend/terraform

jobs:
  test-and-deploy:
    name: Test, Build & Deploy Unified Backend
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Source Code
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: backend/package-lock.json

      - name: Run Backend Build & Unit Tests
        run: |
          npm --prefix backend ci
          npm --prefix backend test

      - name: Authenticate to GCP via WIF (OIDC)
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: ${{ secrets.GCP_WIF_PROVIDER }}
          service_account: ${{ secrets.GCP_DEPLOYER_SA }}

      - name: Setup Google Cloud SDK
        uses: google-github-actions/setup-gcloud@v2
        with:
          project_id: ${{ env.PROJECT_ID }}

      - name: Authorize Docker to Artifact Registry
        run: gcloud auth configure-docker ${{ env.REGION }}-docker.pkg.dev --quiet

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build & Push Backend Image from Repo Root
        uses: docker/build-push-action@v6
        with:
          context: .
          file: ./backend/Dockerfile
          platforms: linux/amd64
          push: true
          provenance: false
          sbom: false
          cache-from: type=gha,scope=unified-backend
          cache-to: type=gha,mode=max,scope=unified-backend
          tags: |
            ${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}:v${{ github.run_number }}
            ${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
            ${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}:latest

      - name: Export Image Metadata
        run: |
          IMAGE_URI="${{ env.REGION }}-docker.pkg.dev/${{ env.PROJECT_ID }}/${{ env.GAR_REPOSITORY }}/${{ env.IMAGE_NAME }}"
          COMMIT_SHORT=$(echo "${{ github.sha }}" | cut -c1-7)
          echo "DEPLOY_IMAGE=${IMAGE_URI}:v${{ github.run_number }}" >> $GITHUB_ENV
          echo "BUILD_VERSION=${{ github.run_number }}" >> $GITHUB_ENV
          echo "REVISION_NAME=${{ env.IMAGE_NAME }}-v${{ github.run_number }}-${{ github.run_attempt }}-${COMMIT_SHORT}" >> $GITHUB_ENV
          echo "BACKEND_RUNNER_SA=backend-runner-sa@${{ env.PROJECT_ID }}.iam.gserviceaccount.com" >> $GITHUB_ENV

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.7.5

      - name: Terraform Init (Mandatory GCS Remote State)
        working-directory: ${{ env.TF_WORKING_DIR }}
        run: |
          if [ -z "${{ secrets.GCS_TF_STATE_BUCKET }}" ]; then
            echo "::error::GCS_TF_STATE_BUCKET secret is required."
            exit 1
          fi
          printf 'terraform {\n  backend "gcs" {}\n}\n' > backend.tf
          terraform init \
            -backend-config="bucket=${{ secrets.GCS_TF_STATE_BUCKET }}" \
            -backend-config="prefix=unified-backend" \
            -reconfigure

      - name: Terraform Apply
        working-directory: ${{ env.TF_WORKING_DIR }}
        run: |
          terraform apply -auto-approve \
            -var="project_id=${{ env.PROJECT_ID }}" \
            -var="region=${{ env.REGION }}" \
            -var="repository_name=${{ env.GAR_REPOSITORY }}" \
            -var="container_image=${{ env.DEPLOY_IMAGE }}" \
            -var="service_account_email=${{ env.BACKEND_RUNNER_SA }}" \
            -var="allowed_origins=${{ vars.ALLOWED_ORIGINS }}" \
            -var="gemini_model=${{ vars.GEMINI_MODEL || 'gemini-2.5-flash' }}" \
            -var="build_version=${{ env.BUILD_VERSION }}" \
            -var="commit_sha=${{ github.sha }}" \
            -var="revision_name=${{ env.REVISION_NAME }}"

      - name: Smoke Probe Unified Backend
        working-directory: ${{ env.TF_WORKING_DIR }}
        run: |
          SERVICE_URL=$(terraform output -raw service_url)
          echo "Unified Backend URL: $SERVICE_URL"
          curl -fsS --retry 3 --retry-delay 5 "$SERVICE_URL/"
          curl -fsS "$SERVICE_URL/api/plans" >/dev/null
          curl -fsS "$SERVICE_URL/api/catalog" >/dev/null
```

### Pipeline C: `.github/workflows/deploy-frontend.yaml` (Frontend SPA → Firebase Hosting)

> [!WARNING]
> Before leaving `vars.VITE_BACKEND_URL` empty (`""`) in GitHub Variables, confirm you updated [`services/apiService.ts:24`](../services/apiService.ts#L24) from `||` to `!== undefined` (or `??`). Otherwise set `VITE_BACKEND_URL` in GitHub Variables to `https://<PROJECT_ID>.web.app` (or the full `https://...` backend URL).

```yaml
name: CI/CD - Frontend SPA (Firebase Hosting)

on:
  push:
    branches:
      - main
    paths:
      - 'index.html'
      - 'index.tsx'
      - 'App.tsx'
      - 'Home.tsx'
      - 'LabApp.tsx'
      - 'LabCanvas.tsx'
      - 'LabCodePanel.tsx'
      - 'ArduinoApp.tsx'
      - 'RaspberryPiApp.tsx'
      - 'ThemeContext.tsx'
      - 'constants.ts'
      - 'firebase.ts'
      - 'types.ts'
      - 'vite.config.ts'
      - 'package.json'
      - 'package-lock.json'
      - 'firebase.json'
      - 'firestore.indexes.json'
      - 'components/**'
      - 'contexts/**'
      - 'data/**'
      - 'services/**'
      - 'utils/**'
      - 'assets/**'
      - '.github/workflows/deploy-frontend.yaml'
  workflow_dispatch:

permissions:
  contents: read
  id-token: write

jobs:
  build-and-deploy:
    name: Build Vite SPA & Deploy to Firebase Hosting
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Source Code
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install Dependencies & Build SPA
        env:
          VITE_BACKEND_URL: ${{ vars.VITE_BACKEND_URL }}
          VITE_HARDWARE_COMPILER_URL: ${{ vars.VITE_HARDWARE_COMPILER_URL }}
          VITE_FIREBASE_API_KEY: ${{ vars.VITE_FIREBASE_API_KEY }}
          VITE_FIREBASE_AUTH_DOMAIN: ${{ vars.VITE_FIREBASE_AUTH_DOMAIN }}
          VITE_FIREBASE_PROJECT_ID: ${{ vars.VITE_FIREBASE_PROJECT_ID }}
          VITE_FIREBASE_STORAGE_BUCKET: ${{ vars.VITE_FIREBASE_STORAGE_BUCKET }}
          VITE_FIREBASE_MESSAGING_SENDER_ID: ${{ vars.VITE_FIREBASE_MESSAGING_SENDER_ID }}
          VITE_FIREBASE_APP_ID: ${{ vars.VITE_FIREBASE_APP_ID }}
        run: |
          npm ci
          npm run build

      - name: Authenticate to GCP via WIF (OIDC)
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: ${{ secrets.GCP_WIF_PROVIDER }}
          service_account: ${{ secrets.GCP_DEPLOYER_SA }}

      - name: Deploy Hosting & Firestore Indexes via ADC
        run: |
          npx firebase-tools@latest deploy \
            --only hosting,firestore:indexes \
            --project "${{ secrets.FIREBASE_PROJECT_ID }}" \
            --non-interactive
```

> [!TIP]
> `google-github-actions/auth@v2` exports `GOOGLE_APPLICATION_CREDENTIALS` automatically, and `firebase-tools` uses ADC directly when `github-actions-deployer` holds `roles/firebasehosting.admin` — no `FIREBASE_TOKEN` or JSON key is required.

---

## 6. Post-Deploy Verification, Security Hardening & Zero-Downtime Rollback Runbook

### 6.1 Post-Deploy Verification Smoke Tests

Run all 5 end-to-end checks after deployment:

**Windows PowerShell**
```powershell
$HOSTING_URL  = "https://$PROJECT_ID.web.app"
$BACKEND_URL  = (gcloud run services describe unified-backend --region=$REGION --project=$PROJECT_ID --format="value(status.url)")
$COMPILER_URL = (gcloud run services describe hardware-compiler-service --region=$REGION --project=$PROJECT_ID --format="value(status.url)")

# 1. Hardware Compiler health + board list
Invoke-RestMethod "$COMPILER_URL/health"
Invoke-RestMethod "$COMPILER_URL/api/v1/boards" | Select-Object -First 2

# 2. Unified Backend public routes + ETag 304 cache check
Invoke-RestMethod "$BACKEND_URL/"
Invoke-RestMethod "$BACKEND_URL/api/plans" | ConvertTo-Json -Depth 3
$catResp = Invoke-WebRequest "$BACKEND_URL/api/catalog"
$etag = $catResp.Headers["ETag"]
curl.exe -i -H "If-None-Match: $etag" "$BACKEND_URL/api/catalog"   # Expect HTTP/2 304

# 3. Composite index verification (projects isPublic+createdAt)
Invoke-RestMethod "$BACKEND_URL/api/community-projects"

# 4. Same-origin Firebase Hosting /api/** proxy check
Invoke-RestMethod "$HOSTING_URL/api/plans"

# 5. Auth boundary check (expect HTTP 401 AUTH_MISSING_TOKEN)
curl.exe -s -o NUL -w "%{http_code}\n" -X POST "$HOSTING_URL/api/auth/bootstrap"
```

**Bash / Google Cloud Shell**
```bash
export HOSTING_URL="https://${PROJECT_ID}.web.app"
export BACKEND_URL=$(gcloud run services describe unified-backend --region="$REGION" --project="$PROJECT_ID" --format="value(status.url)")
export COMPILER_URL=$(gcloud run services describe hardware-compiler-service --region="$REGION" --project="$PROJECT_ID" --format="value(status.url)")

# 1. Hardware Compiler health + sample Arduino compile
curl -fsS "$COMPILER_URL/health" && echo ""
curl -fsS -X POST "$COMPILER_URL/api/v1/compile/arduino" \
  -H "Content-Type: application/json" \
  -d '{"code":"void setup(){pinMode(13,OUTPUT);} void loop(){}"}' | head -c 300 && echo ""

# 2. Unified Backend public routes + ETag 304 cache check
curl -fsS "$BACKEND_URL/" && echo ""
ETAG=$(curl -fsSI "$BACKEND_URL/api/catalog" | awk -F': ' 'tolower($1)=="etag"{gsub(/\r/,"",$2); print $2}')
curl -i -H "If-None-Match: $ETAG" "$BACKEND_URL/api/catalog"  # Expect HTTP/2 304

# 3. Composite index verification (projects isPublic+createdAt)
curl -fsS "$BACKEND_URL/api/community-projects" | head -c 200 && echo ""

# 4. Same-origin Firebase Hosting /api/** proxy check
curl -fsS "$HOSTING_URL/api/plans" | head -c 200 && echo ""

# 5. Auth boundary check (expect 401 AUTH_MISSING_TOKEN)
curl -s -o /dev/null -w "Unauthenticated bootstrap HTTP: %{http_code}\n" -X POST "$HOSTING_URL/api/auth/bootstrap"
```

### 6.2 Production Security Hardening Checklist

- [ ] **Purge Local Service Account Keys:** Delete any local `serviceAccountKey.json` or `hardware-compiler-service/sa-key.json` created during testing, and verify neither exists in git history (`git log --all --full-history -- "**/sa-key.json" "**/serviceAccountKey.json"`).
- [ ] **Zero Static Secrets in GitHub:** Confirm `GCP_SA_KEY` is deleted from GitHub Secrets; only `GCP_WIF_PROVIDER` and `GCP_DEPLOYER_SA` are used.
- [ ] **Strict WIF Condition:** Confirm `github-provider` enforces `assertion.repository_owner == '<YOUR_GITHUB_OWNER>'` and the SA binding restricts `attribute.repository` to `<OWNER>/<REPO>`.
- [ ] **Strict CORS on Both Services:** Confirm `ALLOWED_ORIGINS` on `unified-backend` and `hardware-compiler-service` contains only production origins (never `*` with `allow_credentials=True`, and no `localhost` in production).
- [ ] **Least-Privilege Cloud Run SAs:** Confirm `unified-backend` runs as `backend-runner-sa` and `hardware-compiler-service` runs as `compiler-runner-sa` (not the default Compute Engine SA).
- [ ] **Non-Root Containers:** Confirm both `backend/Dockerfile` (`USER node`) and `hardware-compiler-service/Dockerfile` (`USER appuser`) execute unprivileged.
- [ ] **Authorized Domains & Email Verification:** Confirm `<PROJECT_ID>.web.app`, `<PROJECT_ID>.firebaseapp.com`, and custom domains are registered under **Firebase Console → Authentication → Settings → Authorized domains**, and `requireAuth()` enforces `emailVerified` (`backend/src/middleware/auth.ts:87`).
- [ ] **Budget Alert Configured:** Confirm GCP Billing Budget alerts are active on `$PROJECT_ID` (50%, 80%, 100%, 120% thresholds).

### 6.3 Zero-Downtime Rollback Runbook

#### 1. Instant Cloud Run Traffic Rollback (`unified-backend` or `hardware-compiler-service`)

Cloud Run retains previous container revisions. Routing 100% traffic back takes ~2 seconds with zero dropped connections:

**Windows PowerShell**
```powershell
$SERVICE = "unified-backend"   # or "hardware-compiler-service"

# 1. List recent revisions
gcloud run revisions list --service=$SERVICE --region=$REGION --project=$PROJECT_ID

# 2. Shift 100% of traffic back to the last known-good revision
$GOOD_REV = "<GOOD_REVISION_NAME>"
gcloud run services update-traffic $SERVICE `
  --region=$REGION --project=$PROJECT_ID `
  --to-revisions="$GOOD_REV=100"
```

**Bash / Google Cloud Shell**
```bash
export SERVICE="unified-backend"   # or "hardware-compiler-service"

# 1. List recent revisions
gcloud run revisions list --service="$SERVICE" --region="$REGION" --project="$PROJECT_ID"

# 2. Shift 100% of traffic back to the last known-good revision
export GOOD_REV="<GOOD_REVISION_NAME>"
gcloud run services update-traffic "$SERVICE" \
  --region="$REGION" --project="$PROJECT_ID" \
  --to-revisions="${GOOD_REV}=100"
```

*(After an emergency CLI traffic rollback, revert the bad commit on `main` so GitHub Actions + Terraform reconcile state cleanly back to `TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST`.)*

#### 2. Instant Firebase Hosting Frontend Rollback

1. **Via Firebase Console (Fastest — 1 click):** Open **Firebase Console → Hosting → Release history**, click `⋮` on the previous healthy release, and choose **Roll back**.
2. **Via CLI:** Revert the bad commit on `main` and push to trigger `.github/workflows/deploy-frontend.yaml`, or check out the known-good commit locally (`git checkout <good-sha> && npm ci && npm run build && firebase deploy --only hosting --project "$PROJECT_ID"`).

#### 3. Terraform State Recovery (GCS Versioning)

If a Terraform state file in `gs://<PROJECT_ID>-tf-state` is ever corrupted, list object generations and restore the previous version:

**Windows PowerShell**
```powershell
gcloud storage ls -a "gs://$TF_STATE_BUCKET/unified-backend/"
gcloud storage cp "gs://$TF_STATE_BUCKET/unified-backend/default.tfstate#<PREVIOUS_GENERATION>" `
  "gs://$TF_STATE_BUCKET/unified-backend/default.tfstate"
```

**Bash / Google Cloud Shell**
```bash
gcloud storage ls -a "gs://${TF_STATE_BUCKET}/unified-backend/"
gcloud storage cp "gs://${TF_STATE_BUCKET}/unified-backend/default.tfstate#<PREVIOUS_GENERATION>" \
  "gs://${TF_STATE_BUCKET}/unified-backend/default.tfstate"
```
