Reproducibility tools for cleanup verification. Run from repository root.

Offline regression:
- plan.json is the exact list of 126 suites run.
- Mount the repository read-only at /workspace in a disposable Node 20 API image container.
- Mount a NEW results directory read/write at /results.
- Disable networking (--network none).
- Invoke node /workspace/docs/reports/cleanup-execution-2026-11-28/tools/run-offline.cjs /results.
- Set CLEANUP_TEST_TIMEOUT_MS=60000 for the post-cleanup timeout used.

Build validation:
- Run python docs/reports/cleanup-execution-2026-11-28/tools/create-build-snapshot.py first.
- Mount source read-only at /workspace and a NEW output directory at /results.
- Invoke sh /workspace/docs/reports/cleanup-execution-2026-11-28/tools/build-check.sh for the original build workflow.
- Invoke prisma-build-check.sh for generation of an isolated no-engine Prisma client and shared/database/API/worker checks.
- Source and real node_modules are read-only. Build output and regenerated client exist only in the disposable container.
- Remove the generated .tmp/cleanup-validation/source-before.tar.gz when finished.

Browser smoke:
- node docs/reports/cleanup-execution-2026-11-28/tools/browser-smoke.cjs
- Requires Windows Chrome, the retained .tmp/image-frame-qa Playwright package, and the local app on port 8080.
- Uses an ephemeral profile. No login or form submission.

Existing reports are evidence from this run; rerunning tools should use separate results directories.
