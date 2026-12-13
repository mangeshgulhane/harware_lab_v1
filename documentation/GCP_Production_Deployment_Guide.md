# AI Powered Interactive Hardware Lab™ — GCP Production Deployment Guide

This guide provides the end-to-end, production-grade blueprint for deploying the **AI Powered Interactive Hardware Lab™** stack onto **Google Cloud Platform (GCP)** (`asia-south1` primary region). It covers the React/Vite Frontend SPA, the Node.js/Express Unified AI & Database Backend (`backend/`), the Python/FastAPI Hardware Compiler Microservice (`hardware-compiler-service/`), Cloud Firestore, Vertex AI, Secret Manager, Artifact Registry, and automated GitHub Actions + Terraform CI/CD.

> For the single-service quickstart covering only `hardware-compiler-service`, see [`Cloud_Run_Deployment_Guide.md`](./Cloud_Run_Deployment_Guide.md).

---

## 1. Production Architecture Overview

The platform follows a fully serverless, scale-efficient GCP architecture designed around two core constraints of the application:
1. **Browser Web Serial API Requirement**: Flashing physical Arduino, ESP8266, and ESP32 boards from the browser requires a **secure HTTPS context** with global low-latency edge delivery.
2. **Workload Separation**: The I/O-bound AI/Firestore gateway (`backend`) and the CPU/RAM-intensive C++ cross-compiler (`hardware-compiler-service`) have opposite scaling profiles and blast-radius requirements, so they run as separate Cloud Run v2 services under distinct least-privilege Service Accounts.

### End-to-End Request & Data Flow

```mermaid
flowchart LR
    User["Browser SPA (React + Monaco + Web Serial API)"] -->|"HTTPS (Anycast CDN)"| Hosting["Firebase Hosting (Vite dist/ SPA)"]
    User -->|"HTTPS /api/* (Firebase ID Token)"| Backend["Cloud Run v2: unified-backend (Node.js 20 + Express)"]
    User -->|"HTTPS /api/v1/* (CORS Allowlist)"| Compiler["Cloud Run v2: hardware-compiler-service (FastAPI + arduino-cli)"]

    Backend -->|"ADC (roles/aiplatform.user)"| Vertex["Vertex AI (Gemini Models)"]
    Backend -->|"ADC (roles/datastore.user)"| Firestore["Cloud Firestore Native (projects, api_logs)"]
    Backend -->|"Optional API Keys (roles/secretmanager.secretAccessor)"| Secrets["Secret Manager"]

    GAR["Artifact Registry (asia-south1-docker.pkg.dev)"] -->|"Container Images (keep_count=3)"| Backend
    GAR -->|"Container Images (keep_count=3)"| Compiler
```

### Production CI/CD & Infrastructure Pipeline

```mermaid
flowchart TD
    Push["Git Push / Tag (GitHub)"] -->|"OIDC Token (Zero JSON Keys)"| WIF["GCP Workload Identity Federation"]
    WIF -->|"Impersonates Deployer SA"| Jobs{"Path-Filtered CI/CD Jobs"}

    Jobs -->|"Frontend changes"| BuildSPA["Vite Build (npm run build)"]
    BuildSPA --> DeployFH["Firebase Hosting Deploy (firebase deploy)"]

    Jobs -->|"backend/** or types.ts"| BuildBE["Docker Buildx (Repo Root Context + GHA Cache)"]
    BuildBE -->|"Push SHA Tag"| GAR["Artifact Registry (hardware-lab-images)"]
    GAR --> TFBE["Terraform Apply (GCS Remote State: backend/)"]
    TFBE --> CloudRunBE["Cloud Run v2: unified-backend"]

    Jobs -->|"hardware-compiler-service/**"| BuildHC["Docker Buildx (--provenance=false --sbom=false)"]
    BuildHC -->|"Push vBuild & SHA Tags"| GAR
    GAR --> TFHC["Terraform Apply (GCS Remote State: hardware-compiler-service/)"]
    TFHC --> CloudRunHC["Cloud Run v2: hardware-compiler-service"]
```

### Component Summary

| Layer | Repository Path | GCP Target Service | Runtime Identity |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | Root (`package.json`, `index.html`, `App.tsx`, `services/`) | **Firebase Hosting** *(recommended)* or GCS + External HTTPS LB + Cloud CDN | Managed by Firebase Hosting |
| **Unified AI & DB Backend** | `backend/` (`src/index.ts`, `src/providers/geminiProvider.ts`) | **Cloud Run v2** (`unified-backend`, `asia-south1`) | `backend-runner-sa` (`datastore.user`, `aiplatform.user`, `secretmanager.secretAccessor`) |
| **Hardware Compiler** | `hardware-compiler-service/` (`app/main.py`, `app/compiler.py`, `Dockerfile`) | **Cloud Run v2** (`hardware-compiler-service`, `asia-south1`) | `compiler-runner-sa` (**zero** Firestore, Vertex AI, or Secret Manager access) |
| **Database** | `projects` & `api_logs` collections | **Cloud Firestore (Native Mode)** (`asia-south1`) | Accessed via Cloud Run ADC from `unified-backend` |
| **AI Engine** | `GeminiProvider` (`GEMINI_AUTH_MODE=vertex`) | **Vertex AI** | Accessed via Cloud Run ADC from `unified-backend` |
| **Container Registry** | Built from `backend/` and `hardware-compiler-service/` | **Artifact Registry** (`hardware-lab-images`) | Pulled by Cloud Run service agent |

