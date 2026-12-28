# Blog Application on Amazon EKS

A three-tier blog application and infrastructure project built with React,
Node.js, and MySQL. It includes local Docker Compose development, Kubernetes
and Terraform configuration for Amazon EKS, and supporting security and
monitoring documentation.

> **Deployment status:** This repository contains deployment configuration, but
> this README does not claim a currently verified public application URL.
> Verify the target AWS account, cluster access, ingress, and application
> health before presenting a live deployment.

## Architecture

```mermaid
flowchart LR
    U[Browser] --> I[Ingress / ALB]
    I --> F[React app served by static server]
    F -->|/api| B[Express API]
    B --> D[(MySQL)]
    P[Prometheus] -->|/metrics| B
    G[Grafana] --> P
```

The frontend is served by a lightweight Node.js static server that
proxies `/api/` requests to the backend. For local development, Docker Compose
starts MySQL, the API, and the frontend. The Kubernetes manifests describe
frontend and backend Deployments, a MySQL StatefulSet, Services, persistent
storage, and supporting network/RBAC resources.

## Technology

- **Frontend:** React 18, Vite, React Router
- **Backend:** Node.js, Express, MySQL driver, JWT authentication
- **Database:** MySQL 8.4
- **Containers:** Docker, Docker Compose, multi-stage images, non-root runtime
- **Platform:** Kubernetes, Amazon EKS, Amazon ECR, Terraform
- **Observability:** Prometheus metrics, Grafana dashboards, container logs
- **Security tooling:** Trivy scan assets and project guidance

## Repository layout

```text
backend/                 Express API and tests
database/                MySQL initialization SQL
docs/                    Architecture, setup, security, and operations guides
execution-screenshots/   Project evidence images
frontend/                React application and tests
kubernetes/              Kustomize resources for the application
scripts/                 Local Compose, EKS, monitoring, and evidence helpers
terraform/               AWS infrastructure configuration
docker-compose.yml       Local three-service environment
```

## Run locally

### Prerequisites

- Node.js 22.12 or later and npm
- Docker with the Docker Compose plugin

### Start the application

Create the local Compose environment file and replace all placeholder values:

```powershell
Copy-Item .env.example .env
```

The template requires `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET`.
Use unique, randomly generated values. Keep `.env` out of version control.

Validate and start the services:

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

| Service | Local address |
|---|---|
| Frontend | <http://localhost:3000> |
| Backend health | <http://localhost:5000/healthz> |
| Backend readiness | <http://localhost:5000/readyz> |
| Backend metrics | <http://localhost:5000/metrics> |
| Posts API | <http://localhost:3000/api/posts> |

Readiness depends on MySQL being available. The Compose database uses a named
volume, so its data remains after containers stop. `docker compose down -v`
removes that volume and deletes the local database data; use it only when a
full reset is intended.

To stop the local services without removing database data:

```powershell
docker compose down
```

## Run checks

Install dependencies and check the frontend:

```powershell
npm --prefix frontend ci
npm --prefix frontend run lint
npm --prefix frontend test
npm --prefix frontend run build
```

Install dependencies and check the backend:

```powershell
npm --prefix backend ci
npm --prefix backend run lint
npm --prefix backend run test:ci
```

Validate the Compose configuration and render the Kubernetes resources without
applying them:

```powershell
docker compose config --quiet
kubectl kustomize kubernetes/
```

Terraform formatting and local validation:

```powershell
terraform -chdir=terraform fmt -check -recursive
terraform -chdir=terraform validate
```

Terraform validation may require initialized providers. Review the plan and
target environment before any infrastructure operation.

## AWS and Kubernetes

Terraform configuration is under `terraform/`; Kubernetes resources are
assembled by `kubernetes/kustomization.yaml`. Deployment depends on valid AWS
credentials, EKS authorization, suitable ECR images, and environment-specific
secrets.

Start with these read-only checks:

```powershell
aws sts get-caller-identity
aws eks list-clusters --region <region>
kubectl kustomize kubernetes/
```

Do not run `terraform apply`, `terraform destroy`, or apply Kubernetes
resources until the account, region, cluster, reviewed plan, and cost impact
are confirmed. See [Kubernetes deployment](docs/KUBERNETES_DEPLOYMENT.md) and
[EKS infrastructure](docs/EKS_INFRASTRUCTURE.md) for environment-specific
guidance.

The Ingress manifest is a template and does not by itself provide validated
HTTPS. Configure and verify a domain and TLS certificate before exposing a
public endpoint. Do not place database credentials, JWT secrets, cloud
credentials, Terraform state, or plans in source control.

## CI/CD and security status

The repository includes Jenkins and SonarQube implementation guides, but the
current checkout does not contain a root `Jenkinsfile` or the frontend/backend
SonarQube property files. Treat the pipeline as **not runnable from this
checkout** until those configuration files are restored and validated.

Trivy reports and guidance are present, but scan results are time-sensitive.
Run a fresh scan against the exact image being considered for deployment and
review findings before release. Do not disable security gates to force a
successful build.

## Monitoring and logging

The backend exposes Prometheus metrics at `/metrics`. Kubernetes workloads
write logs to standard output and error, which can be inspected with
`kubectl logs` when authorized cluster access is available. EKS control-plane
logging is distinct from application log shipping; do not claim centralized
application logging until a log collector and destination have been verified.

See the [Kubernetes deployment guide](docs/KUBERNETES_DEPLOYMENT.md) for the
monitoring setup and the operational guides under [`docs/`](docs/).

## Project evidence

Evidence screenshots are organized under
[`execution-screenshots/`](execution-screenshots/). The
[evidence index](docs/EVIDENCE_INDEX.md) describes capture scope, known gaps,
and verification limits. Screenshots are historical evidence and should not
be treated as proof of current service health.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Application testing](docs/APPLICATION_TESTING.md)
- [Database implementation](docs/DATABASE_IMPLEMENTATION.md)
- [Docker implementation](docs/DOCKER_IMPLEMENTATION.md)
- [Jenkins CI/CD guidance](docs/JENKINS_CICD.md)
- [Kubernetes deployment](docs/KUBERNETES_DEPLOYMENT.md)
- [Security review](docs/SECURITY_AUDIT.md)
- [Trivy scanning](docs/TRIVY_SECURITY_SCANNING.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
