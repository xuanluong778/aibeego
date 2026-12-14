const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { spawn } = require('node:child_process'),
  { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'),
  run = process.argv[2],
  label = 'aibeego.content-ads-build=' + run,
  name = 'content-ads-build-' + run,
  out = path.join(root, 'tmp/content-ads-studio/build');
let failed = false;
if (!/^[a-f0-9]{12}$/.test(run || '')) throw new Error('Invalid build run');
function command(cmd, args, timeout = 360000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: root,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Build timed out'));
    }, timeout);
    child.stdout.on('data', (b) => {
      output += b;
    });
    child.stderr.on('data', (b) => {
      output += b;
    });
    child.once('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      resolve({ code, output });
    });
  });
}
async function test(id, title, input, expected, fn) {
  await context.run(id, async () => {
    emit({
      type: 'case-start',
      id,
      title,
      input,
      layer: 'Production compiler; isolated output; no provider or website DB',
    });
    let error, actual;
    try {
      actual = await fn();
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
    } catch (e) {
      failed = true;
      error = e;
      emit({
        type: 'assertion',
        title,
        input,
        expected,
        actual: actual || e.message,
        status: 'FAILED',
      });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
async function main() {
  fs.mkdirSync(out, { recursive: true });
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { databaseUsed: false },
    actual: { databaseUsed: false, buildOutput: out },
  });
  await test(
    'CASBUILD-01',
    'API compile/emit có decorator metadata và kiểm tra kiểu',
    { command: 'typecheck.cjs --emit' },
    { exit: 0, emitted: true },
    async () => {
      const r = await command(process.execPath, [
        'scripts/test-lab/studio/typecheck.cjs',
        '--emit',
      ]);
      fs.writeFileSync(path.join(out, 'api-build.log'), r.output);
      return {
        exit: r.code,
        emitted: fs.existsSync(
          path.join(out, 'api/content-marketing/content-ads-studio/studio.module.js'),
        ),
      };
    },
  );
  await test(
    'CASBUILD-02',
    'Next.js production build trang Content Ads Studio',
    { network: 'none', source: 'current feature with imported dependencies' },
    { exit: 0, staticFiles: true },
    async () => {
      const r = await command('docker', [
        'run',
        '--rm',
        '--name',
        name,
        '--label',
        label,
        '--network',
        'none',
        '--cpus',
        '2',
        '--memory',
        '3g',
        '--mount',
        `type=bind,source=${root},target=/workspace,readonly`,
        '--mount',
        `type=bind,source=${out},target=/out`,
        '--entrypoint',
        'node',
        'aibeego9999-build:20261203-92e05e9',
        '/workspace/scripts/test-lab/studio/build-web.cjs',
      ]);
      fs.writeFileSync(path.join(out, 'web-build.log'), r.output);
      return { exit: r.code, staticFiles: fs.existsSync(path.join(out, 'web/BUILD_ID')) };
    },
  );
}
(process.argv.includes('--cleanup-only') ? Promise.resolve() : main())
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(async () => {
    const r = await command('docker', ['ps', '-aq', '--filter', 'label=' + label]);
    const ids = r.output.trim().split(/\s+/).filter(Boolean);
    if (ids.length) await command('docker', ['rm', '-f', ...ids]);
    const after = await command('docker', ['ps', '-aq', '--filter', 'label=' + label]);
    const clean = after.code === 0 && !after.output.trim();
    emit({
      type: 'cleanup',
      status: clean ? 'PASS' : 'FAILED',
      expected: { ownedContainers: '', databaseUsed: false },
      actual: { ownedContainers: after.output.trim(), databaseUsed: false, evidenceRetained: out },
    });
    process.exitCode = failed || !clean ? 1 : 0;
  });
