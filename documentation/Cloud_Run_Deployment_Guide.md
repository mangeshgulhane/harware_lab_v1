# Hardware Compiler Service - Google Cloud Run & CI/CD Deployment Guide

This guide provides complete, step-by-step instructions for deploying the **Hardware Compiler & Validation Service** (`hardware-compiler-service`) to **Google Cloud Run** using a fully automated **GitHub Actions CI/CD pipeline** and **Terraform (Infrastructure as Code)**.

---

## 1. Architecture & Deployment Workflow

```mermaid
flowchart TD
    A["Developer pushes code to Git (main / feature branch)"] --> B["GitHub Actions Runner triggered"]
    B --> C["Authenticate to GCP using Service Account Key"]
    C --> D["Build Multi-Board Docker Image (hardware-compiler-service/Dockerfile)"]
    D --> E["Push Image to Google Artifact Registry (Tagged with Commit SHA)"]
    E --> F["Terraform Init & Apply (hardware-compiler-service/terraform)"]
    F --> G["Deploy / Update Google Cloud Run (v2) Revision"]
    G --> H["Live Cloud Run Endpoint (https://<service-url>.a.run.app)"]
    H --> I["Web Browser flashes Arduino, ESP32, ESP8266 via Web Serial API"]
```

---

## 2. Prerequisites

1. **Google Cloud Project**: An active GCP account with a project created (and billing enabled for Cloud Run).
2. **Google Cloud CLI (`gcloud`)**: Installed and authenticated on your local machine (Windows / macOS / Linux).
3. **GitHub Repository**: Admin access to configure Repository Secrets.

---

## 3. Step-by-Step GCP Configuration

### A. Set Environment Variables & Enable Required APIs

#### On Windows (PowerShell):
```powershell
# Set your GCP Project ID
$PROJECT_ID = "your-gcp-project-id"

# Set default project in gcloud
gcloud config set project $PROJECT_ID

# Enable all required APIs
gcloud services enable `
  run.googleapis.com `
  artifactregistry.googleapis.com `
  iam.googleapis.com `
  cloudresourcemanager.googleapis.com `
  serviceusage.googleapis.com
```

#### On Linux / macOS (Bash):
```bash
export PROJECT_ID="your-gcp-project-id"
gcloud config set project $PROJECT_ID

gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  iam.googleapis.com \
  cloudresourcemanager.googleapis.com \
  serviceusage.googleapis.com
```

---

### B. Create Service Account & Assign Least-Privilege IAM Roles

#### On Windows (PowerShell):
```powershell
# 1. Create the deployer service account
gcloud iam service-accounts create github-actions-deployer `
  --display-name="GitHub Actions Cloud Run Deployer" `
  --project=$PROJECT_ID

$SA_EMAIL = "github-actions-deployer@$PROJECT_ID.iam.gserviceaccount.com"

# 2. Grant Cloud Run Admin (to deploy and manage Cloud Run revisions)
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/run.admin"

# 3. Grant Artifact Registry Admin (to create repositories and push images)
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/artifactregistry.admin"

# 4. Grant Service Account User (to allow Cloud Run to execute under compute identity)
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/iam.serviceAccountUser"

# 5. Grant Service Usage Admin (allows Terraform to verify and enable services)
gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/serviceusage.serviceUsageAdmin"
```

#### On Linux / macOS (Bash):
```bash
gcloud iam service-accounts create github-actions-deployer \
  --display-name="GitHub Actions Cloud Run Deployer" \
  --project=$PROJECT_ID

SA_EMAIL="github-actions-deployer@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:${SA_EMAIL}" --role="roles/run.admin"
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:${SA_EMAIL}" --role="roles/artifactregistry.admin"
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:${SA_EMAIL}" --role="roles/iam.serviceAccountUser"
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:${SA_EMAIL}" --role="roles/serviceusage.serviceUsageAdmin"
```

---

### C. Generate and Download Service Account Key JSON

#### On Windows (PowerShell):
```powershell
# Generate the key file
gcloud iam service-accounts keys create sa-key.json `
  --iam-account=$SA_EMAIL `
  --project=$PROJECT_ID

# Copy the raw JSON content directly to your Windows clipboard
Get-Content sa-key.json -Raw | Set-Clipboard

