# Screenshot Completion Report

Date: 2026-12-25 (follow-up verification at 20:21 +05:30)

## Completed

- Built and visually reviewed a 31-image evidence set across the repository, private EKS application, Docker Compose, database initialization, AWS CLI, Terraform, Jenkins/SonarQube configuration, Trivy, Kubernetes, Prometheus, logs, and NetworkPolicy.
- Captured the live EKS homepage, post detail, sign-in/register pages, API data, backend health/readiness/metrics, Prometheus targets/query, and real application pod CPU/memory graphs with Playwright/Chrome.
- Captured actual local source/configuration files and actual AWS CLI, `kubectl`, Docker, Trivy, and log output. These are clearly distinguished from AWS Console or external-service UI evidence.
- Verified through read-only commands that AWS account `088040913586` in `ap-south-1` has an ACTIVE `blogapp-eks` cluster and default node group. Both nodes were Ready; backend/frontend Deployments were 2/2, MySQL was 1/1, and the 20 GiB PVC was Bound.
- Ran Trivy 0.77.0 against the local Compose images `aws-4-backend:latest` and `aws-4-frontend:latest`; the cached vulnerability database scan reported zero HIGH/CRITICAL findings for both.
- Preserved the user-provided Docker Desktop screenshot byte-for-byte while normalizing its filename. Archived prior final captures, the tracked original, and superseded drafts rather than discarding them.
- `npm --prefix scripts run validate` inspected all 31 active images: zero errors, with one expected warning for the uncaptured authenticated Grafana dashboard.
- A fresh read-only check showed Grafana `3/3 Running`, a Service endpoint, and the login page returning HTTP 200. This confirms availability only; it does not demonstrate a successful login or dashboard.
- No AWS resources, Kubernetes workloads, or persistent data were created, deleted, restarted, scaled, or modified during this evidence work.

## Partial or blocked

- Earlier capture-time checks showed Grafana readiness and Prometheus scrape timeouts, with Grafana `0/1 up` and intermittent 503/500 responses. The latest read-only check instead showed `3/3 Running`, a Service endpoint, and `/login` returning HTTP 200. The authenticated dashboard remains unavailable; an earlier login attempt rejected the stored credential. No reset or rollout was performed.
- Grafana logs show SQLite `database is locked (SQLITE_BUSY)`, context deadlines, and API handler timeouts. The local password file matches the `grafana-admin` Kubernetes Secret, but Grafana's admin user database rejected that password. No credential reset or rollout was performed; a dashboard screenshot is therefore not available.
- `nodeExporter` and `kubeStateMetrics` are disabled, so node CPU/memory and Kubernetes pod status/restart metric evidence is absent. The sampled nodes were at 79% and 96% memory but had no Kubernetes MemoryPressure condition; extra exporters were not enabled.
- Jenkins and SonarQube screenshots show local configuration only. Their external services and pipeline/analysis execution are not verified.
- AWS evidence files remain read-only CLI status, not an AWS Console screenshot. An actual EKS cluster-list page was visually inspected in Chrome and showed `blogapp-eks` Active (Kubernetes 1.37), but no screenshot file was saved. No public HTTPS/ALB screenshot is available because there is no supplied domain and matching validated ACM certificate.
- The final deployed application is represented by the live homepage under `02-application/`; it was captured through a private port-forward, which has since been stopped. There is no public DNS name. Centralized CloudWatch logging is not configured.

See `docs/EVIDENCE_INDEX.md` for the complete image inventory, capture notes, and retained archives.

## Follow-up capture attempt

No new screenshots were saved under `execution-screenshots/15-actual-live-interfaces/`; all six category directories remain empty. The Win+Shift+S shortcut captured VS Code rather than the AWS Console and was rejected. The user reported that a snip was on the clipboard, but the Computer Use engine blocked pasting/saving because no safe foreground keyboard-dispatch path was available, so its contents were not inspected. No invalid image was added. Overall status remains **PARTIAL**, not complete.
