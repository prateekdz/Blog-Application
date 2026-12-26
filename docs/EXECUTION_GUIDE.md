# Execution Guide

1. Start Docker Desktop and verify `docker info`; run frontend lint/build, backend lint/tests, and `.\scripts\compose.ps1`. Local generated secrets are stored under `%LOCALAPPDATA%\BlogReact`, outside the repository.
2. Verify the AWS identity with `aws --profile project04 sts get-caller-identity`.
3. Before infrastructure changes, run Terraform format/init/validate/plan, review the plan, and obtain approval before any chargeable apply. The existing EKS resources are active; do not re-create or destroy them unnecessarily.
4. Deploy the published immutable image pair with `.\scripts\deploy-eks.ps1 -ImageTag project04-20261225T112230Z-fix2`. This verifies the target account and ECR tags, creates runtime secrets outside the workspace, applies the database initialization ConfigMap/manifests, configures MySQL TLS trust, and waits for rollouts.
5. Verify `kubectl get pods,services,pvc,hpa -n blogapp` and `kubectl top pods -n blogapp`.
6. Install/verify monitoring with `.\scripts\install-monitoring.ps1`; check the backend target in Prometheus and Grafana health.
7. Use `kubectl port-forward service/frontend 3000:80 -n blogapp` for private access. The HTTPS Ingress template requires a real domain and a matching validated ACM certificate ARN before use.
8. Jenkins deployment is gated to `main` with a manual approval. Configure a Linux agent with Node/npm, Docker, Trivy, AWS CLI, kubectl, and SonarScanner; configure the SonarQube server name `sonarqube-server`, Secret Text credential `sonarqube-token`, and the SonarQube webhook for `waitForQualityGate`. Give Jenkins an IAM role/federation, not long-lived AWS keys.
9. Before Jenkins deploys, provision the `blogapp-secrets` Kubernetes Secret out of band (the local `deploy-eks.ps1` helper does this). The pipeline fails early if it is absent.