Write-Host "Key successfully created and copied to clipboard!" -ForegroundColor Green
```

#### On Linux / macOS (Bash):
```bash
gcloud iam service-accounts keys create sa-key.json \
  --iam-account=${SA_EMAIL} \
  --project=$PROJECT_ID

# Display key content to copy
cat sa-key.json
```

*(Optional - Terraform Remote State Bucket)*:
```powershell
# Create persistent GCS bucket for Terraform state
gcloud storage buckets create "gs://$PROJECT_ID-tf-state" --location=asia-south1 --project=$PROJECT_ID

gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA_EMAIL" `
  --role="roles/storage.objectAdmin"
```

---

## 4. Configure GitHub Repository Secrets

In your GitHub repository, navigate to:
**Settings** → **Secrets and variables** → **Actions** → **New repository secret**

Add the following secrets:

| Secret Name | Value | Description |
| :--- | :--- | :--- |
| `GCP_PROJECT_ID` | `your-gcp-project-id` | Your Google Cloud project ID string |
| `GCP_SA_KEY` | `{"type": "service_account", ...}` | Paste the full JSON contents of `sa-key.json` |
| `GCS_TF_STATE_BUCKET` *(Optional)* | `your-gcp-project-id-tf-state` | Name of your GCS bucket for Terraform remote state |

---

## 5. CI/CD Pipeline Workflow File

The workflow is located at the root of the repository: [`.github/workflows/deploy.yaml`](file:///c:/Source_code/commercial/hardware_lab_v1/harware_lab_v1/.github/workflows/deploy.yaml).

### How the Pipeline Works:
1. **Triggering**: Automatically runs on `git push` to `main` or active development branches whenever files in `hardware-compiler-service/**` or `.github/workflows/deploy.yaml` change. Can also be manually triggered via `workflow_dispatch`.
2. **Authentication**: Uses `google-github-actions/auth@v2` with `secrets.GCP_SA_KEY`.
3. **Artifact Registry Verification**: Confirms that the `hardware-lab-images` Docker repository exists in Artifact Registry (creating it if absent).
4. **Docker Image Build & Push**:
   - Builds `hardware-compiler-service/Dockerfile` containing pre-baked cores:
     - Arduino AVR (`arduino:avr`)
     - ESP8266 (`esp8266:esp8266`)
     - ESP32 (`esp32:esp32`)
     - Standard libraries (`LiquidCrystal I2C`, `Keypad`, `Servo`, `DHT`)
   - Tags the image with the unique Git commit SHA (`${{ github.sha }}`) and `latest`.
   - Pushes both tags to Google Artifact Registry.
5. **Terraform Apply**:
   - Initializes Terraform in `hardware-compiler-service/terraform`.
   - Runs `terraform apply -auto-approve`, injecting the new container image URI.
   - Outputs the deployed Cloud Run HTTPS service URL.

---

## 6. Terraform Configuration Highlights

Located in [`hardware-compiler-service/terraform/main.tf`](file:///c:/Source_code/commercial/hardware_lab_v1/harware_lab_v1/hardware-compiler-service/terraform/main.tf):

* **Scale to Zero (`min_instances = 0`)**: Container instances scale down to 0 when idle. **Idle hosting cost is $0**.
* **Startup CPU Boost**: Provides 200% CPU during cold starts so compiler containers boot in <3 seconds.
* **CPU Idle Mode**: CPU allocation is only billed during active compilation requests.
* **Concurrency & Queueing**: Configured with `MAX_CONCURRENT_COMPILATIONS = 4` and `QUEUE_WAIT_TIMEOUT_SECONDS = 20`.
* **Public Access**: Grants `roles/run.invoker` to `allUsers` so web applications can connect via Web Serial API without requiring GCP login.

---

## 7. Committing & Deploying

To deploy updates, run the following commands in your workspace:

```powershell
# 1. Stage the workflow, Terraform files, and service code
git add .github/ .gitignore hardware-compiler-service/

# 2. Commit the changes
git commit -m "feat: deploy hardware compiler service to Cloud Run via Terraform"

# 3. Push to GitHub
git push origin <your-branch-name>
```

---

## 8. Verifying the Live Cloud Run Service

Once the GitHub Actions job completes, test your live endpoint using PowerShell or curl:

```powershell
$SERVICE_URL = "https://hardware-compiler-service-xxxxxxxx-xx.a.run.app"

# 1. Health Probe
Invoke-RestMethod -Uri "$SERVICE_URL/health"

# 2. Supported Boards & Flashing Config
Invoke-RestMethod -Uri "$SERVICE_URL/api/v1/boards"

# 3. Compile Arduino Uno Code
$arduinoPayload = @{
  code = "void setup() { pinMode(13, OUTPUT); } void loop() { digitalWrite(13, HIGH); delay(500); }"
} | ConvertTo-Json

Invoke-RestMethod -Uri "$SERVICE_URL/api/v1/compile/arduino" -Method Post -ContentType "application/json" -Body $arduinoPayload

# 4. Validate Raspberry Pi Python Code
$piPayload = @{
  code = "import time`nprint('Raspberry Pi script OK')"
} | ConvertTo-Json

Invoke-RestMethod -Uri "$SERVICE_URL/api/v1/validate/raspberry-pi" -Method Post -ContentType "application/json" -Body $piPayload
```

---

## 9. Troubleshooting & FAQ

| Issue | Cause | Resolution |
| :--- | :--- | :--- |
| **`PERMISSION_DENIED: artifactregistry.repositories.create`** | Service Account lacks repo creation permissions | Grant `roles/artifactregistry.admin` to the Service Account. |
| **Workflow doesn't appear in GitHub Actions tab** | `.github/workflows/` not in repository root or not pushed | Ensure the `.github` folder is located at the Git root and pushed to your remote branch. |
| **Cold Start Delays** | Cloud Run scaling from 0 instances | `startup_cpu_boost = true` is enabled in `main.tf` to minimize initial spin-up to 2-3 seconds. |
| **Browser CORS Errors** | Web Serial calls from other domains | Wildcard CORS middleware (`allow_origins=["*"]`) is enabled in `app/main.py`. |
| **`Error 409: Resource already exists`** | Ephemeral runner missing previous Terraform state | Automatically handled: GitHub Actions inspects GCP and imports the service into state before applying. |

---

## 10. Build Versioning & Instant Rollback Guide

Every deployment through the CI/CD pipeline is tagged with a distinct build number and revision identifier:

1. **Docker Image Tags in Artifact Registry**:
   - `asia-south1-docker.pkg.dev/<PROJECT_ID>/hardware-lab-images/hardware-compiler-service:v<BUILD_NUMBER>` (e.g., `:v12`)
   - `asia-south1-docker.pkg.dev/<PROJECT_ID>/hardware-lab-images/hardware-compiler-service:<GIT_COMMIT_SHA>`
   - `asia-south1-docker.pkg.dev/<PROJECT_ID>/hardware-lab-images/hardware-compiler-service:latest`

2. **Cloud Run Revision Name**:
   - Format: `hardware-compiler-service-v<BUILD_NUMBER>-<RUN_ATTEMPT>-<GIT_SHA_SHORT>`
   - Example: `hardware-compiler-service-v12-1-b1be270`

3. **Public Access Verification**:
   - The service is configured with `roles/run.invoker` for `allUsers`, allowing unauthenticated public invocations during testing.
   - The `/health` endpoint exposes the active version, commit SHA, and Cloud Run revision name:
   ```json
   {
     "status": "ok",
     "service": "hardware-compiler-service",
     "version": "v12",
     "commit": "b1be2706b435b59af79b575810cf1c86374a291c",
     "revision": "hardware-compiler-service-v12-1-b1be270",
     "compilerReady": true,
     "maxConcurrentJobs": 4
   }
   ```

### How to Roll Back to a Previous Build

If a newly deployed build has an issue, you can roll back to any previous build in seconds without waiting for a rebuild:

#### Option A: 1-Click Rollback via Google Cloud Console
1. Open the [Google Cloud Console](https://console.cloud.google.com/run).
2. Click on **`hardware-compiler-service`**.
3. Go to the **Revisions** tab.
4. Locate the desired previous revision (e.g., `hardware-compiler-service-v11-1-abc1234`).
5. Click **Manage Traffic**.
6. Set traffic to **100%** on the previous revision (or split traffic for canary testing) and click **Save**.
7. Rollback is instant (<2 seconds).

#### Option B: Instant Rollback via gcloud CLI
```powershell
# List available revisions
gcloud run revisions list --service hardware-compiler-service --region asia-south1

# Switch 100% of traffic to a previous revision
gcloud run services update-traffic hardware-compiler-service `
  --region asia-south1 `
  --to-revisions hardware-compiler-service-v11-1-abc1234=100
```

