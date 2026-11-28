variable "project_id" {
  description = "Google Cloud Project ID"
  type        = string
}

variable "region" {
  description = "GCP deployment region"
  type        = string
  default     = "asia-south1" # Mumbai (lowest latency for India)
}

variable "service_name" {
  description = "Cloud Run service name"
  type        = string
  default     = "hardware-compiler-service"
}

variable "repository_name" {
  description = "Artifact Registry Docker repository name"
  type        = string
  default     = "hardware-lab-images"
}

variable "create_repository" {
  description = "Whether Terraform should manage the Artifact Registry repository"
  type        = bool
  default     = true
}

variable "container_image" {
  description = "Fully qualified Docker image URI (optional, defaults to latest tag in Artifact Registry)"
  type        = string
  default     = ""
}

variable "min_instances" {
  description = "Minimum number of container instances (0 for scale-to-zero)"
  type        = number
  default     = 0
}

variable "max_instances" {
  description = "Maximum number of container instances during high load"
  type        = number
  default     = 10
}

variable "cpu" {
  description = "vCPU allocation per container"
  type        = string
  default     = "1"
}

variable "memory" {
  description = "Memory allocation per container"
  type        = string
  default     = "1Gi"
}
