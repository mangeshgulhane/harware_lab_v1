terraform {
  required_version = ">= 1.5.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
  # Remote backend (optional, configured via -backend-config in CI/CD)
  # backend "gcs" {}
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# 1. Enable required GCP Service APIs
resource "google_project_service" "artifact_registry" {
  service            = "artifactregistry.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "cloud_run" {
  service            = "run.googleapis.com"
  disable_on_destroy = false
}

# 2. Google Artifact Registry Docker Repository (Optional creation if not pre-existing)
resource "google_artifact_registry_repository" "compiler_repo" {
  count                  = var.create_repository ? 1 : 0
  provider               = google
  location               = var.region
  repository_id          = var.repository_name
  description            = "Docker repository for Hardware Lab microservices"
  format                 = "DOCKER"
  cleanup_policy_dry_run = false

  # Delete untagged/dangling manifests older than 1 day
  cleanup_policies {
    id     = "delete-untagged"
    action = "DELETE"
    condition {
      tag_state  = "UNTAGGED"
      older_than = "86400s"
    }
  }

  # Delete older tagged versions past 7 days (overridden by keep-recent-versions)
  cleanup_policies {
    id     = "delete-old-versions"
    action = "DELETE"
    condition {
      tag_state  = "ANY"
      older_than = "604800s"
    }
  }

  # Always retain the 3 most recent container versions
  cleanup_policies {
    id     = "keep-recent-versions"
    action = "KEEP"
    most_recent_versions {
      keep_count = 3
    }
  }

  depends_on = [google_project_service.artifact_registry]
}

# 3. Cloud Run Service (v2) - Optimized for Cost & Scale-to-Zero
resource "google_cloud_run_v2_service" "compiler_service" {
  name     = var.service_name
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    revision = var.revision_name != "" ? var.revision_name : null

    labels = {
      "build-version" = lower("v${var.build_version}")
      "commit-sha"    = lower(substr(var.commit_sha, 0, min(7, length(var.commit_sha))))
    }

    scaling {
      min_instance_count = var.min_instances # 0 = Scale to zero when idle ($0 idle cost)
      max_instance_count = var.max_instances
    }

    containers {
      image = var.container_image != "" ? var.container_image : "${var.region}-docker.pkg.dev/${var.project_id}/${var.repository_name}/${var.service_name}:latest"

      resources {
        limits = {
          cpu    = var.cpu
          memory = var.memory
        }
        cpu_idle          = true # Only pay for CPU when handling an active request
        startup_cpu_boost = true # Accelerate cold-start container initialization
      }

      ports {
        container_port = 8080
      }

      env {
        name  = "COMPILATION_TIMEOUT_SECONDS"
        value = "20"
      }
      env {
        name  = "MAX_CONCURRENT_COMPILATIONS"
        value = "4"
      }
      env {
        name  = "QUEUE_WAIT_TIMEOUT_SECONDS"
        value = "20"
      }
      env {
        name  = "BUILD_VERSION"
        value = "v${var.build_version}"
      }
      env {
        name  = "COMMIT_SHA"
        value = var.commit_sha
      }
    }

    timeout                          = "60s"
    max_instance_request_concurrency = 80
  }

  traffic {
    type    = "TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST"
    percent = 100
  }

  depends_on = [
    google_project_service.cloud_run
  ]
}

# 4. Public Access Binding (Allows web browser to invoke compiler API directly)
resource "google_cloud_run_v2_service_iam_member" "public_access" {
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.compiler_service.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
