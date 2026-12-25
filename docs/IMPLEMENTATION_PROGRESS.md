# Implementation Progress

Updated: 2026-12-25

## Completed

- Cloned the source repository into the workspace.
- Audited the application stack and database schema.
- Added frontend and backend lint/build/test configuration.
- Added five passing backend API tests.
- Created production Dockerfiles and Docker Compose.
- Created Terraform files for VPC, EKS, IAM, security groups, and ECR.
- Created Kubernetes namespace, workloads, services, ingress, HPA, network policy, storage, and security settings.
- Created Jenkins declarative pipeline.
- Created SonarQube project configuration.
- Created Prometheus ServiceMonitor manifest.
- Added repository secret hygiene rules.
- Terraform files formatted and validated successfully.
- Backend lint passed and all 5 Jest/Supertest tests passed.
- Frontend production build passed.
- Kubernetes manifests rendered successfully with `kubectl kustomize`.
- Docker Compose stack built and running with MySQL, backend, and frontend.
- Database persistence verified after recreating the MySQL container.
- Frontend screenshot captured from the live application.
- Trivy and vulnerability remediation workflow executed.
- Final local Trivy reports generated: frontend 3 CRITICAL/100 HIGH; backend 1 CRITICAL/34 HIGH.
- AWS profile `project04` authenticated; Terraform plan showed no changes.
- EKS cluster `blogapp-eks` exists in `ap-south-1`; two worker nodes were Ready.
- Both immutable commit-SHA images were pushed to ECR and pulled by the EKS nodes.
- EBS CSI add-on was installed with an IRSA role; a 20Gi gp3 PVC was successfully provisioned and bound.
- Kubernetes namespace, services, Deployments, StatefulSet, HPA, Ingress, and NetworkPolicies were applied.

## Pending / blocked

- Docker image build and Compose integration: blocked until Docker Desktop is running and responsive.
- Current cluster inspection and rollout repair: blocked by expired AWS temporary session and NXDOMAIN for the EKS API hostname.
- Application deployment is not healthy: frontend pods entered CrashLoopBackOff; backend readiness returned 503 while MySQL was pending startup/image pull.
- HPA metrics are unavailable (`pods.metrics.k8s.io` not found).
- Ingress has no address; AWS Load Balancer Controller is not installed.
- SonarQube and Jenkins remote execution: requires externally configured servers and credentials.
- Prometheus/Grafana are not installed on EKS.
- Genuine EKS dashboard and monitoring evidence remains pending.

## Failed checks

- Initial AWS `sts get-caller-identity`: `SignatureDoesNotMatch`.
- Terraform plan attempt: AWS STS returned `SignatureDoesNotMatch` for active access key `AKIARI75FXKZGTJ6GN3Z`.
- Windows time service is stopped; this can affect AWS request signing, but credentials must first be replaced with a valid matching key pair.
- Later `project04` session expired; AWS calls now return `InvalidClientTokenId`.
- EKS API hostname currently returns DNS `NXDOMAIN` from this workstation.
- Initial Docker validation: Docker daemon unavailable.
- Initial backend `npm ci`: missing lockfile; resolved with `npm install`, and a lockfile was generated.
- Initial frontend lint: missing ESLint configuration; configuration was added.
- Initial Kubernetes server-side dry-run: no Kubernetes API server reachable.

## Next execution step

1. Renew the short-lived `project04` CLI session.
2. Verify `aws sts get-caller-identity --profile project04`.
3. Restore EKS API DNS/network access and inspect pod logs/events.
4. Fix MySQL/frontend readiness, install metrics-server and AWS Load Balancer Controller.
5. Verify rollout, ingress, database persistence, and public application URL.
