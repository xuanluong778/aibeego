set -eu
cp /workspace/apps/api/src/work-management/work-workspace.service.ts /qa/apps/api/src/work-management/work-workspace.service.ts
CLEANUP_BUILD_STEPS=shared,database,api node /workspace/docs/reports/cleanup-execution-2026-11-28/tools/build-check.cjs /qa /results
