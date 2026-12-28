# Evidence Index

Updated: 2026-12-25 20:21 +05:30 (follow-up live-interface verification)

## Capture scope

The current active evidence folder contains 56 images; 31 images under `execution-screenshots/original-backup/` remain unchanged. The historical 31-image review below describes the earlier capture batch; later images have not all been visually re-reviewed. Five restored screenshots in `16-additional-evidence/` show an external BlogReact repository/README or application error/sign-in states and are retained for review rather than presented as proof of the current repository or a successful deployment. Live application and Prometheus pages in the earlier batch were captured with Playwright/Chrome at 1440×1000 through local port-forwards to EKS; those temporary helpers were stopped after capture, without changing workloads. Source/configuration and CLI-report images are genuine Chrome views of the corresponding local files or actual command output; they are not AWS Console screenshots. The provided Docker Desktop image is kept at its native 1920×1020 resolution.

The 31 earlier images have a recorded batch capture window, not per-file capture timestamps. File modification times may reflect copies or renames and are not treated as capture times.

| Evidence | Image | Notes |
|---|---|---|
| Public GitHub repository overview | [01-github-repository-overview.png](../execution-screenshots/01-repository/01-github-repository-overview.png) | Remote `main` view; it predates the current local worktree. |
| Deployed application homepage | [01-homepage-desktop.png](../execution-screenshots/02-application/01-homepage-desktop.png) | Live private EKS application via port-forward; full-page, 1440×1482. |
| Deployed blog detail | [02-blog-details-full-page.png](../execution-screenshots/02-application/02-blog-details-full-page.png) | Live post detail and signed-out comments state. |
| Sign-in and registration | [03-sign-in-desktop.png](../execution-screenshots/02-application/03-sign-in-desktop.png), [04-register-desktop.png](../execution-screenshots/02-application/04-register-desktop.png) | Empty fields; no credentials entered. |
| Signed-out new-post gate | [05-new-post-auth-gate.png](../execution-screenshots/02-application/05-new-post-auth-gate.png) | Actual authorization gate. |
| Posts API | [06-posts-api-json.png](../execution-screenshots/02-application/06-posts-api-json.png) | Live API response; Chrome native JSON pretty-print. |
| Backend health, readiness, metrics | [07-backend-health.png](../execution-screenshots/02-application/07-backend-health.png), [08-backend-readiness.png](../execution-screenshots/02-application/08-backend-readiness.png), [09-backend-metrics.png](../execution-screenshots/02-application/09-backend-metrics.png) | Health/readiness returned HTTP 200; metrics are from the deployed backend. |
| Dockerfiles and Compose runtime | [01-backend-dockerfile.png](../execution-screenshots/03-docker/01-backend-dockerfile.png), [02-compose-containers.png](../execution-screenshots/03-docker/02-compose-containers.png), [03-frontend-dockerfile.png](../execution-screenshots/03-docker/03-frontend-dockerfile.png) | The Docker Desktop capture shows the actual running Compose containers and backend health logs. It was renamed without changing its bytes and is preserved in `original-backup/user-supplied/`. |
| Database initialization | [01-database-init-sql.png](../execution-screenshots/04-database/01-database-init-sql.png) | Browser view of `database/init.sql`, including schema and seed statements. |
| AWS infrastructure status | [01-aws-cli-status.png](../execution-screenshots/05-aws-infrastructure/01-aws-cli-status.png) | Read-only AWS CLI evidence: account `088040913586`, `ap-south-1`, EKS cluster and node group ACTIVE, two ECR repositories. **Not an AWS Console screenshot.** |
| Terraform outputs | [01-terraform-outputs.png](../execution-screenshots/06-terraform/01-terraform-outputs.png) | Browser view of the local Terraform outputs. |
| Jenkins pipeline configuration | [01-pipeline-source.png](../execution-screenshots/07-jenkins/01-pipeline-source.png) | Actual local `Jenkinsfile`; no live Jenkins UI or pipeline execution is represented. |
| SonarQube project configuration | [01-project-settings.png](../execution-screenshots/08-sonarqube/01-project-settings.png) | Actual local properties file; no live SonarQube UI or analysis is represented. |
| Trivy backend image scan | [01-trivy-backend-scan.png](../execution-screenshots/09-trivy/01-trivy-backend-scan.png) | Trivy 0.77.0, cached database, local `aws-4-backend:latest`; zero HIGH/CRITICAL findings. |
| Trivy frontend image scan | [02-trivy-frontend-scan.png](../execution-screenshots/09-trivy/02-trivy-frontend-scan.png) | Trivy 0.77.0, cached database, local `aws-4-frontend:latest`; zero HIGH/CRITICAL findings. |
| Kubernetes manifests and live workloads | [01-kubernetes-kustomization.png](../execution-screenshots/10-kubernetes/01-kubernetes-kustomization.png), [02-eks-workloads.png](../execution-screenshots/10-kubernetes/02-eks-workloads.png) | Read-only EKS output: both nodes Ready; backend/frontend 2/2, MySQL 1/1, encrypted 20 GiB PVC Bound. |
| Prometheus target health | [01-prometheus-targets.png](../execution-screenshots/11-monitoring/01-prometheus-targets.png) | Capture shows backend targets 2/2 up and Grafana 0/1 up; Grafana scrape timed out. |
| Prometheus backend query | [02-prometheus-up-query.png](../execution-screenshots/11-monitoring/02-prometheus-up-query.png) | `up{job="backend"}` returns two series at 1. |
| Grafana sign-in page | [03-grafana-login.png](../execution-screenshots/11-monitoring/03-grafana-login.png) | Genuine blank login page from 12:54 UTC; the later login attempt did not establish a session. |
| Prometheus application CPU and memory | [05-prometheus-pod-cpu.png](../execution-screenshots/11-monitoring/05-prometheus-pod-cpu.png), [06-prometheus-pod-memory.png](../execution-screenshots/11-monitoring/06-prometheus-pod-memory.png) | Live queries show five application pod series. |
| Container and Grafana logs | [01-logging-backend-container-logs.png](../execution-screenshots/12-logging/01-logging-backend-container-logs.png), [02-logging-grafana-diagnostic-summary.png](../execution-screenshots/12-logging/02-logging-grafana-diagnostic-summary.png) | Backend logs show health checks. Grafana summary is derived from actual logs; raw output is retained as `grafana-diagnostic-excerpt.txt`. |
| Kubernetes network policy | [01-security-network-policy.png](../execution-screenshots/13-security/01-security-network-policy.png) | Browser view of the checked-in NetworkPolicy manifest. |
| Final deployment | See [01-homepage-desktop.png](../execution-screenshots/02-application/01-homepage-desktop.png) | The deployed application is private and reached through a port-forward; no separate public endpoint exists. |

