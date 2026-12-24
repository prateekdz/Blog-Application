# Kubernetes Deployment

The `k8s/` directory contains namespace isolation, ConfigMaps, example secrets, a MySQL StatefulSet, backend and frontend Deployments, Services, HPA, ALB Ingress, restricted Pod security settings, storage, and network policy.

Before applying, replace `k8s/secrets.example.yaml` values using a secure secret mechanism. Generate the MySQL init ConfigMap from `database/init.sql`. Replace the image placeholders with exact commit-SHA ECR references.
