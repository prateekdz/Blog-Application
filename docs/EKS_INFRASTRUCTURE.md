# EKS Infrastructure

Terraform provisions a VPC, public and private subnets, NAT Gateway, EKS cluster, a two-node private managed node group, IAM roles, and immutable ECR repositories. The EBS CSI driver and AWS Load Balancer Controller use service-account-scoped IAM roles. The cluster and both worker nodes are active.

The application is running in the existing cluster. Its database has an encrypted 20 GiB gp3 volume. Prometheus/Grafana and Metrics Server are installed; no public ALB has been created because a real domain and validated ACM certificate are not yet available.

AWS resources are chargeable: the EKS control plane, nodes, NAT Gateway, and EBS volume remain active. Review Terraform plans before any future apply, and do not destroy existing resources without explicit approval.
