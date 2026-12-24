# Application Testing

## Executed

The backend Jest/Supertest suite executed five tests covering:

- `/healthz`
- `/readyz` success
- `/readyz` database failure
- `/api/posts` database-backed response
- Protected post creation authentication

All five tests passed.

The frontend `npm ci` and production `npm run build` completed successfully. ESLint configuration was added after the initial missing-config failure.