> **Note on Legacy Empty Files**: `database/package.json`, `database/src/index.ts`, and `services/geminiService.ts` in the repository are 0-byte legacy files. All active AI and Firestore routes live in [`backend/src/index.ts`](../backend/src/index.ts).

---

## 2. Pre-Deployment Codebase Readiness Checklist

Before provisioning production GCP resources, resolve the following verified codebase gaps:

### A. Frontend SPA (`package.json`, `index.html`, `services/`)

- [ ] **Externalize Backend URL (`services/apiService.ts:5`)**
  - Currently hardcoded to `const BACKEND_URL = 'http://localhost:3001';`.
  - Update to use Vite build-time environment injection (or relative `/api` if proxying through Firebase Hosting rewrites):
    ```ts
    const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
    ```
- [ ] **Externalize Compiler URL (`services/hardwareCompilerService.ts:6-7`)**
  - Currently hardcodes `HARDWARE_COMPILER_BASE_URL = 'https://hardware-compiler-service-17998072712.asia-south1.run.app'`.
  - Update to support staging/production custom domains:
    ```ts
    export const HARDWARE_COMPILER_BASE_URL =
      import.meta.env.VITE_HARDWARE_COMPILER_URL ||
      'https://hardware-compiler-service-17998072712.asia-south1.run.app';
    ```
- [ ] **Production Asset & HTML Cleanup (`index.html`, `package.json`)**
  - Remove the runtime Tailwind JIT script (`https://cdn.tailwindcss.com` at `index.html:8`) and bundle Tailwind CSS at build time via Vite/PostCSS so styles are purged, deterministic, and compatible with strict Content Security Policy (CSP).
  - Remove or create the missing `<link rel="stylesheet" href="/index.css">` (`index.html:68`), which currently triggers a 404 in production.
  - Remove the `<script type="importmap">` block (`index.html:50-67`) referencing `https://aistudiocdn.com/...` and server-only modules (`express`, `dotenv`, `cors`, `openai`, `firebase-admin`, `module`) so Vite bundles dependencies cleanly.
  - Clean up `package.json`: remove unused `@google/genai` from the frontend (all Gemini calls are proxied through `backend/`) and align `@types/react` / `@types/react-dom` with `react@^19.1.1`.
- [ ] **Admin Catalog Persistence (`data/store.ts`)**
  - `getAdminData()` and `saveAdminData()` (`data/store.ts:8,23-45`) currently store custom boards and components only in browser `localStorage` (`hardware_lab_admin_data`). If admin customizations must persist across users/devices in production, migrate them to Firestore endpoints on `backend/`.

### B. Unified AI & Database Backend (`backend/`)

- [ ] **Fix Monorepo Docker Build Context (`backend/tsconfig.json` & `backend/src/*.ts`)**
  - `backend/src/index.ts:11`, `backend/src/providers/geminiProvider.ts:16`, `backend/src/providers/openAICompatibleProvider.ts:16`, and `backend/src/providers/types.ts:13` import shared TypeScript types from root `types.ts` (`../../types` / `../../../types`), while `backend/tsconfig.json` sets `"rootDir": "./src"`.
  - Running `docker build ./backend` will fail compilation. Always build the `backend` Docker image using the **repository root** as the Docker build context (see Section 3B) and update `backend/tsconfig.json` (or copy `types.ts` into the build stage) accordingly.
- [ ] **Replace `serviceAccountKey.json` with Cloud Run ADC (`backend/src/index.ts:18-27`)**
  - Currently `backend/src/index.ts` calls `require('../../serviceAccountKey.json')`. On Cloud Run, baking key JSON files into container images is a security violation.
  - Update Firebase Admin initialization to fall back to **Application Default Credentials (ADC)**:
    ```ts
    try {
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
        admin.initializeApp(); // Uses Cloud Run attached Service Account ADC
      } else {
        const serviceAccount = require('../../serviceAccountKey.json');
        admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
      }
      db = admin.firestore();
    } catch (error) {
      console.error('Could not initialize Firebase Admin SDK:', error);
    }
    ```
  - Revoke any existing local `serviceAccountKey.json` / `hardware-compiler-service/sa-key.json` keys once ADC and Workload Identity Federation are live, and ensure `.dockerignore` blocks `*.json` credential files and `.env`.
- [ ] **Replace `DUMMY_USER_ID` and Secure Endpoints (`backend/src/index.ts:37,214-340`)**
  - `const DUMMY_USER_ID = "Dummy"` is currently used for all `/api/projects*` and `api_logs` records, and `GET /api/api-logs` is unauthenticated.
  - Add Firebase Auth ID token verification middleware (`admin.auth().verifyIdToken(token)`) for `/api/projects*` and AI endpoints, enforce document ownership (`doc.data()?.userId === req.user.uid`), and require an `admin` custom claim on `GET /api/api-logs`.
- [ ] **Lock Down CORS (`backend/src/index.ts:33`)**
  - Replace `app.use(cors())` with an environment-driven allowlist:
    ```ts
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] }));
    ```
- [ ] **Add JSON Readiness Endpoint (`backend/src/index.ts:342-344`)**
  - Add `GET /health` returning `{ status: 'ok', firestoreReady: Boolean(db), provider: process.env.LLM_PROVIDER || 'gemini' }` for Cloud Run startup/liveness probes and deployment smoke checks.