## Monitoring findings and evidence gaps

- Earlier capture-time checks showed Grafana readiness timeouts and a `0/1 up` Prometheus target; API/login calls intermittently returned 503/500. The latest read-only check at 2026-12-25 20:21 +05:30 showed Grafana `3/3 Running`, a Service endpoint at `10.20.10.98:3000`, and the local `/login` endpoint returning HTTP 200. This verifies page availability, not successful authentication.
- Grafana logs confirm SQLite `database is locked (SQLITE_BUSY)`, context deadlines, and API handler timeouts. The stored local password matches the `grafana-admin` Kubernetes Secret, but Grafana's admin user database rejected that password. No password value is included in evidence. No reset or rollout was performed.
- The authenticated Grafana dashboard is not captured. `nodeExporter` and `kubeStateMetrics` are disabled, so node CPU/memory and Kubernetes pod status/restart metrics are absent. The two nodes were at 79% and 96% memory in the sampled `kubectl top nodes` output, while Kubernetes reported no MemoryPressure condition; exporters were not enabled.
- Jenkins and SonarQube are represented by configuration files only; their external services were not available for UI or execution evidence.
- AWS evidence files are read-only CLI status; no AWS Console screenshot file was saved. A live EKS Console page was visually inspected in this follow-up, as recorded below. Public HTTPS/ALB evidence is unavailable because no domain and matching validated ACM certificate were provided.
- Centralized CloudWatch logging is not configured. The Docker Desktop/log captures are local, not CloudWatch evidence.

## Actual live-interface follow-up

No new image file was saved under `execution-screenshots/15-actual-live-interfaces/`; its six category directories remain empty. A real authenticated AWS Console EKS cluster-list page was rendered and visually inspected in Chrome at approximately 2026-12-25 20:21 +05:30. It showed account `0880-4091-3586`, region Asia Pacific (Mumbai), cluster `blogapp-eks` Active, and Kubernetes 1.37. The image was available only in the UI observation and was not saved as a deliverable.

| Application/page | Screenshot filename and time | What was verified | Status and visual inspection |
|---|---|---|---|
| Grafana login | Existing [03-grafana-login.png](../execution-screenshots/11-monitoring/03-grafana-login.png), previously recorded at 12:54 UTC | Genuine Grafana login page; current local login endpoint returns HTTP 200 | PARTIAL: earlier image is genuine and was visually reviewed, but no fresh image was saved in the requested directory. |
| Grafana authenticated homepage/dashboard | None | Current pod is 3/3 Running and login page is reachable; prior login attempt rejected the stored credential | BLOCKED: authenticated view was not obtained; no password reset was performed. |
| AWS Console — EKS cluster list | None; page observed at approximately 20:21 +05:30 | Actual Console showed `blogapp-eks` Active, Kubernetes 1.37, in `ap-south-1` | PARTIAL: real page was visually inspected, but the capture was not saved to the evidence directory. |
| AWS Console — node groups, ECR, VPC, subnets, security groups, load balancers, RDS, EBS | None | No corresponding Console pages were captured in this follow-up | MISSING: these specific Console views were not inspected/captured. |
| Jenkins | None | No running Jenkins UI or service endpoint was available in the earlier read-only checks | BLOCKED: external service access is unavailable. |
| SonarQube | None | No running SonarQube UI or service endpoint was available in the earlier read-only checks | BLOCKED: external service access is unavailable. |
| Public application over HTTPS | None | The application has only been represented by private/local-port-forward evidence; no public ALB/DNS endpoint was found | BLOCKED: no public endpoint, controlled domain, or matching validated certificate is available. |
| CloudWatch logs | None | Earlier checks found no configured application log group; EKS control-plane logging was disabled | BLOCKED: centralized log destination and corresponding Console views are unavailable. |

The Win+Shift+S capture attempt produced a screenshot of VS Code, not the AWS Console, and was rejected. A subsequent user-provided snip could not be pasted/saved because the Computer Use engine reported that no safe foreground keyboard dispatch path was available. Neither image was accepted as AWS evidence. No screenshot was fabricated or copied from terminal output.

## Preservation and validation

- The original tracked frontend screenshot, prior final runs, user-provided Docker Desktop screenshot, and superseded drafts remain under `execution-screenshots/original-backup/`.
- `npm --prefix scripts run validate` inspected all 56 active images: zero errors and two warnings (authenticated Grafana dashboard unavailable; one unusually tall capture). No live capture helpers or services were started for this cleanup.
- Repeatable live capture and image validation are in `scripts/capture-evidence.mjs` and `scripts/validate-evidence.mjs`.
- This file is the maintained evidence index and records the remaining gaps in
  the captured evidence.
