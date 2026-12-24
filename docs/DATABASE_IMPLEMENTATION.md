# Database Implementation

MySQL uses a StatefulSet, headless Service, PVC, init ConfigMap, and EBS gp3 storage. The initialization source is `database/init.sql`.

RDS was not deployed and persistence must be tested by recreating the pod and querying retained records.
