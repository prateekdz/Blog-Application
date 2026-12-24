# Jenkins CI/CD

The declarative `Jenkinsfile` covers checkout, dependencies, linting, tests, SonarQube, Quality Gate, filesystem scanning, Docker builds, Trivy blocking image scans, ECR login, immutable commit-SHA publishing, EKS authentication, manifest validation, approval, rolling deployment, and smoke checks.

Required Jenkins credentials:

- `sonarqube-token`
- `aws-ecr-creds`

Required Jenkins configuration:

- SonarQube server named `sonarqube-server`
- Docker and Trivy available on the agent
- `kubectl` and AWS CLI available
- GitHub webhook enabled
