# DEV renderer v2

The trusted root-owned kit supports the dedicated private-media v2 PVC and eight
legacy submounts while preserving TRUST_PROXY, DAC_OVERRIDE, worker backup storage,
capacity, singleton readiness, rollback and cleanup guards.

Renderer-only commits run `DEV renderer v2 contracts`; they do not rebuild images,
run database migrations or deploy applications. Application, database and migration
Dockerfile changes still run the existing full DEV pipeline. No app check has been
removed. The deployment account still invokes the root-owned release entrypoint;
uploaded Python is never executed as root.

An operator must install the reviewed render/release/capacity helpers, the matching
environments.json and entrypoint into the root-owned trusted kit. For a flat kit,
environments.json is a sibling of render.py and is included in ownership checks.
Install with cutover_complete=false; compare a server dry-run using the current
four immutable image digests against live resources before re-enabling DEV.

Do not use new application images just to publish a renderer. Preserve the current
images, runtime Secret, database, Redis, upload data, OAuth and production domain.
If a gate fails, leave deployment disabled and retain evidence and rollback files.
