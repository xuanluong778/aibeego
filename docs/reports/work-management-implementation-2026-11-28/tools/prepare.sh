set -eu
mkdir -p /qa
# disposable code snapshot only; no application data or secrets
 tar -xzf /workspace/.tmp/work-management-upgrade/source.tar.gz -C /qa
for p in apps/api apps/web apps/worker packages/shared packages/database packages/config; do
 test -d /qa/$p/node_modules || cp -a /workspace/$p/node_modules /qa/$p/node_modules
done
node /workspace/docs/reports/work-management-implementation-2026-11-28/tools/prepare-prisma.cjs
