# Local Docker release: business goals by service industry

Deployed on 2026-12-08 to the existing `marketingspa-web` and `marketingspa-api` containers.

## Running images

- Web: `aibeego-web:local-goals-dark-20261208` (readable UI with the original dark palette)
- API: `aibeego-api:local-business-goals-20261208`
- Previous images remain tagged `aibeego-web:before-business-goals-20261208` and `aibeego-api:before-business-goals-20261208`.

The release builds on the current pricing/checklist images. It compiles the reviewed business-goals source, retains the existing React/Next/query/i18n/UI providers and the two advertising-tab components, and adds CSS scoped to the goals component. Other application page chunks and styles are preserved. Web release metadata at `/app/business-goals-release.json` records the source and artifact hashes.

The API replaces only its business-goals service, DTO and calculation utilities, adds the planner shared module, and regenerates Prisma from the **deployed** schema with one nullable JSON field added. An audit of all 236 runtime models found no other structural difference. One generated documentation string changed formatting; it does not alter queries or schema.

## Database

The configured API database is the VPS database, not the local PostgreSQL container. `db-ops.py` verifies that exact target, creates a complete compressed backup, verifies its contents and checksum, then applies only `20261208090000_business_goal_planner` in a transaction. It also records the completed migration and checksum in the existing Prisma migration table. It does not run unrelated pending migrations.

- Backup and checksum: `backups/business-goals-20261208/manifest.json`
- Full backup: `backups/business-goals-20261208/before.dump`
- Migration verification: `backups/business-goals-20261208/migration-after.json`
- Existing scenario count before and after migration: 0.

## Verification performed

- Candidate and deployed web passed `scripts/test-business-goals-ui.cjs` against the actual production assets: four models, financial inputs, capacity estimates, appointment completion, project allocation, customer targets, draft reload, scenario dialogs, error handling and deletion.
- Desktop, 390px and 320px layouts were checked. The two advertising tabs matched the pre-deployment baseline and their sample/reset/calculation interactions passed.
- A real JWT-authenticated API smoke test calculated the example and saved/read/deleted one temporary scenario on the VPS database. The test scenario was removed; scenario count returned to 0. No tokens were persisted.
- `/api/v1/health` returned HTTP 200.
- Runtime environment values were preserved byte-for-byte. Only web/API were recreated; worker, PostgreSQL, Redis and nginx were retained.

Evidence is in `tmp/business-goals-release-20261208/`: `rollout.json`, `runtime-audit.json`, `live-api-smoke.json`, release manifests and `ui/` screenshots/baselines.

## Repeat rollout / rollback

Keep `deploy/local-business-goals.yml` after the existing local overrides. The helper preserves the actual running environment without writing credentials to the generated override:

```powershell
python deploy/business-goals-20261208/apply-runtime.py
```

Rollback only web/API to the retained images:

```powershell
python deploy/business-goals-20261208/apply-runtime.py --rollback
```

The additive column can remain during rollback; do not remove saved planner data or restore the full database merely to roll back application code.

To rebuild the feature artifacts, use the retained base image artifacts/schema with `prepare.cjs` and `prepare-schema.cjs` in the existing dependency build image, then build `web.Dockerfile` and `api.Dockerfile`. `source-manifest.json` and the patch scripts reject an unexpected base web artifact. Generated bundles, CSS and Prisma client are ignored by Git.

## Pre-existing operational issue

Redis was already restarting before this deployment because `appendonly.aof.4.incr.aof` is malformed. Its files, volume and container were not changed. Background features depending on Redis may remain affected; repair requires a separate backed-up recovery operation.

## Readable UI update, 2026-12-08

Palette follow-up: the requested dark green background has been restored, including dark panels, inputs and dialogs with light text. The layout and functionality remain as described below. `apply-readable.py` now deploys `local-goals-dark-20261208` and retains `before-goals-dark-20261208` for rollback.

The goal tab now has a light surface, two clearly numbered sections, full-width labeled inputs, one main target result and collapsed optional settings. Model selection is a native select; the single-option retail industry picker is omitted. The calculate button sits directly under the inputs, focuses the first invalid field and scrolls to the result on mobile. The financial formulas, scenario data, API and database are unchanged.

This update recreates **web only**, preserves its runtime environment and verifies the API, worker, PostgreSQL, Redis and nginx container IDs remain unchanged. Add `deploy/local-business-goals-readable.yml` after the previous overrides. Release or roll back this UI using:

```powershell
python deploy/business-goals-20261208/apply-readable.py
python deploy/business-goals-20261208/apply-readable.py --rollback
```

Verification: four models at 1440, 1024, 736, 390 and 320px; input sizing and overflow; both target fields; validation focus; capacity, drafts and scenario round trips; unchanged advertising panel snapshots and sample/reset/calculation behavior. All 228 static assets outside this route, its added stylesheet and the routing runtime matched the previous deployment byte-for-byte. Calculation suites cover 30 industry/target combinations and legacy compatibility.

The changed planner has no TypeScript diagnostics. The repository-wide dependency check still reports 10 existing TS1117 duplicate-key errors in the unmodified `i18n/dictionaries/en.ts` and `vi.ts`; this UI release does not edit those dictionaries. Evidence, screenshots and rollout metadata are in `tmp/business-goals-readable-20261208/`. The retained rollback image is `aibeego-web:before-goals-readable-20261208`.
