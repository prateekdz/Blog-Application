# Execution Guide

1. Start Docker Desktop and verify `docker info`.
2. Run frontend build and backend tests.
3. Run `docker compose up --build`.
4. Replace AWS credentials and verify `aws sts get-caller-identity`.
5. Run Terraform format, init, validate, plan, review, and approval-gated apply.
6. Configure ECR, EKS kubeconfig, Jenkins, SonarQube, and Trivy.
7. Generate secure Kubernetes secrets and the MySQL init ConfigMap.
8. Apply manifests and verify rollouts.
9. Install kube-prometheus-stack and capture genuine evidence.
