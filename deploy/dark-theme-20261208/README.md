# Unified dark theme

This release standardizes the application's surfaces, fields, text, menus, tabs and status colors. The public home, login and registration use the same dark palette. Google sign-in uses the provider's supported `filled_black` button theme; its login configuration and callback are retained.

`apps/web/src/styles/dark-theme.css` owns the palette and shared controls. `scripts/build-dark-theme.cjs` generates the compatibility stylesheet for legacy hardcoded utilities and runs before web builds. Content Studio's conflicting white/black overrides were removed from the source global stylesheet. Public landing-page artwork, embedded email documents and print output retain their own colors.

## Local release

The base is the currently deployed `aibeego-web:local-goals-dark-20261208`. The release replaces the global stylesheet, removes obsolete Content Studio color declarations and changes only the Google button's visual theme option. CSS and Google module filenames are hashed, and static/server references and routing runtime names are updated for browser cache refresh. Original assets remain available.

```powershell
node scripts/build-dark-theme.cjs
docker run --rm --entrypoint node --mount 'type=bind,source=D:/Backup VPS/Backup new/aibeego,target=/workspace,readonly' --mount 'type=bind,source=D:/Backup VPS/Backup new/aibeego/deploy/dark-theme-20261208,target=/release' aibeego9999-build:20261203-92e05e9 /workspace/deploy/dark-theme-20261208/prepare.cjs
docker build -f deploy/dark-theme-20261208/Dockerfile -t aibeego-web:local-unified-dark-20261208 deploy/dark-theme-20261208
python deploy/dark-theme-20261208/apply-runtime.py
```

Keep `deploy/local-unified-dark.yml` last in the local Compose overrides. The helper recreates web only, preserves its runtime environment, retains `aibeego-web:before-unified-dark-20261208`, and verifies the API, worker, database, Redis and nginx container IDs remain unchanged. No migration is required.

Rollback:

```powershell
python deploy/dark-theme-20261208/apply-runtime.py --rollback
```

## Verification

`scripts/audit-dark-theme-ui.cjs` reviews static pages and navigation tabs using isolated API fixtures, inspecting actual browser backgrounds and text contrast. `scripts/test-dark-theme-ui.cjs` covers Content Studio sample data, selects, mobile layouts, customer dialogs, settings tabs, authored canvas colors and print colors. `scripts/test-business-goals-ui.cjs` checks the four calculators and both advertising tabs. `audit-runtime.cjs` proves application JavaScript is unchanged after normalizing the stylesheet reference and the single Google theme option.

Reports and screenshots are stored in `tmp/dark-theme-20261208/`. These checks cover rendered empty/sample states and interactions; they do not submit real customer records, publish content or charge AI credits.

The verified audit covers 91 routes/tab states. After the focused follow-up checks it reports zero light UI surfaces, zero text contrast failures and zero uncaught errors in those rendered states. Provider logo artwork is excluded. Desktop, 390px and 320px interactions, all seven settings tabs, the select menu, the customer dialog, authored-canvas boundaries and print colors passed against the deployed website. Web, global CSS and API health returned HTTP 200. The four business-goal models and advertising-tab regression also passed against the candidate production assets.

The rollout recreates only `marketingspa-web`; its environment is unchanged, and the API, worker, database, Redis and nginx containers are retained. `verified-audit.json`, `runtime-audit.json`, `interactions/report.json` and `rollout.json` contain the evidence.