- [ ] **Verify `GEMINI_MODEL` & Add Token/Query Guardrails (`backend/src/index.ts:54`, `backend/src/providers/geminiProvider.ts:168,190-198`)**
  - `GEMINI_MODEL` defaults to `'gemini-4-argon'`. Verify and explicitly set a GA Vertex AI model ID via Cloud Run env var (e.g., `gemini-2.5-flash`).
  - Add `maxOutputTokens` and `thinkingConfig` to `GeminiProvider.generate()` and `.limit(50)` + pagination on `GET /api/projects` and `GET /api/api-logs` (see Section 4).

### C. Hardware Compiler Microservice & CI/CD (`hardware-compiler-service/`, `.github/workflows/`)

- [ ] **Restrict CORS (`hardware-compiler-service/app/main.py:46-52`)**
  - Currently sets `allow_origins=["*"]` together with `allow_credentials=True` (invalid/unsafe in production).
  - Read `ALLOWED_ORIGINS` from environment variables (defaulting to your Firebase Hosting / custom domain + localhost dev URLs) and set `allow_credentials=False`.
- [ ] **Fix Uvicorn Workers vs. Semaphore & Concurrency Mismatch**
  - Currently `hardware-compiler-service/Dockerfile:72` uses `--workers 2`, while `app/compiler.py:33-41` creates `_COMPILATION_SEMAPHORE` per worker process (`MAX_CONCURRENT_COMPILATIONS=4` in `main.tf`), allowing up to 8 concurrent `arduino-cli` compiles inside a `1 vCPU / 1Gi` container while `max_instance_request_concurrency = 80` queues requests in Python until `QUEUE_WAIT_TIMEOUT_SECONDS = 20` fails.
  - Update `Dockerfile` to `--workers 1`, increase resources to `2 vCPU / 2Gi`, set `max_instance_request_concurrency = 4`, `MAX_CONCURRENT_COMPILATIONS = "2"`, `QUEUE_WAIT_TIMEOUT_SECONDS = "10"`, and `COMPILATION_TIMEOUT_SECONDS = "25"` (detailed in Section 4).
- [ ] **Upgrade CI/CD Auth, State & Build Caching (`.github/workflows/deploy.yaml`)**
  - Replace `credentials_json: ${{ secrets.GCP_SA_KEY }}` with **Workload Identity Federation (OIDC)**.
  - Require `GCS_TF_STATE_BUCKET` (versioned GCS bucket) instead of falling back to ephemeral GitHub runner local state.
  - Add Buildx GHA/GAR layer caching (`--cache-from` / `--cache-to`) so unchanged `arduino-cli` core layers do not rebuild for ~10 minutes on every commit.
  - Deprecate or remove `hardware-compiler-service/cloudbuild.yaml` (currently drifted with `--timeout 30s`, `cpu=1`, `memory=1Gi`, `concurrency=80`).

---

## 3. Component-by-Component GCP Deployment Steps

### Prerequisites: Enable APIs, Service Accounts & Workload Identity Federation

Set your project variables and enable all required GCP APIs once per project:

```bash
export PROJECT_ID="your-gcp-project-id"
export REGION="asia-south1"
export GITHUB_REPO="your-org/your-repo" # e.g., acme/hardware-lab

gcloud config set project "$PROJECT_ID"

gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  firestore.googleapis.com \
  aiplatform.googleapis.com \
  secretmanager.googleapis.com \
  cloudbilling.googleapis.com \
  billingbudgets.googleapis.com \
  iam.googleapis.com \
  iamcredentials.googleapis.com \
  cloudresourcemanager.googleapis.com \
  serviceusage.googleapis.com \
  firebase.googleapis.com \
  firebasehosting.googleapis.com
```

#### Create Dedicated Least-Privilege Service Accounts

Never reuse a broad deployer account for runtime containers, and never give the compiler container access to Firestore or AI credentials:

```bash
# 1. CI/CD Deployer Service Account
gcloud iam service-accounts create github-actions-deployer \
  --display-name="GitHub Actions Deployer"

# 2. Runtime SA for unified-backend (Firestore + Vertex AI + Secret Manager)
gcloud iam service-accounts create backend-runner-sa \
  --display-name="Unified Backend Cloud Run Runtime"

# 3. Runtime SA for hardware-compiler-service (Zero data/secret access)
gcloud iam service-accounts create compiler-runner-sa \
  --display-name="Hardware Compiler Cloud Run Runtime"

# Grant least-privilege runtime roles to backend-runner-sa ONLY
for ROLE in roles/datastore.user roles/aiplatform.user roles/secretmanager.secretAccessor; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:backend-runner-sa@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="$ROLE"
done

# Grant deployer roles to github-actions-deployer
for ROLE in roles/run.admin roles/artifactregistry.admin roles/iam.serviceAccountUser roles/serviceusage.serviceUsageAdmin roles/storage.objectAdmin; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:github-actions-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="$ROLE"
done
```

#### Configure Workload Identity Federation (WIF) for GitHub Actions

```bash
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format="value(projectNumber)")

gcloud iam workload-identity-pools create "github-pool" \
  --location="global" \
  --display-name="GitHub Actions Pool"

gcloud iam workload-identity-pools providers create-oidc "github-provider" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --display-name="GitHub OIDC Provider" \
  --attribute-mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository=='${GITHUB_REPO}'" \
  --issuer-uri="https://token.actions.githubusercontent.com"

gcloud iam service-accounts add-iam-policy-binding \
  "github-actions-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/attribute.repository/${GITHUB_REPO}"
```

