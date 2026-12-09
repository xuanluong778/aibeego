# Stable Marketing Autopilot tabs

The create tab used a 20px compact heading and a 40px tab bar. Analysis/history switched to a 24px heading, added a description and changed outer spacing, moving the tab bar down by 42px. This release uses one compact header, one tab bar and one desktop frame for all three tabs. Analysis/history content scrolls within the frame.

Only `apps/web/src/app/(app)/marketing-autopilot/page.tsx` changes product behavior, and those edits affect presentation only. Form state, queries, project filters and project actions are retained. The runtime build applies seven asserted AST edits to the current client and server page, hashes the replacement client chunk and updates its routing references. No global CSS is changed.

Verification: repeated transitions through all three tabs, preserved create-form text, direct analysis/history URLs, 390px and 320px layouts, no uncaught errors. The title remains 20px on desktop; its geometry and the 48px tab bar remain identical across tabs. All 232 unrelated static assets matched the previous image byte-for-byte.

Current image: `aibeego-web:local-autopilot-tabs-20261208`. Keep `deploy/local-autopilot-tabs.yml` last in local Compose overrides. Deploy or roll back web only:

```powershell
python deploy/autopilot-tabs-20261208/apply-runtime.py
python deploy/autopilot-tabs-20261208/apply-runtime.py --rollback
```

The helper retains `aibeego-web:before-autopilot-tabs-20261208`, preserves the web environment and verifies all other service containers are unchanged. Reports and screenshots are in `tmp/autopilot-tabs-20261208/`. API and database are unchanged.
