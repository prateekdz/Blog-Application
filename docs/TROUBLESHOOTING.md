# Troubleshooting

## AWS SignatureDoesNotMatch

Replace the access key and secret key through the secure AWS credential mechanism. Verify `aws sts get-caller-identity`.

## Docker unavailable

Start Docker Desktop, wait for a running daemon, and rerun `docker info`.

## Database unavailable

Check `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. Inspect MySQL pod logs and readiness.

## Kubernetes validation

Use `kubectl kustomize kubernetes/` locally. Server-side dry-run requires API access.
