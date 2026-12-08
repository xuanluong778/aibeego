set -eu
work=/tmp/aibeego-cleanup-build
mkdir -p "$work"
test -f /workspace/.tmp/cleanup-validation/source-before.tar.gz || { echo "Run tools/create-build-snapshot.py first"; exit 1; }
tar -xzf /workspace/.tmp/cleanup-validation/source-before.tar.gz -C "$work"
ln -s /workspace/node_modules "$work/node_modules"
for package in apps/api apps/web apps/worker packages/shared packages/database packages/config; do
  cp -a "/workspace/$package/node_modules" "$work/$package/node_modules"
done
node /workspace/docs/reports/cleanup-execution-2026-11-28/tools/prisma-generate.cjs "$work" /results
CLEANUP_BUILD_STEPS=shared,database,api,worker node /workspace/docs/reports/cleanup-execution-2026-11-28/tools/build-check.cjs "$work" /results
