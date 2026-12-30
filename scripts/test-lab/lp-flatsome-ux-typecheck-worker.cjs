const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const B = require('./content-ads-rewrite-repair/baseline.cjs');

const id = process.argv[3];
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(B.root, 'tmp/test-lab-lp-flatsome-ux', id);
fs.mkdirSync(out, { recursive: true });

const targets = [
  ...new Set([
    ...require('./lp-canonical-rows/product-files.json'),
    'apps/web/src/components/landing-pages/landing-page-blank-starter-block.tsx',
    'apps/web/src/components/landing-pages/landing-page-local-service-blocks.tsx',
    'apps/web/src/components/landing-pages/landing-page-website-blocks.tsx',
    'apps/web/src/components/landing-pages/landing-page-restaurant-blocks.tsx',
    'apps/web/src/components/landing-pages/landing-page-section-settings.ts',
    'apps/web/src/components/landing-pages/landing-page-section-settings-panel.tsx',
    'apps/web/src/components/landing-pages/landing-page-title-presets.tsx',
    'apps/web/src/components/landing-pages/landing-page-inspector-text-content.tsx',
  ]),
];

const beforeRuntime = B.runtime();
let failed = false;
const name = 'lp-flatsome-type-' + id;
const output = path.join(out, 'typecheck');
fs.mkdirSync(output, { recursive: true });

(async () => {
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { websiteWrites: false, targetCount: targets.length },
    actual: { websiteWrites: false, targetCount: targets.length },
  });
  await context.run('FLATSOME-TYPE-01', async () => {
    const input = { targets, compiler: 'TypeScript --noEmit', network: 'none', websiteDB: false };
    const expected = { targetErrors: [] };
    emit({
      type: 'case-start',
      id: 'FLATSOME-TYPE-01',
      title: 'TypeScript noEmit cho toàn bộ 28 file Builder/Shared chỉnh sửa',
      input,
      expected,
    });
    let actual;
    let err;
    try {
      const r = spawnSync(
        'docker',
        [
          'run',
          '--rm',
          '--name',
          name,
          '--network',
          'none',
          '-e',
          'LP_TYPECHECK_FILES=' + JSON.stringify(targets),
          '--mount',
          'type=bind,source=' + B.root + ',target=/workspace,readonly',
          '--mount',
          'type=bind,source=' + output + ',target=/output',
          'aibeego9999-build:20261203-92e05e9',
          'node',
          '/workspace/scripts/test-lab/lp-canonical-rows/typecheck-linux.cjs',
        ],
        { encoding: 'utf8', windowsHide: true, timeout: 360000, maxBuffer: 12e6 },
      );
      fs.writeFileSync(path.join(out, 'typecheck.log'), (r.stdout || '') + (r.stderr || ''));
      assert.equal(r.status, 0, 'Typecheck process exited non-zero: ' + (r.stderr || '').slice(-600));
      const line = (r.stdout || '').split(/\r?\n/).find((s) => s.startsWith('P0_TYPE_RESULT '));
      assert(line, 'Missing P0_TYPE_RESULT output');
      const parsed = JSON.parse(line.slice(15));
      actual = { targetErrors: parsed.targetErrors };
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', status: 'PASS', input, expected, actual });
    } catch (e) {
      failed = true;
      err = e;
      emit({
        type: 'assertion',
        status: 'FAILED',
        input,
        expected,
        actual: actual || { error: e.message },
      });
    }
    emit({ type: 'case-end', status: err ? 'FAILED' : 'PASS', error: err?.message });
  });
})().finally(() => {
  const errors = [];
  let absent = false;
  let runtimeUnchanged = false;
  try {
    spawnSync('docker', ['rm', '-f', name], { windowsHide: true, stdio: 'ignore' });
    absent = !B.docker(['ps', '-aq', '--filter', 'name=^/' + name + '$']);
    runtimeUnchanged = JSON.stringify(B.runtime()) === JSON.stringify(beforeRuntime);
  } catch (e) {
    errors.push(e.message);
  }
  const clean = absent && runtimeUnchanged && !errors.length;
  emit({
    type: 'cleanup',
    status: clean ? 'PASS' : 'FAILED',
    expected: { containerAbsent: true, runtimeUnchanged: true, websiteWrites: false, errors: [] },
    actual: { containerAbsent: absent, runtimeUnchanged, websiteWrites: false, errors },
  });
  process.exitCode = failed || !clean ? 1 : 0;
});
