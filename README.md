# Production Blog Application on Amazon EKS

A three-tier blog application with React/Vite frontend, Node.js/Express backend, and MySQL.

## Project overview

The repository contains local Docker Compose configuration, Kubernetes manifests, Terraform infrastructure code, Jenkins CI/CD configuration, SonarQube configuration, Trivy scanning assets, and monitoring configuration.

## Architecture

```mermaid
flowchart LR
  U[User] --> I[Ingress / ALB]
  I --> F[Frontend nginx]
  F --> B[Backend API]
  B --> M[(MySQL StatefulSet)]
  P[Prometheus] --> G[Grafana]
  P --> B
```

The repository's Nginx configuration proxies `/api/` to the backend service.

## Technologies

- React 18 and Vite
- Node.js, Express, and mysql2
- MySQL 8.4
- Docker and Docker Compose
- Kubernetes and Amazon EKS
- Amazon ECR
- Terraform
- Jenkins
- SonarQube
- Trivy
- Prometheus and Grafana
- Nexus Repository (optional/local demonstration)

## Prerequisites

- Git
- Docker Desktop
- Node.js and npm
- AWS CLI and credentials
- kubectl
- Terraform
- Jenkins agent tools: Git, Node.js, Docker, AWS CLI, kubectl, Trivy, and SonarScanner
- An AWS account and access to EKS/ECR

## Local application setup

Create the root `.env` from `.env.example` and replace placeholders. Do not commit `.env`.

```powershell
Copy-Item .env.example .env
docker compose config --quiet
docker compose up -d --build
```

Frontend: `http://localhost:3000`

Backend: `http://localhost:5000`

## Docker implementation

Dockerfiles are in `frontend/` and `backend/`. Docker Compose defines MySQL, backend, and frontend services.

```powershell
docker compose build
docker compose ps
docker compose logs backend
```

Production containers should remain non-root where supported. Run image security scans in Jenkins or locally; vulnerable findings must be remediated or explicitly risk-accepted.

## AWS EKS infrastructure

The Terraform configuration is in `terraform/`. The Kubernetes manifests are under `kubernetes/`.

The cluster name is not consistently represented in historical scripts and documentation. Before deployment or Jenkins configuration, verify the intended cluster:

```powershell
aws eks list-clusters --region ap-south-1
aws eks describe-cluster --name blogapp-eks --region ap-south-1
aws eks describe-cluster --name blogapp-eks-cluster --region ap-south-1
```

Set Jenkins `CLUSTER_NAME` and kubeconfig commands to the cluster that actually exists.

## Database configuration

MySQL is deployed by the StatefulSet and initialized from `database/init.sql` only on first data-directory initialization. The persistent volume claim must remain Bound. Database and JWT secrets must not be committed.

For production credentials, use AWS Secrets Manager with External Secrets Operator or another approved Kubernetes secret integration.

## Kubernetes deployment

```powershell
kubectl apply -f kubernetes/base/namespace.yaml
kubectl apply -k kubernetes
kubectl get all,pvc,hpa -n blogapp
```

Verify workloads and rollouts:

```powershell
kubectl rollout status statefulset/mysql -n blogapp --timeout=300s
kubectl rollout status deployment/backend -n blogapp --timeout=300s
kubectl rollout status deployment/frontend -n blogapp --timeout=300s
```

The repository also contains HPA, RBAC, and NetworkPolicy manifests. Their enforcement depends on cluster components and CNI support.

## Jenkins pipeline

[Jenkinsfile](Jenkinsfile) is stored in the repository root and should be configured as Pipeline from SCM.

Required Jenkins configuration:

- GitHub repository and `*/main`
- Script path `Jenkinsfile`
- Jenkins tools and binaries on `PATH`
- SonarQube server `sonarqube-server`
- Jenkins Secret text credential `sonarqube-token`
- AWS access for Jenkins agent
- EKS access entry or equivalent Kubernetes authorization
- Namespace-scoped deployment permissions, not unrestricted cluster-admin

