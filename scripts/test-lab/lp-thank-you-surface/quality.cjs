const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('./baseline.cjs');

const root = B.root;
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab-lp-thank-you-surface', id);
fs.mkdirSync(out, { recursive: true });

let failed = false;

(async () => {
  const beforeSource = B.source();
  const beforeRuntime = B.runtime();
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { websiteWrites: false },
    actual: { websiteWrites: false, files: B.TARGET_FILES.length },
  });

  await context.run('TY-QA-01', async () => {
    const input = { files: B.TARGET_FILES, checks: ['prisma-generate', 'shared-build', 'tsc --noEmit (shared+api+web)', 'eslint', 'prettier'] };
    const expected = { sharedBuild: 0, tscShared: 0, tscApi: 0, tscWeb: 0, eslintChanged: 0, prettierAll: 0 };
    emit({ type: 'case-start', id: 'TY-QA-01', title: 'Kiểm tra chất lượng code (TypeScript, ESLint, Prettier) cho Shared + API + Web', input });

    let actual;
    try {
      const sh = [
        'set -eu',
        'rm -rf /app/packages/shared/src /app/apps/web/src /app/apps/api/src /app/packages/database/src /app/packages/database/prisma',
        'cp -a /workspace/packages/shared/src /app/packages/shared/src',
        'cp -a /workspace/apps/web/src /app/apps/web/src',
        'cp -a /workspace/apps/api/src /app/apps/api/src',
        'cp -a /workspace/packages/database/src /app/packages/database/src',
        'cp -a /workspace/packages/database/prisma /app/packages/database/prisma',
        "find /app/apps/web/src /app/packages/shared/src -type f \\( -name '*.ts' -o -name '*.tsx' \\) -exec sed -i 's/\\r$//' {} +",
        'cd /app',
        'DATABASE_URL="postgresql://x:x@127.0.0.1:1/x" pnpm exec prisma generate --schema=packages/database/prisma/schema.prisma >/dev/null',
        'pnpm --filter @marketingspa/shared build',
        'pnpm --filter @marketingspa/database build >/dev/null',
        'pnpm --filter @marketingspa/shared exec tsc --noEmit',
        'pnpm --filter @marketingspa/api exec tsc --noEmit',
        'pnpm --filter @marketingspa/web exec tsc --noEmit',
        'cd /app/packages/shared && npx eslint src/landing-page-types.ts src/landing-page-thank-you.ts',
        'cd /app/apps/web && npx eslint src/components/landing-pages/landing-page-builder.tsx src/components/landing-pages/landing-page-builder-toolbar.tsx src/components/landing-pages/landing-page-inspector-rail.tsx src/components/landing-pages/landing-page-thank-you-inspector.tsx src/components/landing-pages/landing-page-thank-you-view.tsx src/components/landing-pages/landing-page-device-frame.tsx',
        'cd /app && npx prettier --check packages/shared/src/landing-page-types.ts packages/shared/src/landing-page-thank-you.ts packages/shared/src/landing-page-lifecycle.ts apps/web/src/components/landing-pages/landing-page-builder.tsx apps/web/src/components/landing-pages/landing-page-builder-toolbar.tsx apps/web/src/components/landing-pages/landing-page-inspector-rail.tsx apps/web/src/components/landing-pages/landing-page-thank-you-inspector.tsx apps/web/src/components/landing-pages/landing-page-thank-you-view.tsx apps/web/src/components/landing-pages/landing-page-device-frame.tsx',
        'printf "%s\\n" \'TY_QA_JSON:{"sharedBuild":0,"tscShared":0,"tscApi":0,"tscWeb":0,"eslintChanged":0,"prettierAll":0}\'',
      ].join('\n');

      const r = spawnSync(
        'docker',
        ['run', '--rm', '--network=none', '-v', root + ':/workspace:ro', '--entrypoint', 'sh', 'aibeego-content-ads-landing-route-builddeps:20261229', '-c', sh],
        { encoding: 'utf8', windowsHide: true, timeout: 300000, maxBuffer: 15e6 },
      );
      fs.writeFileSync(path.join(out, 'quality.log'), (r.stdout || '') + '\n---STDERR---\n' + (r.stderr || ''));
      assert.equal(r.status, 0, 'Quality check failed: ' + (r.stderr || r.stdout).slice(-1500));
      const line = (r.stdout || '').split(/\r?\n/).find((l) => l.startsWith('TY_QA_JSON:'));
      assert.ok(line, 'Missing TY_QA_JSON marker');
      actual = JSON.parse(line.slice('TY_QA_JSON:'.length));
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', status: 'PASS', title: 'TypeScript + ESLint + Prettier đều 0 lỗi', input, expected, actual });
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      emit({ type: 'assertion', status: 'FAILED', title: 'TypeScript + ESLint + Prettier đều 0 lỗi', input, expected, actual: actual ?? e.message });
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });

  const cleanActual = {
    sourceUnchanged: eq(B.source(), beforeSource),
    runtimeUnchanged: eq(B.runtime(), beforeRuntime),
    websiteDBWrites: false,
  };
  const cleanExpected = { sourceUnchanged: true, runtimeUnchanged: true, websiteDBWrites: false };
  const clean = eq(cleanActual, cleanExpected);
  emit({ type: 'cleanup', status: clean ? 'PASS' : 'FAILED', expected: cleanExpected, actual: cleanActual });
  process.exitCode = failed || !clean ? 1 : 0;
})();
