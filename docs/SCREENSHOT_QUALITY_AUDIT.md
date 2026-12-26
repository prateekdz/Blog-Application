# Screenshot Quality Audit

Audit date: 2026-12-25

## Scope and method

Reviewed all 31 active PNGs under `execution-screenshots/` and checked them with `npm --prefix scripts run validate`. All images were visually inspected. The validator reported zero integrity, naming, dimension, size, or duplicate-image errors and one expected warning for the unavailable authenticated Grafana dashboard.

Live application/Prometheus screenshots use Playwright and Chrome at 1440×1000, device scale factor 1. Full-page captures include the homepage (1482px), Jenkinsfile (1871px), Trivy backend report (3716px), Prometheus targets (3360px), and NetworkPolicy (1586px). The Docker Desktop screenshot remains at its genuine native 1920×1020 resolution; it was renamed without altering its bytes. Source/configuration and CLI/log output screenshots are genuine browser views of the actual files or command output, not fabricated application/Console interfaces.

The posts API image uses Chrome's native JSON pretty-print control without changing the response. Sign-in and registration screenshots have empty fields. No image pixels were edited. The tracked original, previous final runs, user-provided Docker screenshot, and superseded drafts remain preserved under `execution-screenshots/original-backup/`.

## Visual review

| Area | Review |
|---|---|
| Repository | GitHub overview clearly shows the public `main` branch; local README view is separate because the remote branch predates the current workspace. |
| Application | Homepage, post detail, authentication forms, signed-out gate, API payload, health, readiness, and metrics are legible. The live application is private and captured through a port-forward. |
| Docker | Both Dockerfiles are readable; the native Desktop image clearly shows Compose containers and backend health logs. |
| Database/Terraform/CI/security configuration | Actual `init.sql`, Terraform outputs, Jenkinsfile, SonarQube properties, Kustomize, and NetworkPolicy content is visible. Short source files naturally leave blank browser space. |
| AWS/Kubernetes | CLI reports are readable and identify themselves as CLI output. They show the AWS account/region and ACTIVE cluster/node group, plus Ready nodes, application replicas, MySQL, and a Bound PVC. The AWS image is explicitly not represented as a Console capture. |
| Trivy | Both report tables are legible and show zero HIGH/CRITICAL findings for the scanned local backend/frontend images. The backend report is a tall full-page table. |
| Prometheus | Query and five-series CPU/memory charts are legible. The full-page target list clearly shows backend 2/2 up and Grafana 0/1 up at capture time. |
| Grafana/logging | The retained sign-in image is a genuine earlier blank login page. A separate readable log summary shows SQLite lock/timeouts and authentication failure without secret values. The raw long log screenshot was archived as a draft. |

## Current Grafana finding

At the 13:59–14:06 UTC capture window, Grafana health and login responses were intermittent (HTTP 200, 503, and 500). The Prometheus target capture showed Grafana down. Actual Grafana logs contain `SQLITE_BUSY`/database-locked errors, context deadlines, and handler timeouts. The local password file matches the Kubernetes Secret, but the running Grafana user database rejected it as an invalid password. A later read-only check at 2026-12-25 20:21 +05:30 showed the pod `3/3 Running`, a Service endpoint, and `/login` returning HTTP 200; authentication remains unverified. No reset, pod restart, Helm change, or other cluster modification was made.

## Result

The 31-image set passes the screenshot validator and is suitable as local application, configuration, CLI, and monitoring evidence. It is not complete evidence for authenticated Grafana dashboards, live Jenkins/SonarQube, saved AWS Console pages, public HTTPS/ALB, or CloudWatch logging; these gaps are stated explicitly in `docs/EVIDENCE_INDEX.md`. An actual EKS cluster-list page was visually inspected in the follow-up but no screenshot file was saved. No AWS resources or Kubernetes workloads were changed during capture.
