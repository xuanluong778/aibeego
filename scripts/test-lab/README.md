# Test Lab

Run `node scripts/test-lab/run.cjs <suite>`. The report opens at
http://127.0.0.1:4318; evidence is kept under `tmp/test-lab/<runId>/`.

This committed CI catalog contains four offline suites:

- `k3s-deploy-contract`: 33 offline configuration/orchestration/entry point/storage checks. Kubernetes,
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

Four `image-<api|worker|web|migrate>-smoke` suites each run one packaging check on the exact digest in `image-<component>.json`. Docker is required. The labelled temporary container has no network, a read-only root and fixture-only DB URL. API/Worker must load the generated Prisma engine and return P1001 for the unreachable fixture database; Web syntax/assets and migration CLI/schema are checked separately. Finally the container is removed and its absence verified. These are packaging checks, not application integration/HPA/load tests. Published images remain in the registry.

`proxy-chain` runs three real Express HTTP regressions on isolated loopback sockets. It verifies default one-hop compatibility, the two-hop K3s client IP and rejection of spoofed prefixes/invalid hop configuration. Finally each fixture listener is closed and checked; no business DB is used.

Linux image smoke also mounts a run-owned 0755 directory owned by the non-root CI runner, then checks exact fixture write/read/delete with API/Worker capabilities matching K3s. Finally it removes and verifies both the container and temporary directory. This never writes website uploads.
