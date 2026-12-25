# Kubernetes Deployment

The `k8s/` directory contains namespace isolation, ConfigMaps, example secrets, a MySQL StatefulSet, backend and frontend Deployments, Services, HPA, ALB Ingress, Pod security settings, storage, and network policy. These resources were applied to `blogapp`; the 20Gi MySQL PVC bound successfully. However, the application rollout did not become healthy: frontend pods CrashLooped and backend readiness returned 503 while MySQL was pending startup. The EKS endpoint is currently unresolvable from the workstation, preventing further diagnosis.

Before applying, replace `k8s/secrets.example.yaml` values using a secure secret mechanism. Generate the MySQL init ConfigMap from `database/init.sql`. Replace the image placeholders with exact commit-SHA ECR references.
