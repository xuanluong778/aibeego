# Test Lab

Run `node scripts/test-lab/run.cjs <suite>`. The report opens at
http://127.0.0.1:4318; evidence is kept under `tmp/test-lab/<runId>/`.

This committed CI catalog contains three suites:

- `k3s-deploy-contract`: 27 offline configuration/orchestration checks. Kubernetes,
  database backup and public smoke are fixtures; it does not install K3s or test real HPA.
- `unit-1-4`: 11 source security regressions with fake DB/mail and temporary files.
- `unit-5-9`: 17 source security regressions with fake DB/token boundaries and temporary files.

Every run records assertions and cleanup separately. Failed tests remain failed;
cleanup recovery does not rerun a test. Temporary fixtures are isolated and removed
in finally/exit handlers; the live website database is never restored for cleanup.
These checks do not represent execution of the full design-case catalog.

Python 3.12+, PyYAML 6.0.3 and Node.js are required for the K3s suite. The source
regressions also need workspace dependencies installed and shared/Prisma generated.

If another checkout's Test Lab is already listening on 4318, do not submit this
checkout's tests to that server. Use a separate server port, or stop only an idle
server whose process path has been verified before starting this checkout's server.
