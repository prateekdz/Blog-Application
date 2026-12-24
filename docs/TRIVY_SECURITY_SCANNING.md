# Trivy Security Scanning

The pipeline uses Trivy for filesystem and both image scans. CRITICAL and HIGH findings use `--exit-code 1` and block deployment. JSON reports are archived in Jenkins.

## Actual local results

- Frontend: 3 CRITICAL, 100 HIGH
- Backend: 1 CRITICAL, 34 HIGH

The pipeline remains blocking for CRITICAL and HIGH findings. Results are machine-readable in `scan-results/frontend.json` and `scan-results/backend.json`.