Store `GCP_PROJECT_ID`, `GCP_WIF_PROVIDER` (`projects/<PROJECT_NUMBER>/locations/global/workloadIdentityPools/github-pool/providers/github-provider`), `GCP_DEPLOYER_SA`, and `GCS_TF_STATE_BUCKET` in GitHub Repository Secrets/Variables instead of `GCP_SA_KEY`.

Create a versioned GCS bucket for Terraform remote state (required for production):

```bash
gcloud storage buckets create "gs://${PROJECT_ID}-tf-state" \
  --location="$REGION" \
  --uniform-bucket-level-access

gcloud storage buckets update "gs://${PROJECT_ID}-tf-state" --versioning
```

---

### A. Frontend SPA Deployment (Firebase Hosting — Recommended)

**Why Firebase Hosting over GCS + External HTTPS LB + Cloud CDN?**
- **Cost**: GCS + Cloud CDN requires a Global External Application Load Balancer (~$18/month base forwarding rule + static IP cost before any traffic). Firebase Hosting provides global Anycast CDN + automatic managed TLS for **$0/month** on Tier 0/1 (10 GB storage + 360 MB/day free).
- **Web Serial HTTPS**: Automatic SSL certificates satisfy browser Web Serial API secure-context requirements out of the box.
- **Zero-Config SPA Routing & Optional `/api` Proxy**: Supports SPA fallback rewrites and optional Cloud Run rewrites in `firebase.json`.

#### 1. Add `firebase.json` at Repository Root

```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "headers": [
      {
        "source": "/assets/**",
        "headers": [
          { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
        ]
      },
      {
        "source": "/index.html",
        "headers": [
          { "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" }
        ]
      }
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
    ]
  }
}
```

> **Tip**: Including the `/api/**` rewrite lets the SPA call same-origin `/api/...` (`VITE_BACKEND_URL=""`), eliminating CORS preflight latency on AI and Firestore requests. Hardware compilation calls go directly to `VITE_HARDWARE_COMPILER_URL` (`hardware-compiler-service`).

#### 2. Build & Deploy Frontend

```bash
# Build production Vite bundle with deployed backend/compiler URLs
VITE_BACKEND_URL="https://unified-backend-xxxxxxxx-el.a.run.app" \
VITE_HARDWARE_COMPILER_URL="https://hardware-compiler-service-xxxxxxxx-el.a.run.app" \
npm ci && npm run build

# Deploy to Firebase Hosting
npx firebase-tools deploy --only hosting --project "$PROJECT_ID"
```

---

### B. Unified AI & Database Backend (`backend/`) Deployment

Because `backend/src/` imports shared interfaces from root [`types.ts`](../types.ts), the Docker build **must run from the repository root** (`docker build -f backend/Dockerfile .`).

#### 1. Recommended `backend/Dockerfile` (Multi-Stage, Repo-Root Context)

```dockerfile
# syntax=docker/dockerfile:1
FROM node:20-slim AS builder
WORKDIR /workspace

# Copy root shared types referenced by backend/src/* (../../types)
COPY types.ts ./types.ts

# Copy backend manifests and install dependencies
COPY backend/package*.json ./backend/
WORKDIR /workspace/backend
RUN npm ci

# Copy backend source and compile TypeScript -> dist/
COPY backend/tsconfig.json ./
COPY backend/src ./src
# Allow tsc to include ../types.ts without rootDir violation
RUN npx tsc --rootDir /workspace --outDir ./dist

# --- Runtime Stage ---
FROM node:20-slim AS runner
WORKDIR /app/backend
ENV NODE_ENV=production
ENV PORT=8080

COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled output (preserves relative paths from tsc --rootDir /workspace)
COPY --from=builder /workspace/backend/dist /app/backend/dist

RUN useradd -m -u 1001 appuser
USER appuser
EXPOSE 8080

CMD ["node", "dist/backend/src/index.js"]
```

> **Important**: Add a root `.dockerignore` containing `node_modules/`, `backend/node_modules/`, `dist/`, `.env*`, `serviceAccountKey.json`, `hardware-compiler-service/sa-key.json`, `.git/`, and `*.tfstate*` so secrets and local dependencies never enter the Docker build context. Note that when compiling with `--rootDir /workspace`, `tsc` outputs `dist/backend/src/index.js` and `dist/types.js` — adjust `"main"`/`CMD` accordingly (or copy `types.ts` into `backend/src/types.ts` so `backend/tsconfig.json` stays self-contained with `"rootDir": "./src"`).

#### 2. Recommended Terraform Configuration (`backend/terraform/main.tf`)

