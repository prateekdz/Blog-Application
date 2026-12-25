# Container Registry

Terraform declares immutable ECR repositories for frontend and backend. Images tagged with commit `d94ca8ff7b9f03e07f769dc9132f70bda8df3470` were pushed and pulled successfully by EKS nodes. Jenkins is configured to publish exact commit-SHA tags and deployment avoids `latest`.
