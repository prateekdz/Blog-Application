# Logging

Express uses Morgan access logs and application error logs. Kubernetes application output is available through `kubectl logs`.

Production log collection should use CloudWatch Logs or Loki/Fluent Bit. Never log passwords, JWTs, AWS credentials, or personal data.
