# Final Validation Status

## Passed

- Frontend lint and Vite production build.
- Backend lint and all five Jest/Supertest tests.
- Docker Compose configuration, container health checks, frontend HTTP response, and backend `/healthz`.
- Fresh Trivy 0.77.0 scan of local Compose images `aws-4-backend:latest` and `aws-4-frontend:latest`: zero HIGH/CRITICAL findings using the cached vulnerability database.
- `terraform fmt`, `terraform init`, and `terraform validate`.
- Terraform EBS CSI update: four resources added, zero changed, zero destroyed.
- AWS profile `project04` resolves to account `088040913586`; EKS control plane ACTIVE, both worker nodes Ready, EBS CSI add-on and AWS Load Balancer Controller Running.
- Both ECR image tags verified: `project04-20261225T112230Z-fix2` (backend `sha256:7d30eb47df1b7644a71fe8e12264e381bfe3e3ef0b1cfa75b4badfa7e64487bb`; frontend `sha256:1619062998892c78733c15eb2de217573d85464e9a0e5dfd3204475921bb5139`).
- EKS backend and frontend rollouts Ready at two replicas; MySQL Ready; encrypted 20 GiB gp3 PVC Bound.
- Backend database TLS/readiness (`/readyz` 200), application posts API (`/api/posts` 200), and metrics endpoint verified against the deployed backend.
- MySQL StatefulSet pod restart completed; all four initialized post IDs persisted on the same Bound EBS volume.
- Metrics Server and both HPAs return CPU metrics; Prometheus backend scrape targets are 2/2 up, and five application pod CPU/memory series are available.
- Kubernetes Kustomize rendering and Git whitespace checks.
- Screenshot validator inspected all 31 active images with zero integrity/dimension errors; the authenticated Grafana dashboard is the sole warning.
- Live EKS frontend returned HTTP 200 through a temporary private port-forward; genuine browser evidence was captured. The helper has since been stopped, and the EKS workloads remain running.
- Read-only AWS/EKS evidence capture confirmed account `088040913586`, region `ap-south-1`, cluster and default node group ACTIVE, both nodes Ready, backend/frontend 2/2, MySQL 1/1, and the 20 GiB PVC Bound.

## Remaining / blocked

- Current Dockerfiles use Node 22 Alpine and nginx-unprivileged; image rebuilds are blocked because Docker Hub's HTTPS token request receives an HTTP response through the current Docker Desktop/network proxy. Earlier Chainguard image-build and scan results do not validate these Dockerfiles.
- Earlier capture-time checks showed readiness and Prometheus scrape timeouts, with the Grafana target at 0/1 up and intermittent 503/500 responses. The latest read-only check at 2026-12-25 20:21 +05:30 showed Grafana `3/3 Running`, a Service endpoint at `10.20.10.98:3000`, and `/login` returning HTTP 200. This verifies availability only; the earlier login attempt rejected the stored credential. Logs from the earlier incident show SQLite `SQLITE_BUSY`/database-locked errors, context deadlines, and handler timeouts.
- The locally stored Grafana password matches the `grafana-admin` Kubernetes Secret, but the running Grafana user database rejected it. No password reset, pod restart, Helm change, or other cluster modification was performed. Authenticated Grafana dashboard evidence remains unavailable pending an approved recovery.
- Node exporter and kube-state-metrics remain disabled; node CPU/memory and pod status/restart metric series are unavailable. The sampled nodes were at 79% and 96% memory without a Kubernetes MemoryPressure condition, so additional exporters were not enabled.
- No domain or matching validated ACM certificate was provided; public HTTPS ingress/ALB remains unconfigured and the app is private behind a port-forward.
- Jenkins/SonarQube quality-gate execution is not verified because those external services/agents are not configured in this environment.
- Application logs reach container stdout and are available with `kubectl logs`; centralized CloudWatch log shipping is not configured.
- No AWS Console screenshot file was saved; the actual EKS cluster-list page was visually inspected in Chrome and showed `blogapp-eks` Active at Kubernetes 1.37. The saved AWS evidence remains read-only CLI output.

No AWS resources or Kubernetes workloads were modified during this evidence capture. The application/Prometheus capture helpers were stopped; the Grafana Service port-forward on local port 4301 remained active for the 20:21 +05:30 login-page check. The complete image inventory and archived originals are in `docs/EVIDENCE_INDEX.md`.
