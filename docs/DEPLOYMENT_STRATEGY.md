# Deployment Strategy

Frontend and backend Deployments use RollingUpdate with `maxSurge: 1` and `maxUnavailable: 0`.

Rollback:

```bash
kubectl rollout undo deployment/backend -n blogapp
kubectl rollout undo deployment/frontend -n blogapp
kubectl rollout status deployment/backend -n blogapp
kubectl rollout status deployment/frontend -n blogapp
```
