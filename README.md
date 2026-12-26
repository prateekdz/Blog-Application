# Project-04: Production Blog Application on Amazon EKS

A three-tier blog application running on Amazon EKS. Jenkins/SonarQube pipeline assets are included; execution against external CI services remains pending.

## Stack

- React 18 + Vite
- Node.js + Express
- MySQL 8.4
- Docker + Docker Compose
- Terraform
- Amazon EKS + Amazon ECR
- Jenkins + SonarQube + Trivy
- Prometheus + Grafana

## Application architecture

```mermaid
flowchart LR
  U[Browser] --> I[ALB Ingress]
  I --> F[Frontend nginx]
  F --> B[Backend Express API]
  B --> D[(MySQL StatefulSet)]
```

## CI/CD architecture

```mermaid
flowchart LR
  GH[GitHub] --> J[Jenkins]
  J --> S[SonarQube]
  S --> T[Trivy]
  T --> E[Amazon ECR]
  E --> K[Amazon EKS]
  K --> P[Prometheus/Grafana]
```

## Local setup

```bash
cd frontend
npm ci
npm run lint
npm run build

cd ../backend
npm ci
npm run lint
npm run test:ci
```

## Docker

```bash
.\scripts\compose.ps1
# Frontend: http://localhost:3000
# Backend: http://localhost:5000/healthz
# Metrics: http://localhost:5000/metrics
```

## Terraform

```bash
cd terraform
terraform fmt -recursive
terraform init -backend=false
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
```

Terraform apply is chargeable and must be manually approved after credentials and plan review.

## Kubernetes

```bash
kubectl kustomize kubernetes/
.\scripts\deploy-eks.ps1 -ImageTag project04-<verified-immutable-tag>
kubectl get pods,services,pvc,hpa -n blogapp
.\scripts\install-monitoring.ps1
```

The deployment script verifies the AWS account and ECR tags, keeps generated secrets outside the repository, provisions the MySQL TLS trust ConfigMap, and waits for the application rollouts. Public HTTPS ingress remains gated on a real domain and matching validated ACM certificate.

## Validation status

- Frontend lint/build and backend lint/tests (5/5): passed.
- Docker Compose health checks and Trivy scans of the rebuilt application images: passed; no vulnerabilities reported.
- AWS profile `project04`, EKS `blogapp-eks`, ECR publication, and Kubernetes application deployment: verified.
- Both application Deployments are Ready at two replicas; MySQL is Ready with its 20 GiB encrypted gp3 PVC Bound.
- Backend database readiness/TLS, posts API, Prometheus backend scrape, Grafana health, and the live frontend through port-forward: verified.
- The user elected to keep the app private because they do not have a public domain/ACM certificate. Jenkins/SonarQube execution remains outstanding.

## Documentation

See [docs/](docs/) for implementation progress, architecture, testing, deployment, security, cost, and troubleshooting.
