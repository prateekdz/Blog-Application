# Database Implementation

MySQL runs as a StatefulSet with a headless Service, initialization ConfigMap sourced from `database/init.sql`, and an encrypted 20 GiB gp3 EBS PVC. The PVC is Bound and the database pod is Ready. All four initialized posts were visible through `/api/posts` both before and after a controlled MySQL pod restart, confirming the EBS-backed data persists.

The backend connects using TLS: the deployment mounts the MySQL CA and server certificate, validates the CA, and pins the server certificate fingerprint. The live `/readyz` endpoint confirms database connectivity.
