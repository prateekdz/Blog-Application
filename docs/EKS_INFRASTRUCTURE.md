# EKS Infrastructure

Terraform provisions a VPC, public and private subnets, NAT Gateway, EKS cluster, two private managed nodes, IAM roles, security group, and immutable ECR repositories. The deployed cluster is `blogapp-eks` in `ap-south-1`; Terraform plan reported no changes. Two EKS nodes were observed Ready.

The EBS CSI add-on was installed using IRSA and provisioned a bound 20Gi gp3 volume. AWS resources are chargeable. Live inspection is now blocked because the short-lived AWS CLI session expired and the EKS endpoint DNS currently returns NXDOMAIN from the workstation.
