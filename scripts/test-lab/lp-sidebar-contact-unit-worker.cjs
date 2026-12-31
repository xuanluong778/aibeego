const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { emit } = require('./events.cjs');

const id = process.argv.find((a) => /^[a-f0-9]{12}$/.test(a)) || '';
assert.match(id, /^[a-f0-9]{12}$/);

const root = path.resolve(__dirname, '../..');
const outDir = path.join(root, 'tmp/test-lab', id);
const label = 'aibeego.lp-sidebar-contact-unit=' + id;
const containerName = 'lp-sc-unit-' + id;
const IMAGE = 'aibeego9999-build:20261203-92e05e9';

function docker(args, allowFail = false) {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 180000,
    maxBuffer: 16 * 1024 * 1024,
  });
  if ((r.error || r.status) && !allowFail) {
    throw Error(r.error?.message || r.stdout + r.stderr);
  }
  return r;
}

if (process.argv.includes('--cleanup-only')) {
  const errors = [];
  let containers = 'UNKNOWN';
  try {
    const ids = docker(['ps', '-aq', '--filter', 'label=' + label], true)
      .stdout.trim()
      .split(/\s+/)
      .filter(Boolean);
    if (ids.length) docker(['rm', '-f', ...ids], true);
    containers = docker(['ps', '-aq', '--filter', 'label=' + label], true).stdout.trim();
  } catch (e) {
    errors.push(e.message);
  }
  const clean = !containers && !errors.length;
  emit({
    type: 'cleanup',
    status: clean ? 'PASS' : 'FAILED',
    expected: { containers: '', websiteWrites: false, errors: [] },
    actual: { containers, websiteWrites: false, errors },
  });
  process.exitCode = clean ? 0 : 1;
} else {
  let failed = false;
  try {
    fs.mkdirSync(outDir, { recursive: true });
    emit({
      type: 'setup',
      status: 'PASS',
      input: { image: IMAGE, network: 'none', mount: 'readonly' },
      expected: { websiteWrites: false },
      actual: { websiteWrites: false },
    });

    const cmd = [
      'cd /workspace/packages/database',
      '&& unset LP_API_BASE LP_WEB_BASE',
      '&& NODE_PATH=/app/node_modules:/app/packages/database/node_modules:/app/packages/shared/node_modules:/app/apps/api/node_modules:/app/apps/web/node_modules',
      '/app/packages/database/node_modules/.bin/tsx --test',
      '--test-reporter=spec',
      '/workspace/tests/landing-page/sidebar-contact/*.test.ts',
    ].join(' ');

    const res = docker(
      [
        'run',
        '--name',
        containerName,
        '--label',
        label,
        '--network',
        'none',
        '--mount',
        `type=bind,source=${root},target=/workspace,readonly`,
        IMAGE,
        'sh',
        '-c',
        cmd,
      ],
      true,
    );

    const logText = (res.stdout || '') + '\n' + (res.stderr || '');
    fs.writeFileSync(path.join(outDir, 'unit-artifact.log'), logText);

    let eventCount = 0;
    for (const line of logText.split(/\r?\n/)) {
      if (line.startsWith('LAB_EVENT ')) {
        process.stdout.write(line + '\n');
        eventCount++;
      }
    }
    if (res.status !== 0 || eventCount === 0) {
      failed = true;
      emit({
        type: 'error',
        status: 'FAILED',
        actual: `Unit container exited ${res.status} with ${eventCount} LAB_EVENT lines. See tmp/test-lab/${id}/unit-artifact.log`,
      });
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.message });
  } finally {
    const errors = [];
    let containers = 'UNKNOWN';
    try {
      const ids = docker(['ps', '-aq', '--filter', 'label=' + label], true)
        .stdout.trim()
        .split(/\s+/)
        .filter(Boolean);
      if (ids.length) docker(['rm', '-f', ...ids], true);
      containers = docker(['ps', '-aq', '--filter', 'label=' + label], true).stdout.trim();
    } catch (e) {
      errors.push(e.message);
    }
    const clean = !containers && !errors.length;
    emit({
      type: 'cleanup',
      status: clean ? 'PASS' : 'FAILED',
      expected: { containers: '', websiteWrites: false, errors: [] },
      actual: { containers, websiteWrites: false, errors },
    });
    process.exitCode = failed || !clean ? 1 : 0;
  }
}
