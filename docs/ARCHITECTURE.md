# Architecture

The React frontend is served by nginx. The Express API provides REST and `/healthz`, `/readyz`, and `/metrics` endpoints. MySQL is deployed in-cluster as a StatefulSet with EBS storage. ECR stores immutable commit-SHA images. EKS runs replicas in the `blogapp` namespace. Prometheus scrapes backend metrics and Grafana provides dashboards.