The Jenkins pipeline uses immutable BUILD_NUMBER/GIT_COMMIT-derived tags. Replace or configure the account/region/cluster values for the target environment.

## SonarQube Quality Gate

SonarQube configuration is in `sonar-project.properties`. Generate and store tokens in Jenkins credentials, never in Git.

The Jenkins Quality Gate stage must remain enabled. A failed gate must block the pipeline.

## Trivy security scanning

Run:

```powershell
trivy image --severity HIGH,CRITICAL blogapp-backend:local
trivy image --severity HIGH,CRITICAL blogapp-frontend:local
```

Reports should be retained only after sensitive information is removed. Security gates must not be disabled to force pipeline success.

## ECR and optional Nexus

ECR is the Kubernetes production image source. Nexus is optional and should not be confused with ECR. If used, it can demonstrate approved npm/build artifacts.

## Prometheus and Grafana

The backend exposes `/metrics`. Prometheus/Grafana should be used to collect and visualize Kubernetes/application metrics.

Access Grafana locally only as appropriate:

```powershell
kubectl port-forward -n monitoring service/monitoring-grafana 3010:80
```

Open `http://localhost:3010`.

## Logging

Basic pod logs:

```powershell
kubectl logs deployment/backend -n blogapp
kubectl logs deployment/frontend -n blogapp
kubectl logs statefulset/mysql -n blogapp
kubectl get events -n blogapp --sort-by=.lastTimestamp
```

Centralized logging can use Fluent Bit/CloudWatch Logs or an OpenSearch stack.

## Security

- Least-privilege AWS IAM
- Namespace-scoped RBAC
- NetworkPolicies
- Secret integration
- Non-root workloads where supported
- Internal MySQL service
- Trivy and SonarQube gates

## Deployment verification

Recommended checks:

```powershell
kubectl get nodes
kubectl get all,pvc,hpa -n blogapp
kubectl get ingress -n blogapp
kubectl top nodes
kubectl top pods -n blogapp
```

Application URL: document only after a verified live public endpoint exists.

## Execution screenshots

Store genuine, step-specific evidence under `execution-screenshots/`. Do not claim success for an unchecked step.

## Cleanup

Stop/remove local resources when no longer needed:

```powershell
docker compose down
docker compose down -v
docker stop nexus sonarqube
docker rm nexus sonarqube
```

AWS cleanup must be reviewed carefully for retained Terraform state and shared dependencies:

```powershell
terraform -chdir=terraform destroy -var-file=terraform.tfvars.example
```

Also remove EKS/ECR/ALB/EBS/NAT/EIP resources if they are no longer required, and verify AWS billing resources before deletion.

## Completion checklist

Mark an item complete only after the check has succeeded:

### Application and Docker

- [ ] Frontend and backend run successfully
- [ ] Database operations work
- [ ] Both Docker images build successfully
- [ ] Production containers run non-root where supported
- [ ] Docker Compose works

### AWS and Kubernetes

- [ ] EKS cluster is running
- [ ] ECR repositories contain versioned images
- [ ] MySQL StatefulSet is healthy
- [ ] EBS persistent volume is Bound
- [ ] Frontend and backend deployments are healthy
- [ ] Ingress provides external access
- [ ] Readiness/liveness probes work
- [ ] Rolling updates work
- [ ] HPA works with Metrics Server

### CI/CD and security

- [ ] Jenkins triggers from GitHub
- [ ] Application tests pass
- [ ] SonarQube analysis succeeds
- [ ] Quality Gate blocks failed builds
- [ ] Trivy scans both images
- [ ] Images are pushed to ECR
- [ ] Jenkins deploys to EKS

### Monitoring and submission

- [ ] Prometheus collects metrics
- [ ] Grafana dashboards work
- [ ] Application logs are accessible
- [ ] Database persistence test passes
- [ ] README complete
- [ ] Execution screenshots organized
- [ ] Application URL documented

## AWS cost management

EKS, EC2 nodes, ALB, EBS, NAT Gateway, public IPv4 addresses, and related resources can incur charges. Capture required evidence, then review and clean up resources.