```hcl
terraform {
  required_version = ">= 1.5.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
  backend "gcs" {}
}

provider "google" {
  project = var.project_id
  region  = var.region
}

resource "google_cloud_run_v2_service" "unified_backend" {
  name     = "unified-backend"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL" # Switch to INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER behind Cloud Armor in Tier 2

  template {
    service_account = "backend-runner-sa@${var.project_id}.iam.gserviceaccount.com"

    scaling {
      min_instance_count = var.min_instances # 0 (Dev), 1 (Prod Tier 1/2)
      max_instance_count = var.max_instances # 3 (Dev), 10 (Tier 1), 20 (Tier 2)
    }

    containers {
      image = var.container_image

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle          = true
        startup_cpu_boost = true
      }

      ports {
        container_port = 8080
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
        value = var.gemini_model # e.g., "gemini-2.5-flash"
      }
      env {
        name  = "ALLOWED_ORIGINS"
        value = var.allowed_origins # e.g., "https://your-app.web.app,https://lab.yourdomain.com"
      }

      # Optional: Mount external LLM keys from Secret Manager only if needed
      dynamic "env" {
        for_each = var.openai_secret_id != "" ? [1] : []
        content {
          name = "OPENAI_API_KEY"
          value_source {
            secret_key_ref {
              secret  = var.openai_secret_id
              version = "latest"
            }
          }
        }
      }

      startup_probe {
        http_get {
          path = "/health"
        }
        initial_delay_seconds = 2
        period_seconds        = 5
        failure_threshold     = 3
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

resource "google_cloud_run_v2_service_iam_member" "public_access" {
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.unified_backend.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
```

#### 3. Build, Push & Deploy Commands (Manual or CI/CD)

```bash
export GAR_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/hardware-lab-images"
export GIT_SHA=$(git rev-parse --short HEAD)

# Build from repository root
docker buildx build \
  --platform linux/amd64 \
  --provenance=false \
  --sbom=false \
  --push \
  -f backend/Dockerfile \
  -t "${GAR_URI}/unified-backend:${GIT_SHA}" \
  .

# Apply via Terraform using GCS remote state prefix "unified-backend"
cd backend/terraform
terraform init -backend-config="bucket=${PROJECT_ID}-tf-state" -backend-config="prefix=unified-backend"
terraform apply -auto-approve \
  -var="project_id=${PROJECT_ID}" \
  -var="region=${REGION}" \
  -var="container_image=${GAR_URI}/unified-backend:${GIT_SHA}" \
  -var="gemini_model=gemini-2.5-flash" \
  -var="allowed_origins=https://${PROJECT_ID}.web.app"
```

*(Quick `gcloud` alternative without Terraform for staging tests)*:

```bash
gcloud run deploy unified-backend \
  --image="${GAR_URI}/unified-backend:${GIT_SHA}" \
  --region="$REGION" \
  --service-account="backend-runner-sa@${PROJECT_ID}.iam.gserviceaccount.com" \
  --cpu=1 --memory=512Mi --concurrency=80 --timeout=120s \
  --min-instances=0 --max-instances=10 --cpu-throttling \
  --set-env-vars="LLM_PROVIDER=gemini,GEMINI_AUTH_MODE=vertex,GOOGLE_CLOUD_PROJECT=${PROJECT_ID},GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-2.5-flash,ALLOWED_ORIGINS=https://${PROJECT_ID}.web.app" \
  --allow-unauthenticated
```

---

### C. Hardware Compiler Microservice (`hardware-compiler-service/`) Deployment

The microservice already includes [`hardware-compiler-service/Dockerfile`](../hardware-compiler-service/Dockerfile), [`hardware-compiler-service/terraform/main.tf`](../hardware-compiler-service/terraform/main.tf), and [`.github/workflows/deploy.yaml`](../.github/workflows/deploy.yaml). Apply these production updates before promoting to prod:

1. **Set `service_account` in `hardware-compiler-service/terraform/main.tf`**: Bind `service_account = "compiler-runner-sa@${var.project_id}.iam.gserviceaccount.com"` inside `template {}` so the compiler runs with zero data/AI permissions.
2. **Apply Production Scaling Defaults** (Section 4):
   - In `hardware-compiler-service/Dockerfile:72`, change `--workers 2` to `--workers 1`.
   - In `hardware-compiler-service/terraform/variables.tf` & `main.tf`: set `cpu = "2"`, `memory = "2Gi"`, `max_instance_request_concurrency = 4`, `MAX_CONCURRENT_COMPILATIONS = "2"`, `QUEUE_WAIT_TIMEOUT_SECONDS = "10"`, `COMPILATION_TIMEOUT_SECONDS = "25"`, and pass `ALLOWED_ORIGINS` env var.
3. **Switch `.github/workflows/deploy.yaml` to WIF + Buildx Caching + Mandatory Remote State**:
   - Grant `permissions: id-token: write` and replace `credentials_json: ${{ secrets.GCP_SA_KEY }}` with `workload_identity_provider` and `service_account`.
   - Add `--cache-from=type=gha` and `--cache-to=type=gha,mode=max` to `docker buildx build` (keeping `--provenance=false --sbom=false` so Artifact Registry does not store dangling attestation manifests).
   - Fail the pipeline if `GCS_TF_STATE_BUCKET` is unset instead of falling back to local runner state.
4. **Artifact Registry Retention**: Keep the 3-rule cleanup policy already defined in `main.tf:39-66` and `.github/workflows/deploy.yaml:60-86` (`delete-untagged` > `86400s`, `delete-old-versions` > `604800s`, `keep-recent-versions` `keep_count = 3`).

---

### D. Cloud Firestore, Composite Indexes, Vertex AI & Secret Manager

#### 1. Initialize Firestore (Native Mode) in `asia-south1`

```bash
gcloud firestore databases create \
  --location="$REGION" \
  --type=firestore-native
```

#### 2. Deploy Required Composite Indexes (`firestore.indexes.json`)

