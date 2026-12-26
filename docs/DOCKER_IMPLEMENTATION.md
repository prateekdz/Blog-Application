# Docker Implementation

Production Dockerfiles use multi-stage Node 22 Alpine builds, runtime-only backend dependencies, a non-root backend user, nginx-unprivileged for the frontend, and container health checks. The frontend nginx configuration is a server snippet loaded from the image's `conf.d` directory.

Docker Compose provides MySQL persistence, health-gated startup, backend readiness, frontend nginx routing, and an internal network. The backend uses the MySQL-generated CA and pinned server certificate for TLS; only those certificate files are mounted read-only from the database volume. The backend has a `backend-service` network alias so the same Nginx upstream works in Compose and Kubernetes. The frontend, backend, and MySQL host ports bind to loopback only. Earlier build and Trivy results apply to the previous Chainguard-based images, not these updated Dockerfiles.

The same application images are published in ECR and are running in EKS.
