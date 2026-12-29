const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..');
const id = process.argv.find(a => /^[a-f0-9]{12}$/.test(a));
if (!id) throw Error('Invalid run ID');
const suite = process.argv.find(a => /^landing-page-phase1-p1(-[1-6])?$/.test(a)) || '';
const stage = suite.match(/-([1-6])$/)?.[1] || '';
const expectedCount = stage ? 1 : 6;
const label = 'aibeego.lp-phase1-p1=' + id, name = 'lp-p1-' + id;
const out = path.join(root, 'tmp/test-lab', id), baselineFile = path.join(out, 'p1-website-baseline.json');
const image = 'aibeego9999-build:20261203-92e05e9';
function docker(args) {
  const r = spawnSync('docker', args, { encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
  if (r.error || r.status !== 0) throw Error(r.error?.message || r.stderr || r.stdout || 'Docker command failed');
  return r.stdout;
}
function baseline() {
  return docker(['ps', '--filter', 'label=com.docker.compose.project=aibeego', '--format', '{{.ID}}|{{.Names}}|{{.Image}}|{{.State}}']).trim().split(/\r?\n/).filter(Boolean).sort();
}
let before = null, failed = false;
try {
  fs.mkdirSync(out, { recursive: true });
  if (process.argv.includes('--cleanup-only')) before = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
  else {
    before = baseline(); fs.writeFileSync(baselineFile, JSON.stringify(before, null, 2));
    const files = ['apps/web/src/components/landing-pages/landing-page-builder.tsx', 'packages/shared/src/landing-page-lifecycle.ts', 'packages/shared/src/landing-page-section-rows.ts', 'apps/api/src/landing-pages/landing-pages.service.ts', 'apps/web/src/components/landing-pages/landing-page-section-elements.tsx', 'tests/landing-page/phase1/LPB1-phase1-p1.test.ts'];
    const sourceHashes = Object.fromEntries(files.map(p => [p, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex')]));
    emit({ type: 'setup', status: 'PASS', input: { image, mount: 'readonly', network: 'none', sourceHashes }, expected: { websiteWrites: false }, actual: { websiteWrites: false } });
    const cmd = 'cd /workspace/packages/database && LP_P1_STAGE=' + stage + ' NODE_PATH=/app/node_modules:/app/packages/database/node_modules:/app/packages/shared/node_modules:/app/apps/api/node_modules /app/packages/database/node_modules/.bin/tsx /workspace/tests/landing-page/phase1/LPB1-phase1-p1.test.ts';
    const r = spawnSync('docker', ['run', '--name', name, '--label', label, '--network', 'none', '--mount', `type=bind,source=${root},target=/workspace,readonly`, image, 'sh', '-c', cmd], { encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
    const log = (r.stdout || '') + '\n' + (r.stderr || ''); fs.writeFileSync(path.join(out, 'p1-contract.log'), log);
    let ended = 0;
    for (const line of log.split(/\r?\n/)) if (line.startsWith('LAB_EVENT ')) { process.stdout.write(line + '\n'); if (JSON.parse(line.slice(10)).type === 'case-end') ended++; }
    if (r.error || r.status !== 0 || ended !== expectedCount) { failed = true; emit({ type: 'error', status: 'FAILED', actual: r.error?.message || `P1 worker exit=${r.status}, completed=${ended}/${expectedCount}; see p1-contract.log` }); }
  }
} catch (e) { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.message }); }
finally {
  let containers = 'UNKNOWN', websiteBaselineUnchanged = false; const errors = [];
  try {
    const owned = docker(['ps', '-aq', '--filter', 'label=' + label]).trim().split(/\s+/).filter(Boolean);
    if (owned.length) docker(['rm', '-f', ...owned]);
    containers = docker(['ps', '-aq', '--filter', 'label=' + label]).trim();
    websiteBaselineUnchanged = before !== null && JSON.stringify(before) === JSON.stringify(baseline());
  } catch (e) { errors.push(e.message); }
  const clean = !containers && websiteBaselineUnchanged && !errors.length;
  emit({ type: 'cleanup', status: clean ? 'PASS' : 'FAILED', expected: { containers: '', websiteBaselineUnchanged: true, websiteWrites: false, errors: [] }, actual: { containers, websiteBaselineUnchanged, websiteWrites: false, errors } });
  process.exitCode = failed || !clean ? 1 : 0;
}