The queries in [`backend/src/index.ts`](../backend/src/index.ts) require two composite indexes on `projects` (lines 220-223 and 240-244):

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
    }
  ],
  "fieldOverrides": []
}
```

Deploy via Firebase CLI (or `gcloud firestore indexes composite create`):

```bash
npx firebase-tools deploy --only firestore:indexes --project "$PROJECT_ID"
```

#### 3. Enable 30-Day TTL Policy on `api_logs`

Every AI endpoint call writes a document to `api_logs` with a server `timestamp` (`backend/src/index.ts:75-86`). Enable automatic expiration to prevent unbounded storage costs:

```bash
gcloud firestore fields ttls update timestamp \
  --collection-group=api_logs \
  --enable-ttl \
  --project="$PROJECT_ID"
```

#### 4. Vertex AI IAM & Secret Manager

- **Preferred (`GEMINI_AUTH_MODE=vertex`)**: No Gemini API key is stored anywhere. `backend-runner-sa` authenticates to Vertex AI automatically via Cloud Run ADC using `roles/aiplatform.user`.
- **Optional External Providers (`openai`)**: If supporting OpenAI fallback, store `OPENAI_API_KEY` in Secret Manager instead of `.env` or Terraform plaintext variables:
  ```bash
  printf "%s" "sk-..." | gcloud secrets create openai-api-key --data-file=-
  ```
  Cloud Run mounts it via `secret_key_ref` (shown in `backend/terraform/main.tf` above), and `backend-runner-sa` holds `roles/secretmanager.secretAccessor`.

---

## 4. Scaling & Cost-Optimization Blueprint

### A. Cloud Run v2 Tuning Matrix

In the current repository state, `hardware-compiler-service/Dockerfile:72` launches `uvicorn ... --workers 2`, which creates two separate `_COMPILATION_SEMAPHORE` instances (`app/compiler.py:33-41`) allowing `2 * 4 = 8` concurrent `arduino-cli` processes inside a `1 vCPU / 1Gi` container while `max_instance_request_concurrency = 80` delays horizontal scaling. The matrix below resolves that bottleneck and tunes both services for predictable latency and cost:

| Parameter | `unified-backend` (Node.js 20 — I/O-bound) | `hardware-compiler-service` (Python + `arduino-cli` — CPU/RAM-bound) | Rationale |
| :--- | :--- | :--- | :--- |
| `cpu` | `"1"` | **`"2"`** *(up from `"1"`)* | ESP32 (`xtensa-esp32`) GCC compiles saturate 1 vCPU quickly |
| `memory` | `"512Mi"` | **`"2Gi"`** *(up from `"1Gi"`)* | Covers `xtensa-esp32` linker peak + `/tmp/compiler_workspace` (in-memory tmpfs on Cloud Run) |
| `cpu_idle` | `true` | `true` | Request-based billing; `$0` CPU spend between requests |
| `startup_cpu_boost` | `true` | `true` | Cuts Node.js & Python/FastAPI cold starts to ~1–4s |
| `min_instance_count` | `0` (Dev) / **`1`** (Prod Tier 1 & 2) | `0` (Dev & Tier 1) / **`1`** (Tier 2 or peak-hour schedule) | `unified-backend` `min=1` at 512Mi costs ~$6–$9/mo for instant UI/AI UX |
| `max_instance_count` | `3` (Dev) / `10` (Tier 1) / `20` (Tier 2) | `5` (Dev) / `10` (Tier 1) / `25` (Tier 2) | Hard ceiling caps runaway autoscaling bills |
| `max_instance_request_concurrency` | `80` | **`4`** *(down from `80`)* | Forces Cloud Run to scale out containers instead of queuing in Python |
| `timeout` | **`"120s"`** | `"60s"` | Accommodates heavy `getProjectScaffold*` and `getBoardDetails` LLM responses |
| Uvicorn `--workers` | N/A | **`1`** *(down from `2`)* | Keeps `_COMPILATION_SEMAPHORE` exact per container and saves ~100 MiB RAM |
| `MAX_CONCURRENT_COMPILATIONS` | N/A | **`"2"`** | Matches 2 vCPUs cleanly; remaining 2 slots at concurrency `4` wait briefly |
| `QUEUE_WAIT_TIMEOUT_SECONDS` | N/A | **`"10"`** | Fails fast instead of hanging near request timeout |
| `COMPILATION_TIMEOUT_SECONDS` | N/A | **`"25"`** | Gives cold ESP32 sketches safe headroom on 2 vCPU |

### B. Monthly Cost Estimates by Traffic Tier (`asia-south1`)

> Estimates account for GCP Always-Free quotas (Cloud Run: 180k vCPU-s, 360k GiB-s, 2M req/mo; Firestore: 50k reads/day, 20k writes/day, 1 GiB; Artifact Registry: 0.5 GB; Firebase Hosting: 10 GB storage, 360 MB/day egress). **Vertex AI token spend is listed separately** because it is the primary variable driver.

| GCP Service | Tier 0: Idle / Dev (<100 users/mo) | Tier 1: Growth (5k–10k active users/mo; ~50k AI req + ~25k compiles) | Tier 2: Scale (50k+ active users/mo; ~350k AI req + ~175k compiles) | Primary Cost Drivers & Controls |
| :--- | :--- | :--- | :--- | :--- |
| **Cloud Run (`unified-backend` + `compiler`)** | **$0.00** (Always-Free, `min=0`) | **$8 – $20 / mo** | **$75 – $160 / mo** | Tier 1: `backend min=1` (~$6–$9/mo) + compiler bursts (`min=0`, `cpu_idle=true`). Tier 2: both at `min=1` + active compile vCPU-s. |
| **Artifact Registry (`hardware-lab-images`)** | **$0.80 – $1.00 / mo** | **$0.80 – $1.00 / mo** | **$0.80 – $1.00 / mo** | Compiler image (~2.2–2.5 GB with AVR/ESP8266/ESP32 cores) + backend (~0.25 GB). `keep_count=3` + staging purge caps storage at ~8–9 GB ($0.10/GB-mo). |
| **Cloud Firestore (Native)** | **$0.00** (Free tier) | **$0.00 – $3.00 / mo** | **$8 – $25 / mo** | `api_logs` writes on every AI call; capping `GET /api/api-logs` + 30-day TTL prevents read/storage growth. |
| **Secret Manager** | **$0.00** (≤6 active versions free) | **$0.00 – $0.25 / mo** | **$0.15 – $0.50 / mo** | ADC removes Gemini key need; external keys cached in memory on startup. |
| **Firebase Hosting** | **$0.00** | **$0.00 – $2.00 / mo** | **$5 – $20 / mo** | Avoids ~$18/mo base External HTTPS LB cost of GCS + Cloud CDN. |
| **Subtotal (Infrastructure Only)** | **~$1 / mo** | **~$10 – $26 / mo** | **~$90 – $207 / mo** | Predictable baseline infrastructure cost. |
| **Vertex AI (Gemini Tokens)** | **<$1 / mo** | **$15 – $60 / mo** | **$120 – $450 / mo** | Depends on model choice (`gemini-2.5-flash` vs Pro) and `thinkingConfig` / `maxOutputTokens` caps. |

### C. Cost-Saving Guardrails & Code Optimizations

1. **GCP Billing Budgets & Automated Alerts**:
   - Create monthly Billing Budgets at **$25 (Dev)**, **$150 (Tier 1)**, and **$600 (Tier 2)** with alert thresholds at **50%, 80%, and 100%** routed to Pub/Sub → email/Slack (and an optional Cloud Run/Function circuit breaker to scale non-critical services or disable public AI endpoints at 100%).
2. **Vertex AI Output & Thinking Token Controls (`backend/src/providers/geminiProvider.ts`)**:
   - `GeminiProvider.generate()` (`geminiProvider.ts:190-198`) currently sets only `responseMimeType` and `responseSchema`, with no `maxOutputTokens` and no `thinkingConfig`.
   - Pass explicit per-endpoint `maxOutputTokens` (e.g., `512` for `checkProjectFeasibility` / `getChallengeHint`, `4096–8192` for `getProjectScaffold*` / `getUnifiedProjectInfo`) and set `thinkingConfig: { thinkingBudget: 0 }` (or `<=1024`) on fast classification/JSON routes so hidden reasoning tokens do not inflate cost or latency.
3. **Firestore Query Caps & Response Caching (`backend/src/index.ts`)**:
   - Add `.limit(50)` to `GET /api/projects` (`backend/src/index.ts:220-223`, currently unbounded).
   - Reduce `GET /api/api-logs` (`backend/src/index.ts:261-264`) from `.limit(1000)` to `.limit(50)` with cursor pagination, and stop storing full `errorDetails.stack` traces in Firestore (keep them in Cloud Logging).
   - Add `Cache-Control: public, max-age=60, s-maxage=300` on `GET /api/community-projects` and `GET /api/v1/boards`.
4. **Container Image & Build Optimization**:
   - Retain the staging archive cleanup in [`hardware-compiler-service/Dockerfile`](../hardware-compiler-service/Dockerfile) (`rm -rf /home/appuser/.arduino15/staging/* /tmp/*`).
   - Keep `--provenance=false --sbom=false` and `keep_count=3` in Artifact Registry.
   - Add GitHub Actions buildx cache (`--cache-from=type=gha`, `--cache-to=type=gha,mode=max`) to cut compiler CI builds from ~10 min to <1 min when only `app/` Python code changes.
5. **Cold-Start Mitigation vs. `min_instance_count`**:
   - Keeping `hardware-compiler-service` at `min_instance_count = 0` saves ~$25–$35/month (2 vCPU / 2 GiB). With `startup_cpu_boost = true`, ~4–8s cold starts occur only on the first compile after idle. For scheduled school/workshop hours, optionally trigger a Cloud Scheduler `GET /health` ping every 10 minutes during class hours instead of paying 24/7 for `min_instance_count = 1`.

---

## 5. Security Hardening, Custom Domain & Rollback Runbook

### A. Security Hardening Checklist

| Control | Current State | Production Requirement |
| :--- | :--- | :--- |
| **CI/CD Authentication** | `secrets.GCP_SA_KEY` in `.github/workflows/deploy.yaml` | **Workload Identity Federation (OIDC)**; delete all exported `sa-key.json` files. |
| **Backend Credentials** | `require('../../serviceAccountKey.json')` in `backend/src/index.ts` | **Cloud Run ADC** attached to `backend-runner-sa`; Secrets in **Secret Manager**. |
| **Compiler Isolation** | Default compute SA | Dedicated `compiler-runner-sa` with **zero** IAM access to Firestore, Vertex AI, or Secret Manager. |
| **User Authentication** | `DUMMY_USER_ID = "Dummy"` in `backend/src/index.ts` | Verify Firebase Auth ID tokens (`admin.auth().verifyIdToken()`), enforce ownership on `/api/projects/:id`, and require admin claim on `/api/api-logs`. |
| **CORS Policy** | `cors()` in `backend/src/index.ts`; `allow_origins=["*"]`, `allow_credentials=True` in `app/main.py` | Restrict `ALLOWED_ORIGINS` to production domains (`https://lab.yourdomain.com`, `https://<project>.web.app`); set `allow_credentials=False` on stateless compiler service. |
| **Abuse & Rate Limiting** | None | Add `express-rate-limit` (e.g., 20 AI req/min per user/IP) + **Firebase App Check** on `unified-backend`. |
| **Edge WAF / DDoS (Tier 2)** | `INGRESS_TRAFFIC_ALL` on Cloud Run | Place both Cloud Run services behind an **External Application Load Balancer + Serverless NEGs + Cloud Armor** (IP rate limiting, OWASP rules) and set Cloud Run `ingress = "INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER"`. |

### B. Custom Domain & TLS Setup

1. **Frontend Custom Domain (Firebase Hosting)**:
   - In Firebase Console → **Hosting** → **Add custom domain** (e.g., `lab.yourdomain.com`), add the DNS `A` / `TXT` verification records, and wait for managed TLS certificate provisioning.
   - Web Serial API (`navigator.serial`) works automatically once served over HTTPS.
2. **Backend / Compiler Custom Subdomains**:
   - **Recommended for Tier 2**: Map `api.yourdomain.com` and `compiler.yourdomain.com` via **External Application Load Balancer** + Google-managed SSL certificates + Serverless NEGs pointing to `unified-backend` and `hardware-compiler-service` (enables Cloud Armor + Cloud CDN).
   - **Alternative for Tier 1**: Use Cloud Run Domain Mappings (`gcloud beta run domain-mappings create`) in `asia-south1`, or proxy `/api/**` directly through `firebase.json` rewrites on `lab.yourdomain.com`.
   - After assigning custom domains, update `VITE_BACKEND_URL` (or `""` if proxied), `VITE_HARDWARE_COMPILER_URL`, and `ALLOWED_ORIGINS` on both Cloud Run services.

### C. Post-Deployment Smoke Verification

```bash
export BACKEND_URL="https://unified-backend-xxxxxxxx-el.a.run.app"
export COMPILER_URL="https://hardware-compiler-service-xxxxxxxx-el.a.run.app"

# 1. Backend Health & Community Projects
curl -fsS "${BACKEND_URL}/health"
curl -fsS "${BACKEND_URL}/api/community-projects"

# 2. Hardware Compiler Health & Supported Boards
curl -fsS "${COMPILER_URL}/health"
curl -fsS "${COMPILER_URL}/api/v1/boards"

# 3. Compile Smoke Test (Arduino Uno)
curl -fsS -X POST "${COMPILER_URL}/api/v1/compile/arduino" \
  -H "Content-Type: application/json" \
  -d '{"code":"void setup(){pinMode(13,OUTPUT);} void loop(){digitalWrite(13,HIGH);delay(500);}"}'

# 4. Raspberry Pi Python Validation Smoke Test
curl -fsS -X POST "${COMPILER_URL}/api/v1/validate/raspberry-pi" \
  -H "Content-Type: application/json" \
  -d '{"code":"print(\"ok\")","filename":"main.py"}'
```

### D. Instant Rollback Runbook

Every Cloud Run revision and Firebase Hosting release is immutable and can be rolled back in seconds without rebuilding images:

#### 1. Roll Back Cloud Run (`unified-backend` or `hardware-compiler-service`)

```bash
# List recent revisions for the affected service
gcloud run revisions list \
  --service=hardware-compiler-service \
  --region=asia-south1 \
  --limit=5

# Shift 100% of traffic back to the last known-good revision (<2 seconds)
gcloud run services update-traffic hardware-compiler-service \
  --region=asia-south1 \
  --to-revisions="<GOOD_REVISION_NAME>=100"

# Same procedure for unified-backend
gcloud run revisions list --service=unified-backend --region=asia-south1 --limit=5
gcloud run services update-traffic unified-backend \
  --region=asia-south1 \
  --to-revisions="<GOOD_BACKEND_REVISION>=100"
```

*(Optionally run a canary split first with `--to-revisions="<NEW_REV>=10,<GOOD_REV>=90"`.)*

#### 2. Roll Back Frontend SPA (Firebase Hosting)

- Open **Firebase Console → Hosting → Release history**, locate the previous release, and click **Rollback** (instant edge invalidation), or run:
  ```bash
  npx firebase-tools hosting:clone "${PROJECT_ID}:live@<PREVIOUS_VERSION_ID>" "${PROJECT_ID}:live"
  ```

#### 3. Roll Back Infrastructure / Reconcile Terraform State

If a bad CI/CD deploy altered Terraform configuration:
1. Shift Cloud Run traffic immediately via `gcloud run services update-traffic` above to restore service availability.
2. Revert the offending commit in Git and re-run the GitHub Actions workflow so Terraform state (`gs://<PROJECT_ID>-tf-state`) stays synchronized with live Cloud Run traffic allocation.
