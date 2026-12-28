# Kubernetes Deployment

The `kubernetes/` base contains namespace isolation, a MySQL StatefulSet, backend and frontend Deployments and Services, CPU-based HPA (two to three replicas per app), encrypted gp3 storage, and network policies. The backend uses the MySQL-generated CA and pinned server certificate for TLS. The base intentionally does not create a public ingress.

## Deploy the private application

After both immutable ECR image tags have been published and verified, run from the repository root:

```powershell
.\scripts\deploy-eks.ps1 -ImageTag project04-<verified-tag>
```

On first run the script creates high-entropy database and JWT secrets under `%LOCALAPPDATA%\BlogReact\eks.env`, outside the OneDrive-synced repository. Keep a secure backup; never copy them into a Kubernetes manifest or commit them. The script applies `database/init.sql` as a ConfigMap, creates the Secret in the `blogapp` namespace, applies the manifests with the requested immutable ECR tag, and waits for MySQL and both Deployments to become ready. The MySQL StatefulSet provisions an encrypted 20 GiB gp3 EBS volume.

Verify workload and storage state:

```powershell
kubectl get pods,services,pvc -n blogapp
kubectl get hpa -n blogapp
kubectl top pods -n blogapp
kubectl port-forward service/frontend 3000:80 -n blogapp
```

Open `http://127.0.0.1:3000` while the port-forward is running.

## Roll back a deployment

```powershell
kubectl rollout undo deployment/backend -n blogapp
kubectl rollout undo deployment/frontend -n blogapp
kubectl rollout status deployment/backend -n blogapp
kubectl rollout status deployment/frontend -n blogapp
```

## Public HTTPS ingress

The AWS Load Balancer Controller is installed, but the account had no ACM certificate when checked. Do not apply `kubernetes/ingress/ingress.yaml` until a domain and a matching validated ACM certificate ARN are available. The manifest is an HTTP ingress template; configure TLS and validate the domain/certificate before exposing it. The resulting internet-facing ALB incurs recurring hourly and traffic charges. Configure DNS to the ALB hostname after it is provisioned.

The account already has an EKS cluster, two worker nodes, a NAT gateway, and an EBS CSI add-on; these resources continue to incur charges while running.

## Monitoring

After the application is ready, install the resource-constrained Prometheus/Grafana stack with:

```powershell
.\scripts\install-monitoring.ps1
kubectl port-forward service/project04-monitoring-grafana 3000:80 -n monitoring
```

Open `http://127.0.0.1:3000`. The admin password is kept in `%LOCALAPPDATA%\BlogReact\eks.env`. Prometheus scrapes the backend `/metrics` endpoint and retains 24 hours of metrics without a persistent volume to avoid additional EBS charges; data is lost if its pod is replaced. Node CPU and memory are exposed through metrics-server for the HPAs; the optional node-exporter, kube-state-metrics, and Alertmanager components are disabled to fit the existing two-node group.
