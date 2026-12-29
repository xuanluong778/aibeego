# Overview 3D release

Compile the reviewed Overview page, quick-access component and scoped CSS from source. Reuse the running application's authentication, billing, dashboard queries, navigation and UI primitives. This follows the existing feature-bundle release pipeline; it does not replace other routes with unrelated working-tree changes.

`prepare.cjs` records source and baseline hashes. `patch.cjs` verifies the base client/server boundaries, maps every external import to the retained runtime, hashes the new client/CSS, updates routing references, and asserts all existing static assets remain byte-for-byte unchanged. The base image is `aibeego-web:local-autopilot-tabs-20261208`.

Build from the repository root after exporting the deployed Overview client/server, image ID and static inventory into `tmp/overview-release-20261212/base/`:

```powershell
docker run --rm --network none --entrypoint node --mount 'type=bind,source=D:/Backup VPS/Backup new/aibeego,target=/workspace,readonly' --mount 'type=bind,source=D:/Backup VPS/Backup new/aibeego/deploy/overview-3d-20261212,target=/release' aibeego9999-build:20261203-92e05e9 /workspace/deploy/overview-3d-20261212/prepare.cjs
docker build --network none -f deploy/overview-3d-20261212/Dockerfile -t aibeego-web:local-overview-3d-20261212 deploy/overview-3d-20261212
```

Validate the candidate image in Test Lab before promotion:

```powershell
node scripts/test-lab/run.cjs overview-3d-release-ui
```

Deploy or roll back web only:

```powershell
python deploy/overview-3d-20261212/apply-runtime.py
python deploy/overview-3d-20261212/apply-runtime.py --rollback
```

Verify the deployed bundle using isolated browser/API fixtures:

```powershell
node scripts/test-lab/run.cjs overview-3d-deployed-ui
```

The helper preserves the current web environment, retains the previous web image and checks that API, worker, PostgreSQL, Redis and nginx container IDs are unchanged. No database migration is involved. Keep `deploy/local-overview-3d.yml` last in future Compose invocations.
