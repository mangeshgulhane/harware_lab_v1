output "service_url" {
  description = "Public URL of the deployed Cloud Run compiler service"
  value       = google_cloud_run_v2_service.compiler_service.uri
}

output "artifact_registry_repo" {
  description = "Docker repository URI in Google Artifact Registry"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${var.repository_name}"
}

output "service_name" {
  description = "Cloud Run service name"
  value       = google_cloud_run_v2_service.compiler_service.name
}

output "latest_revision" {
  description = "Latest ready revision name"
  value       = google_cloud_run_v2_service.compiler_service.latest_ready_revision
}

output "build_version" {
  description = "Deployed build version tag"
  value       = var.build_version
}

