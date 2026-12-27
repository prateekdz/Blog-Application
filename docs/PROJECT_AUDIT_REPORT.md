# Project-04 Repository Audit Report

Validation performed: 2026-12-26

Status meanings:

- **PASS**: repository/configuration was inspected and a local or live check succeeded.
- **PARTIAL**: some implementation exists, but requirements or validation remain incomplete.
- **FAIL**: a reproducible requirement or repository issue was identified.
- **BLOCKED**: external credentials/services or environment access are required.

## Application and source

| Requirement | Current implementation | Status | Evidence/problem | Required fix | Validation |
|---|---|---|---|---|---|
| Frontend application | React/Vite under `frontend/src` | PASS | Vitest tests, lint, build, and coverage pass locally. | Expand coverage beyond routing smoke tests as features grow. | `npm --prefix frontend test -- --coverage`, lint, and build passed. |
| Backend application | Express application under `backend/src` | PASS | Backend lint and 5 Jest tests pass locally. | Maintain tests for auth, CRUD, validation, and database failure cases. | `npm --prefix backend run lint` and `npm --prefix backend run test:ci` passed. |
| Database schema | `database/init.sql` | PARTIAL | SQL creates the database/tables; first-initialization behavior must remain documented. | Verify against live MySQL and document rerun behavior for existing volumes. | Static inspection; live Compose/Kubernetes database operations depend on environment availability. |
| Metrics | `/metrics` implemented with `prom-client` | PARTIAL | Backend source implements `/metrics`; live scrape must be verified per deployment. | Add/verify a backend ServiceMonitor and Prometheus targets. | Static source inspection. |

## Docker

| Requirement | Current implementation | Status | Evidence/problem | Required fix | Validation |
|---|---|---|---|---|---|
| Dockerfiles | `frontend/Dockerfile`, `backend/Dockerfile` | PARTIAL | Multi-stage builds exist; non-root behavior must be confirmed per deployed base image and runtime. | Verify container startup/users and keep credentials out of images. | Dockerfiles inspected. |
| `.dockerignore` | Both application directories contain `.dockerignore` | PASS | Backend/frontend build contexts exclude common local/dependency files. | Keep secrets and generated output excluded. | Files inspected. |
| Docker Compose | Root `docker-compose.yml` | PARTIAL | Compose configuration parses locally, but live all-service health was not verified in this audit. | Run Compose and verify database/application operations. | `docker compose config --quiet` passed. |

## Kubernetes

| Requirement | Current implementation | Status | Evidence/problem | Required fix | Validation |
|---|---|---|---|---|---|
| Namespace and storage | `kubernetes/base/` | PARTIAL | Namespace, storage class, RBAC, service accounts, and policies exist. Live CNI/CSI support must be verified. | Confirm gp3 CSI and NetworkPolicy enforcement. | `kubectl kustomize kubernetes` passed. |
| MySQL StatefulSet | `kubernetes/mysql/statefulset.yaml` | PARTIAL | StatefulSet/PVC/service manifests exist. Live persistence/first-init behavior must be revalidated. | Verify PVC Bound, pod healthy, init only on new volume, and backup/recovery procedure. | Static/Kustomize validation only in this audit. |
| Backend/frontend Deployments | `kubernetes/backend/`, `kubernetes/frontend/` | PARTIAL | Deployments, services, HPAs, probes, resources, and dedicated service accounts exist. | Confirm live rollouts and actual HPA Metrics API. | Static/Kustomize validation only. |
| Ingress | `kubernetes/ingress/ingress.yaml` | PARTIAL | ALB ingress manifest exists. Public DNS/HTTPS/domain evidence is not repository-verifiable. | Configure domain/ACM/HTTPS or document HTTP blocker. | Static validation only. |
| NetworkPolicies | `kubernetes/base/networkpolicy.yaml` | PARTIAL | Policies exist but enforcement depends on CNI/controller. | Enable/verify the cluster network-policy implementation and test traffic. | Static/Kustomize validation only. |

## CI/CD

| Requirement | Current implementation | Status | Evidence/problem | Required fix | Validation |
|---|---|---|---|---|---|
| Jenkins pipeline | Root `Jenkinsfile` | PARTIAL | Pipeline is comprehensive but external Jenkins/GitHub/SonarQube/Trivy execution is not repository-verifiable. Cluster name/account values must match the target. | Configure Jenkins tools, credentials, IAM/EKS authorization, GitHub webhook, and successful quality gate. | Static inspection. |
| GitHub Actions | No `.github/workflows` directory found | FAIL/PARTIAL | GitHub Actions is optional if Jenkins is the CI/CD implementation. | If Jenkins is the selected CI/CD system, document this as not required. Otherwise add workflows. | Repository search. |
| SonarQube | `sonar.frontend.properties`, `sonar.backend.properties` | PARTIAL | Separate project configurations exist and Jenkins invokes both; live server/Quality Gate execution remains external. | Configure server credentials and verify test/LCOV ingestion on both projects. | Static and local coverage validation. |
| Trivy gates | Jenkinsfile and reports exist | PARTIAL | Gate is configured, but report findings are environment/database dependent and can change. | Keep gate enabled and remediate or explicitly document accepted findings. | Historical local report assets; live Jenkins result unavailable. |
| Quality Gate failure behavior | Jenkins `waitForQualityGate abortPipeline: true` | PASS | Pipeline aborts on Quality Gate failure where Jenkins integration is correctly configured. | Verify webhook and SonarQube server settings live. | Static inspection. |

