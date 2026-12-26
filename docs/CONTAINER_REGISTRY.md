# Container Registry

Terraform declares immutable ECR repositories for frontend and backend. Jenkins publishes exact Git commit-SHA tags and deploys only after a manual approval on `main`; Kubernetes manifests never deploy `latest`.

The current EKS rollout uses immutable tag `project04-20261225T112230Z-fix2` (backend digest `sha256:7d30eb47df1b7644a71fe8e12264e381bfe3e3ef0b1cfa75b4badfa7e64487bb`, frontend digest `sha256:1619062998892c78733c15eb2de217573d85464e9a0e5dfd3204475921bb5139`). Both tags were verified with `aws ecr describe-images`.

When following command examples, replace placeholder text with a real tag. For example, `<git-commit-sha>` must not be typed with the angle brackets; in PowerShell, use `$Tag = (git rev-parse --short=12 HEAD)` and then use `$Tag` in image references. Local Docker pushes previously timed out through the configured registry proxy, so use the configured Jenkins agent or another network path if the local push cannot complete.
