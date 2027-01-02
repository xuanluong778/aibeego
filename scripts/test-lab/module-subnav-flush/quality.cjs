const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('../events.cjs');
const B = require('../content-ads-rewrite-repair/baseline.cjs');

const root = path.resolve(__dirname, '../../..');
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const out = path.join(root, 'tmp/test-lab-module-subnav-flush', id);
fs.mkdirSync(out, { recursive: true });

const files = [
  'apps/web/src/components/layout/module-context-subnav.tsx',
  'apps/web/src/components/content-seo/content-ai-workspace.tsx',
  'apps/web/src/app/(app)/landing-pages/pages/page.tsx',
  'apps/web/src/components/business-goals/ad-performance-kpi.tsx',
];
const shaAll = () =>
  Object.fromEntries(
    files.map((f) => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex')]),
  );

const beforeSource = shaAll();
const beforeRuntime = B.runtime();
const containerName = 'module-subnav-flush-qa-' + id;
let failed = false;

(async () => {
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { websiteWrites: false },
    actual: { websiteWrites: false, files },
  });

  await context.run('FLUSH-QA', async () => {
    const input = { files, checks: ['eslint', 'prettier', 'tsc --noEmit'] };
    const expected = { eslint: 0, prettier: 0, tsc: 0 };
    emit({ type: 'case-start', id: 'FLUSH-QA', title: 'ESLint, Prettier và TypeScript --noEmit trong Docker offline', input });
    try {
      const sh = [
        'set -e',
        'rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/packages/config',
        'mkdir -p /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/packages/config',
        'cp -r /workspace/apps/web/src/. /app/apps/web/src/',
        'cp -r /workspace/apps/api/src/. /app/apps/api/src/',
        'cp -r /workspace/packages/shared/src/. /app/packages/shared/src/',
        'cp -r /workspace/packages/config/. /app/packages/config/',
        'cp /workspace/apps/web/tsconfig.json /workspace/apps/web/next.config.js /app/apps/web/',
        "find /app/apps/web/src /app/apps/api/src /app/packages/shared/src -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} +",
        'pnpm exec eslint apps/web/src/components/layout/module-context-subnav.tsx apps/web/src/components/content-seo/content-ai-workspace.tsx "apps/web/src/app/(app)/landing-pages/pages/page.tsx" apps/web/src/components/business-goals/ad-performance-kpi.tsx',
        'pnpm exec prettier --check apps/web/src/components/layout/module-context-subnav.tsx apps/web/src/components/content-seo/content-ai-workspace.tsx "apps/web/src/app/(app)/landing-pages/pages/page.tsx" apps/web/src/components/business-goals/ad-performance-kpi.tsx',
        'pnpm --filter @marketingspa/shared build >/dev/null',
        'pnpm --filter @marketingspa/web exec tsc --noEmit',
        `printf '%s\\n' 'QA_JSON_RESULT:{"eslint":0,"prettier":0,"tsc":0}'`,
      ].join('\n');

      const r = spawnSync(
        'docker',
        [
          'run',
          '--rm',
          '--network',
          'none',
          '--name',
          containerName,
          '-v',
          root + ':/workspace:ro',
          '--entrypoint',
          'sh',
          'aibeego-content-ads-landing-route-builddeps:20261229',
          '-c',
          sh,
        ],
        { encoding: 'utf8', windowsHide: true, timeout: 300000, maxBuffer: 12000000 },
      );
      fs.writeFileSync(path.join(out, 'quality.log'), (r.stdout || '') + '\n' + (r.stderr || ''));
      if (r.status !== 0) throw new Error(r.stderr || r.stdout || 'Quality check failed');
      const m = (r.stdout || '').match(/QA_JSON_RESULT:(\{.*\})/);
      const actual = m ? JSON.parse(m[1]) : { status: r.status };
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', title: 'ESLint, Prettier, TypeScript', input, expected, actual, status: 'PASS' });
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      emit({ type: 'assertion', title: 'ESLint, Prettier, TypeScript', input, expected, actual: e.message, status: 'FAILED' });
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });
})()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  })
  .finally(() => {
    const errors = [];
    spawnSync('docker', ['rm', '-f', containerName], { windowsHide: true, stdio: 'ignore' });
    const rem = spawnSync('docker', ['ps', '-aq', '--filter', 'name=^/' + containerName + '$'], {
      encoding: 'utf8',
      windowsHide: true,
    });
    if (rem.status !== 0 || rem.stdout.trim()) errors.push('Owned QA container remains');
    try {
      assert.deepEqual(shaAll(), beforeSource);
    } catch {
      errors.push('Source changed during QA');
    }
    try {
      assert.deepEqual(B.runtime(), beforeRuntime);
    } catch {
      errors.push('Website runtime changed during QA');
    }
    emit({
      type: 'cleanup',
      status: errors.length ? 'FAILED' : 'PASS',
      expected: { ownedContainers: 0, sourceUnchanged: true, runtimeUnchanged: true },
      actual: { ownedContainers: rem.stdout.trim() ? 1 : 0, errors },
    });
    process.exitCode = failed || errors.length ? 1 : 0;
  });
