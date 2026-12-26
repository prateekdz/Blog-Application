# Implementation Progress

Updated: 2026-12-25 20:21 +05:30

## Verified locally

- Frontend lint and production build pass.
- Backend lint and all five Jest/Supertest tests pass.
- Hardened frontend and backend images build and run non-root in Docker Compose.
- MySQL, backend, and frontend containers report healthy; frontend and API health endpoints respond successfully.
- A fresh Trivy 0.77.0 scan of the local Compose images (`aws-4-backend:latest` and `aws-4-frontend:latest`) reported zero HIGH/CRITICAL findings using the cached vulnerability database.
- Kubernetes manifests render with Kustomize; Terraform formats and validates.
- A genuine frontend screenshot is stored in `execution-screenshots/`; a live EKS frontend view was captured through the private port-forward. The temporary forwarder was stopped after capture; workloads remain running.

## AWS status

- The `project04` CLI profile is valid for account `088040913586` in `ap-south-1`; EKS `blogapp-eks` is ACTIVE with two Ready `t3.small` nodes.
- The VPC, EKS cluster, node group, IAM roles, ECR repositories, EBS CSI add-on/IRSA, and AWS Load Balancer Controller/IRSA are present and running.
- Both immutable ECR images are published under `project04-20261225T112230Z-fix2`: backend `sha256:7d30eb47df1b7644a71fe8e12264e381bfe3e3ef0b1cfa75b4badfa7e64487bb`; frontend `sha256:1619062998892c78733c15eb2de217573d85464e9a0e5dfd3204475921bb5139`.
- Backend and frontend Deployments are each Ready at two replicas. MySQL is Ready and its encrypted 20 GiB gp3 PVC is Bound.
- Backend-to-MySQL TLS is enabled using the database CA and a pinned server-certificate fingerprint; `/readyz` returns 200 and `/api/posts` returns initialized records.
- Restarted the MySQL StatefulSet pod and verified the same four seeded post IDs remained available afterward.
- Application request/error logs are emitted to container stdout; Helmet, rate limiting, network policies, non-root/read-only containers, and externally stored Kubernetes Secrets are configured. Centralized CloudWatch log shipping is not configured.
- Jenkins/SonarQube configuration now includes a project key, source/test/coverage paths, AWS account verification, main-branch/manual deployment approval, and an early Kubernetes-secret check. Execution still requires the external Jenkins/SonarQube services and their configured agent, credentials, and webhook.
- Metrics Server and HPA metrics are working. Prometheus reports both backend targets up and has five application pod CPU/memory series. Earlier capture-time checks showed Grafana readiness and scrape timeouts with the target at 0/1 up. The latest read-only check at 2026-12-25 20:21 +05:30 showed the pod `3/3 Running`, a Service endpoint at `10.20.10.98:3000`, and `/login` returning HTTP 200. This verifies availability only; an earlier login attempt rejected the stored credential. Logs confirm SQLite `SQLITE_BUSY`/database-locked errors and API timeouts.
- The local Grafana password file matches the `grafana-admin` Kubernetes Secret, but the running Grafana user database rejected that password. No reset, pod restart, Helm change, or other cluster modification was made. `nodeExporter` and `kubeStateMetrics` remain disabled; node and Kubernetes pod status/restart metrics are absent.
- The application was reachable through a temporary local Kubernetes port-forward during capture; that helper has since been stopped. At the user's request it remains private; there is no public Ingress/ALB because they do not have a domain or matching validated ACM certificate.

## Remaining external work

- Provide a domain and matching validated ACM certificate ARN before applying the HTTPS-only Ingress; then validate DNS, ALB targets, and public HTTPS.
- Run Jenkins/SonarQube quality gates against configured external services. Jenkins should use an IAM role or federation rather than long-lived AWS keys.
- If centralized logging is required, approve/configure a CloudWatch log destination and its ongoing ingestion/retention costs.
- If Grafana admin recovery is needed, obtain explicit approval before any credential reset or rollout. An earlier login attempt rejected the stored credential; the latest login-page check returned HTTP 200 but authentication was not retried. Exporter enablement remains deferred because one sampled node was at 96% memory.

The EKS control plane, nodes, NAT Gateway, 20 GiB EBS volume, and any installed AWS resources continue to incur charges. Do not destroy them without explicit approval.

## Screenshot evidence update

- Captured and visually reviewed 31 images across the repository, private EKS application, Docker, database, AWS CLI, Terraform, CI configuration, Trivy, Kubernetes, Prometheus, logs, and security policy.
- `npm --prefix scripts run validate` inspected all 31 images with zero errors and one expected warning for the uncaptured authenticated Grafana dashboard. The Docker Desktop screenshot remains at native 1920×1020; the validator has a specific exception for it.
- Preserved prior final captures, the original 1076×2173 screenshot, the user-supplied Docker Desktop image, and superseded drafts under `execution-screenshots/original-backup/`.
- The Prometheus target capture shows backend 2/2 up and Grafana 0/1 up at that earlier capture time. Backend health/readiness/metrics returned HTTP 200. The later Grafana login endpoint returned HTTP 200, but no authenticated dashboard was obtained.
- AWS CLI evidence remains available. The real EKS Console cluster-list page was opened and visually inspected, showing `blogapp-eks` Active at Kubernetes 1.37, but no screenshot file was saved. Jenkins/SonarQube live UIs, authenticated Grafana dashboards, public HTTPS/ALB, and CloudWatch logging remain absent.
- Follow-up screenshot capture did not add files under `execution-screenshots/15-actual-live-interfaces/`. The Windows shortcut captured VS Code instead of the Console page; the user reported a snip on the clipboard, but the Computer Use engine blocked pasting/saving because no safe foreground keyboard-dispatch path was available, so its contents were not inspected. The wrong-app image was rejected.
- Detailed findings and inventory are in `docs/SCREENSHOT_QUALITY_AUDIT.md`, `docs/SCREENSHOT_QUALITY_REPORT.md`, `docs/SCREENSHOT_COMPLETION_REPORT.md`, and `docs/EVIDENCE_INDEX.md`.
