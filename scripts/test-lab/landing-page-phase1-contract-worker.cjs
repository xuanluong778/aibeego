const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { emit } = require('./events.cjs');

const id = process.argv.find((a) => /^[a-f0-9]{12}$/.test(a)) || '';
assert.match(id, /^[a-f0-9]{12}$/);

const root = path.resolve(__dirname, '../..');
const outDir = path.join(root, 'tmp/test-lab', id);
const label = 'aibeego.landing-page-phase1-contract=' + id;
const containerName = 'lp-p1-contract-' + id;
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

function readWebsiteBaseline() {
  try {
    return execFileSync('docker', ['ps', '--format', '{{.Names}}|{{.Image}}|{{.ID}}'], {
      encoding: 'utf8',
      windowsHide: true,
    })
      .trim()
      .split(/\r?\n/)
      .filter((l) => /marketingspa|aibeego/.test(l))
      .sort();
  } catch {
    return [];
  }
}

if (process.argv.includes('--cleanup-only')) {
  let containers = 'UNKNOWN';
  const errors = [];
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
  let baseline = [];
  try {
    fs.mkdirSync(outDir, { recursive: true });
    baseline = readWebsiteBaseline();
    emit({
      type: 'setup',
      status: 'PASS',
      input: { image: IMAGE, network: 'none', mount: 'readonly', baselineContainers: baseline.length },
      expected: { websiteWrites: false },
      actual: { websiteWrites: false, baselineContainers: baseline.length },
    });

    const cmd = [
      'cd /workspace/packages/database',
      '&& unset LP_API_BASE LP_WEB_BASE',
      '&& NODE_PATH=/app/node_modules:/app/packages/database/node_modules:/app/packages/shared/node_modules:/app/apps/api/node_modules',
      '/app/packages/database/node_modules/.bin/tsx --test',
      '--test-reporter=/workspace/scripts/test-lab/landing-page-phase1-reporter.cjs',
      '/workspace/tests/landing-page/phase1/LPB1-phase1-contract.test.ts',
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
    fs.writeFileSync(path.join(outDir, 'phase1-contract.log'), logText);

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
        actual: `Phase1 contract container exited ${res.status} with ${eventCount} events. Log: tmp/test-lab/${id}/phase1-contract.log`,
      });
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.message });
  } finally {
    const errors = [];
    let containers = 'UNKNOWN';
    let websiteBaselineUnchanged = false;
    try {
      const ids = docker(['ps', '-aq', '--filter', 'label=' + label], true)
        .stdout.trim()
        .split(/\s+/)
        .filter(Boolean);
      if (ids.length) docker(['rm', '-f', ...ids], true);
      containers = docker(['ps', '-aq', '--filter', 'label=' + label], true).stdout.trim();
      websiteBaselineUnchanged =
        JSON.stringify(readWebsiteBaseline()) === JSON.stringify(baseline);
    } catch (e) {
      errors.push(e.message);
    }
    const clean = !containers && websiteBaselineUnchanged && !errors.length;
    emit({
      type: 'cleanup',
      status: clean ? 'PASS' : 'FAILED',
      expected: { containers: '', websiteWrites: false, websiteBaselineUnchanged: true, errors: [] },
      actual: { containers, websiteWrites: false, websiteBaselineUnchanged, errors },
    });
    process.exitCode = failed || !clean ? 1 : 0;
  }
}
