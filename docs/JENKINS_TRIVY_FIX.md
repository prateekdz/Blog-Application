# Jenkins Trivy Storage Fix

## Root cause

The Jenkins filesystem became full while Trivy was downloading/updating the vulnerability DB under `/var/lib/jenkins/.cache/trivy`. A repeated DB download or partial/old cache can consume Jenkins workspace and controller/agent storage and can fail before a filesystem or image scan starts.

The pipeline previously invoked database update behavior for scans and did not validate free disk, prune safe Docker build cache, reuse a shared persistent Trivy cache, or clean the workspace after preserving reports.

## Jenkinsfile changes

- Added Node.js 22.12+ validation.
- Added explicit `sonar.nodejs.executable` values for frontend/backend SonarScanner runs.
- Added a security preparation stage.
- Uses the shared `${JENKINS_HOME}/.cache/trivy` cache (or `/var/lib/jenkins/.cache/trivy` fallback).
- Downloads/refreshes the DB once in preparation using `trivy image --download-db-only`.
- Filesystem and image scans use `--skip-db-update` for the same build after the preparation download.
- Added workspace and Docker-root free-space checks requiring at least 2 GiB.
- Runs Docker build-cache cleanup and dangling-image cleanup only.
- Never runs Docker volume/container-wide pruning.
- Preserves HIGH/CRITICAL severity and `--exit-code 1`.
- Archives `scan-results/**/*` before workspace cleanup.
- Uses `deleteDir()` after artifact archival.

## Trivy cache behavior

The DB repository is configurable through `TRIVY_DB_REPOSITORY` and defaults to `ghcr.io/aquasecurity/trivy-db:2`. Trivy may skip a download when the shared cache is fresh. Partial `.tmp`/`.part` files are removed before download.

## SonarQube credential

The `sonarqube-token` credential reference is retained because the pipeline needs a token for separate frontend/backend scans. It is not obsolete. Configure Jenkins **Secret text** credential ID `sonarqube-token`; configure SonarQube server name `sonarqube-server` and do not commit the token.

If Jenkins reports `sonarqube-token` not found, the credential ID/configuration is missing or wrong. If the server integration is the intended authentication mechanism and the configured token is redundant, that must be decided in Jenkins/Jenkinsfile; do not hardcode or remove the credential without verifying current SonarScanner authentication.

## SonarQube Node.js warning

The pipeline now requires Node.js 22.12+ and passes `sonar.nodejs.executable="$(command -v node)"` to SonarScanner. Configure the Jenkins agent with Node.js 22.12 or newer (Node 24 is also allowed by the test stack) and ensure `node` resolves from `PATH`.

## Docker cleanup

Safe cleanup:

- `docker builder prune -af --filter until=24h`
- `docker image prune -f`

Not performed:

- container pruning
- volume pruning
- `docker system prune --volumes`
- deletion of named/required application images

## AWS-side action, if required

If Jenkins still fails the 2 GiB check or cannot store Docker/Trivy data:

1. Stop Jenkins before risky filesystem operations.
2. Identify the attached EC2 root/data volume.
3. Extend the EBS volume and partition/filesystem explicitly.
4. For Amazon Linux/Ubuntu, grow LVM/partition/filesystem as appropriate (for example, with EBS volume modification plus `growpart`/filesystem tools).
5. Restart Docker/Jenkins if device/filesystem changes require it.
6. Verify free space:
   ```bash
   df -h /
   df -h /var/lib/jenkins
   docker info
   ```

Do not claim this AWS-side action was completed unless the volume, filesystem, Jenkins, and Docker checks succeed.

## Local validation

- Jenkinsfile brace balance check passed.
- Trivy filesystem scan command completed locally with cached DB.
- Trivy image scan commands completed locally against validation-tagged Docker images.
- Docker backend/frontend builds completed after Docker Desktop startup.
- Frontend tests/lint/build and backend lint/tests previously passed.
- Sonar frontend/backend properties and Node executable configuration were inspected.
- Local Jenkins declarative parser/EC2 execution was unavailable, so actual Jenkins syntax acceptance and Jenkins credentials cannot be claimed locally.

## Remaining Jenkins/EC2 actions

- Run Declarative Linter or a Jenkins test build.
- Confirm Jenkins agent Node.js 22.12+.
- Confirm Jenkins credential ID `sonarqube-token`.
- Confirm SonarQube server name `sonarqube-server`.
- Confirm Jenkins has enough disk on workspace, Jenkins home, and Docker root.
- Confirm AWS IAM/EKS/ECR access.
- Confirm Jenkins can push and deploy after security gates pass.
