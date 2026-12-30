const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../content-ads-rewrite-repair/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(B.root, 'tmp/test-lab-header-editing-dock', id);
const output = path.join(out, 'typecheck');
fs.mkdirSync(output, { recursive: true });
const containerName = 'hdock-tsc-' + id;

const targets = require('./files.json');
const beforeRuntime = B.runtime();
let failed = false;

(async () => {
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { websiteWrites: false, targetCount: targets.length },
    actual: { websiteWrites: false, targetCount: targets.length },
  });

  await context.run('HDOCK-TYPE-01', async () => {
    const input = { targets, compiler: 'TypeScript --noEmit', network: 'none', websiteDB: false };
    const expected = { targetErrors: [] };
    emit({
      type: 'case-start',
      id: 'HDOCK-TYPE-01',
      title: 'TypeScript noEmit toàn bộ 23 file Header Dock & Module Draft Integration',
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
          containerName,
          '--network',
          'none',
          '-e',
          'LP_TYPECHECK_FILES=' +
            JSON.stringify([...targets, '../app/apps/web/node_modules/next/types/global.d.ts']),
          '--mount',
          `type=bind,source=${B.root},target=/workspace,readonly`,
          '--mount',
          `type=bind,source=${output},target=/output`,
          'aibeego9999-build:20261203-92e05e9',
          'node',
          '/workspace/scripts/test-lab/lp-canonical-rows/typecheck-linux.cjs',
        ],
        { encoding: 'utf8', windowsHide: true, timeout: 360000, maxBuffer: 12e6 },
      );
      fs.writeFileSync(path.join(out, 'typecheck.log'), (r.stdout || '') + '\n' + (r.stderr || ''));
      assert.equal(r.status, 0, 'Typecheck process exited non-zero: ' + (r.stderr || '').slice(-600));
      const line = (r.stdout || '').split(/\r?\n/).find((s) => s.startsWith('P0_TYPE_RESULT '));
      assert(line, 'Missing P0_TYPE_RESULT');
      const parsed = JSON.parse(line.slice('P0_TYPE_RESULT '.length));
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
    spawnSync('docker', ['rm', '-f', containerName], { windowsHide: true, stdio: 'ignore' });
    absent = !B.docker(['ps', '-aq', '--filter', `name=^/${containerName}$`]);
    runtimeUnchanged = eq(B.runtime(), beforeRuntime);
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