## AWS and external infrastructure

| Requirement | Current implementation | Status | Evidence/problem | Required fix | Validation |
|---|---|---|---|---|---|
| Terraform EKS/ECR | `terraform/` | PARTIAL | Infrastructure code/state exists; current AWS live state and cluster name must be verified independently. | Run AWS account/region/state review and approved plan/apply. | Not verified in this audit. |
| ECR | Repository/ECR references in pipeline/manifests | PARTIAL | ECR repositories/images may exist, but live account/repository/tag state can change. | Verify repositories/tags and least-privilege Jenkins role. | Not verified in this audit. |
| Jenkins EC2 and webhook | External Jenkins EC2 | BLOCKED | Public SSH/web access and Jenkins console are outside repository and local tool access. | Configure restricted SG, tools, IAM role, GitHub webhook, and Jenkins credentials. | External environment unavailable. |
| Public application URL | ALB/Ingress manifest | BLOCKED | Live DNS/domain/TLS status cannot be proven from repository alone. | Document verified URL or explicitly mark private/local. | External AWS DNS/load balancer not verified in this audit. |

## Monitoring and logging

| Requirement | Current implementation | Status | Evidence/problem | Required fix | Validation |
|---|---|---|---|---|---|
| Prometheus/Grafana | Monitoring Helm assets/scripts/docs | PARTIAL | Prometheus/Grafana Helm stack may exist, but live pod/dashboard status is external. | Verify pods, targets, datasource, and application dashboard. | Static inspection. |
| Backend metrics | `/metrics` endpoint | PARTIAL | Source exists; live scrape/ServiceMonitor requires verification. | Add backend ServiceMonitor or verify Prometheus scrape config. | Static inspection. |
| Kubernetes logs | Standard pod log commands/docs | PARTIAL | Basic logs are accessible if cluster access exists. Centralized logging is optional/additional. | Capture log evidence or deploy Fluent Bit/CloudWatch/OpenSearch. | External cluster unavailable. |

## Submission and repository hygiene

| Requirement | Current implementation | Status | Evidence/problem | Required fix | Validation |
|---|---|---|---|---|---|
| README | Root `README.md` | PARTIAL | README now covers major sections/checklist, but checklist items are unchecked and screenshots/application URL need genuine evidence. | Populate verified evidence and remove unsupported claims. | Static inspection. |
| Execution screenshots | `execution-screenshots/` exists | PARTIAL | Directory and numerous captures exist; filenames/content validity must be manually audited. | Remove invalid/loading/placeholder captures and name genuine evidence consistently. | Directory exists; content audit is manual. |
| Secrets hygiene | `.env` ignored; secret YAML removed | PARTIAL | Committed mysql Secret has been removed; `kubernetes/secrets.example.yaml` is the non-applied template and live secrets must be created out-of-band or via External Secrets. | Run secret scan and review git history/staged files. | Static `.gitignore`/repository inspection. |

## Live environment verification (2026-12-27)

- Frontend Vitest tests pass: 1 suite, 2 tests.
- AWS CLI authentication works in account `035261964240`.
- `blogapp-eks` exists in `ap-south-1` and AWS reports `ACTIVE` (Kubernetes 1.37).
- The repository/previous evidence references account `088040913586` and inconsistent cluster names; these values must not be assumed to belong to the active AWS identity.
- The refreshed kubeconfig endpoint is current, but `kubectl get nodes` fails because the active AWS identity is not authorized by the cluster (`the server has asked for the client to provide credentials`).
- Jenkins EC2 SSH access could not be verified: port 22 to `3.110.54.129` timed out and no usable key/SSM session was available.
- Live Jenkins/EKS deployment, ECR push, ALB, persistence, rolling update, and monitoring evidence remain BLOCKED/NOT VERIFIED.

## Priority fixes

1. Expand frontend testing beyond routing smoke tests.
2. Decide and document the actual EKS cluster name (`blogapp-eks` vs `blogapp-eks-cluster`) and Jenkins variable.
3. Verify MySQL live initialization, persistence, TLS/authentication, and backup/recovery.
4. Confirm Kustomize resources against the live cluster and CNI/CSI/network-policy support.
5. Create or verify backend/frontend ServiceMonitors and Grafana application dashboards.
6. Configure Jenkins credentials/tools/IAM/EKS authorization and perform a real webhook/build.
7. Verify SonarQube frontend/backend projects and test/coverage ingestion on the live server.
8. Review Git history/staged files for secrets and remove/rotate exposed tokens.
9. Replace unchecked checklist claims with evidence only after live validation.
