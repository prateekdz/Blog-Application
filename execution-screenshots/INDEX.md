# Execution Screenshot Index

Timestamped captures are preserved under `00-recent-captures/`. Organized copies are stored in the numbered folders below. `original-backup/` contains source/duplicate history and should not be treated as final evidence automatically.

## Organized evidence

| Evidence | Location |
|---|---|
| Recent timestamped captures | `00-recent-captures/` |
| Repository overview / README | `01-repository/` |
| Application | `02-application/` |
| Dockerfiles, Compose, Docker images | `03-docker/` |
| Database SQL/init | `04-database/` |
| AWS/EKS infrastructure | `05-aws-infrastructure/` |
| Terraform | `06-terraform/` |
| Jenkins pipeline source | `07-jenkins/` |
| SonarQube projects and summaries | `08-sonarqube/` |
| Trivy reports | `09-trivy/` |
| Kubernetes/Kustomize/workloads | `10-kubernetes/` |
| Prometheus/Grafana | `11-monitoring/` |
| Application/container logs | `12-logging/` |
| Security/NetworkPolicy | `13-security/` |
| Nexus | `14-nexus/` |
| Public ALB application | `14-final-deployment/` |

## Required 23-item checklist mapping

| # | Required evidence | Status | Available/needed |
|---:|---|---|---|
| 1 | Project structure | PRESENT | `01-repository/01-github-overview.png`, `02-local-readme.png` |
| 2 | Frontend Dockerfile | PRESENT | `03-docker/03-frontend-dockerfile.png` |
| 3 | Backend Dockerfile | PRESENT | `03-docker/01-backend-dockerfile.png` |
| 4 | Docker images | PRESENT | `03-docker/04-docker-images.png` |
| 5 | Docker Compose containers | PRESENT | `03-docker/02-compose-containers.png` |
| 6 | AWS EKS cluster | PRESENT | `05-aws-infrastructure/02-eks-clusters.png`, `03-eks-clusters-detail.png`, `04-eks-cluster-detail.png` |
| 7 | Kubernetes nodes | MISSING | Capture `kubectl get nodes -o wide` |
| 8 | ECR repositories | MISSING | Capture AWS Console or CLI repository/tag output |
| 9 | SonarQube dashboard | PRESENT | `08-sonarqube/02-projects.png`, `03-frontend-summary.png`, `04-backend-summary.png` |
| 10 | Quality Gate result | PRESENT | Sonar summary screenshots show Passed Quality gate (verify final project pages) |
| 11 | Trivy reports | PRESENT | `09-trivy/01-backend-scan.png`, `02-frontend-scan.png` |
| 12 | Jenkins pipeline | PARTIAL | `07-jenkins/01-pipeline-source.png` shows source, but no live build console/stages |
| 13 | Jenkins successful deployment | MISSING | Capture a successful Jenkins build/deploy console |
| 14 | MySQL StatefulSet | MISSING | Capture `kubectl get statefulset/mysql -n blogapp -o wide` and pod |
| 15 | Persistent Volume Claim | MISSING | Capture `kubectl get pvc -n blogapp`/describe |
| 16 | Frontend pods | MISSING | Capture `kubectl get pods -n blogapp` with frontend Ready |
| 17 | Backend pods | MISSING | Capture `kubectl get pods -n blogapp` with backend Ready |
| 18 | Ingress and ALB URL | PRESENT/PARTIAL | `14-final-deployment/18-public-alb-homepage.png`; add ingress ADDRESS and AWS ALB console |
| 19 | Running blog application | PRESENT | `02-application/01-homepage-desktop.png`, `10-local-homepage.png`, public ALB copy |
| 20 | Grafana dashboard | PRESENT | `11-monitoring/` and top-level-organized Grafana captures |
| 21 | Backend logs | PARTIAL | `12-logging/01-backend-container-logs.png`; add Kubernetes backend pod logs |
| 22 | Rolling deployment | MISSING | Capture rollout status and undo/recreate image update |
| 23 | Database persistence test | MISSING | Capture post, MySQL pod deletion/recreation, post still available |

## Missing or weak evidence

1. Kubernetes nodes.
2. ECR repositories/tags.
3. Successful Jenkins build/deployment.
4. MySQL StatefulSet/PVC evidence.
5. Frontend/backend pod evidence.
6. Ingress `ADDRESS` plus AWS ALB evidence.
7. Kubernetes backend logs (or clearly label the Docker/container log capture).
8. Rolling update/rollback.
9. Database persistence after MySQL pod recreation.

Sonar/QG and Trivy screenshots should be rechecked for sensitive URLs/account IDs/tokens and readability. Timestamped files remain under `00-recent-captures/` as provenance; organized copies are submission candidates only after validation.
