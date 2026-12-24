# Project-04: Production Blog Application on Amazon EKS

A three-tier blog application deployed with Jenkins CI/CD to Amazon EKS.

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
npm run build

cd ../backend
npm install
npm run test:ci
```

## Docker

```bash
docker compose up --build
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
kubectl kustomize k8s/
kubectl apply --dry-run=client -k k8s/
kubectl apply -k k8s/
kubectl rollout status deployment/backend -n blogapp
kubectl rollout status deployment/frontend -n blogapp
```

Replace image placeholders and example secrets securely before deployment.

## Validation status

- Frontend build: passed.
- Backend tests: passed 5/5.
- Docker daemon: unavailable.
- AWS credentials: invalid (`SignatureDoesNotMatch`).
- Live EKS, monitoring, SonarQube, Jenkins, and screenshot evidence: blocked by external access.

## Documentation

See [docs/](docs/) for implementation progress, architecture, testing, deployment, security, cost, and troubleshooting.
