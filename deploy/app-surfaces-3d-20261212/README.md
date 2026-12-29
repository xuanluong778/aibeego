# Shared application surfaces, 12 December 2026

Applies raised green panels, layered vector icon plates and amber hover/focus edges to module feature cards, shared Cards and neutral KPI/form panels. Nine Content Marketing tools balance into three columns on wide screens. Static panels keep their position; interactive feature cards lift on hover. Reduced motion and print have explicit rules. Overview, authored landing pages, email previews, preserved themes and flow-canvas nodes are excluded.

The release appends the reviewed stylesheet to the deployed global CSS. Compatibility selectors support existing compiled modules; semantic classes in the shared source components support subsequent full builds. Application JavaScript and all 238 existing static assets remain byte-for-byte unchanged. Only CSS routing references and a newly hashed webpack CSS loader are added. This avoids publishing unrelated changes in the working tree.

Baseline inputs are under `tmp/app-surfaces-3d-20261212/base`: deployed image ID, global CSS containing `--ui-bg`, CSS metadata and the complete static inventory. The baseline image is `aibeego-web:local-overview-3d-20261212`; rebuild from a fresh captured baseline if that image changes. Preparation and patching enforce hashes rather than accepting a different baseline.

```powershell
docker run --rm --network none --entrypoint node --mount 'type=bind,source=D:/Backup VPS/Backup new/aibeego,target=/workspace,readonly' --mount 'type=bind,source=D:/Backup VPS/Backup new/aibeego/deploy/app-surfaces-3d-20261212,target=/release' aibeego9999-build:20261203-92e05e9 /workspace/deploy/app-surfaces-3d-20261212/prepare.cjs
docker build --network none -f deploy/app-surfaces-3d-20261212/Dockerfile -t aibeego-web:local-app-surfaces-3d-20261212 deploy/app-surfaces-3d-20261212
node scripts/test-lab/run.cjs cards-3d-release-ui
node scripts/test-lab/run.cjs cards-overview-release-ui
```

Promote only after both Test Lab suites and their cleanup pass:

```powershell
python deploy/app-surfaces-3d-20261212/apply-runtime.py
node scripts/test-lab/run.cjs cards-3d-public-ui
node scripts/test-lab/run.cjs cards-overview-public-ui
```

The helper preserves every web environment variable and verifies unchanged container IDs for API, worker, PostgreSQL, Redis and nginx. It saves the preceding image as `aibeego-web:before-app-surfaces-3d-20261212`. Rollout evidence is under `tmp/app-surfaces-3d-20261212/rollout.json`. No DB migration is involved. Public verification uses the existing `test.aibeego.com` reverse tunnel to the local deployment.

```powershell
python deploy/app-surfaces-3d-20261212/apply-runtime.py --rollback
```

Keep `deploy/local-app-surfaces-3d.yml` last in future Compose invocations. Test reports distinguish UI fixture coverage from real backend/provider integration and retain failed runs as evidence.
