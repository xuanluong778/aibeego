const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..');
const id = process.argv.find((a) => /^[a-f0-9]{12}$/.test(a));
if (!id) throw Error('Invalid run ID');
const label = 'aibeego.lp-phase2-subtree=' + id,
  name = 'lp-phase2-subtree-' + id;
const out = path.join(root, 'tmp/test-lab', id),
  baselineFile = path.join(out, 'nested-website-baseline.json');
const image = 'aibeego9999-build:20261203-92e05e9';
const profiles = {
  'landing-page-phase2-subtree-source': ['LPB2-data-subtree.test.ts', 'LPB2-G02-SUB'],
  'landing-page-phase2-lock-source': ['LPB2-lock-contract.test.ts', 'LPB2-G02-LOCK'],
  'landing-page-phase2-interaction-source': ['LPB2-interaction-contract.test.ts', 'LPB2-G04-INT'],
  'landing-page-phase2-history-source': ['LPB2-history-contract.test.ts', 'LPB2-G05-HIST'],
  'landing-page-phase2-library-source': ['LPB2-library-contract.test.ts', 'LPB2-G08-LIB'],
};
const profile = profiles[process.argv.find((arg) => Object.hasOwn(profiles, arg))];
if (!profile) throw Error('Unknown source suite');
const entry = 'tests/landing-page/phase2/' + profile[0], prefix = profile[1];
const expectedIds = [1, 2, 3].map((n) => prefix + String(n).padStart(2, '0'));
function docker(args) {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 180000,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (r.error || r.status !== 0)
    throw Error(r.error?.message || r.stderr || r.stdout || 'Docker command failed');
  return r.stdout;
}
function baseline() {
  return docker([
    'ps',
    '--filter',
    'label=com.docker.compose.project=aibeego',
    '--format',
    '{{.ID}}|{{.Names}}|{{.Image}}|{{.State}}',
  ])
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .sort();
}
let before = null,
  failed = false;
try {
  fs.mkdirSync(out, { recursive: true });
  if (process.argv.includes('--cleanup-only'))
    before = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
  else {
    before = baseline();
    fs.writeFileSync(baselineFile, JSON.stringify(before, null, 2));
    const files = [
      'apps/web/src/components/landing-pages/landing-page-builder.tsx',
      'packages/shared/src/landing-page-lifecycle.ts',
      'packages/shared/src/landing-page-section-rows.ts',
      'apps/web/src/components/landing-pages/landing-page-canvas-groups.ts',
      'apps/web/src/components/landing-pages/landing-page-canvas-selection.ts',
      'apps/web/src/components/landing-pages/landing-page-sidebar-dnd.ts',
      'apps/web/src/components/landing-pages/landing-page-section-insert-target.ts',
      'apps/web/src/components/landing-pages/landing-page-add-components-panel.tsx',
      'apps/web/src/components/landing-pages/landing-page-section-elements.tsx',
      entry,
    ];
    const sourceHashes = Object.fromEntries(
      files.map((p) => [
        p,
        crypto
          .createHash('sha256')
          .update(fs.readFileSync(path.join(root, p)))
          .digest('hex'),
      ]),
    );
    emit({
      type: 'setup',
      status: 'PASS',
      input: { image, mount: 'readonly', network: 'none', sourceHashes, entry, expectedIds },
      expected: { websiteWrites: false },
      actual: { websiteWrites: false },
    });
    const cmd =
      'cd /workspace/packages/database && NODE_PATH=/app/node_modules:/app/packages/database/node_modules:/app/packages/shared/node_modules:/app/apps/api/node_modules /app/packages/database/node_modules/.bin/tsx /workspace/' + entry;
    const r = spawnSync(
      'docker',
      [
        'run',
        '--name',
        name,
        '--label',
        label,
        '--network',
        'none',
        '--mount',
        `type=bind,source=${root},target=/workspace,readonly`,
        image,
        'sh',
        '-c',
        cmd,
      ],
      { encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 16 * 1024 * 1024 },
    );
    const log = (r.stdout || '') + '\n' + (r.stderr || '');
    fs.writeFileSync(path.join(out, 'phase2-subtree-contract.log'), log);
    const ended = [];
    for (const line of log.split(/\r?\n/))
      if (line.startsWith('LAB_EVENT ')) {
        process.stdout.write(line + '\n');
        const event = JSON.parse(line.slice(10));
        if (event.type === 'case-end') ended.push(event.caseId);
      }
    if (r.error || r.status !== 0 || JSON.stringify(ended) !== JSON.stringify(expectedIds)) {
      failed = true;
      emit({
        type: 'error',
        status: 'FAILED',
        actual:
          r.error?.message ||
          `Source worker exit=${r.status}, completed=${JSON.stringify(ended)}, expected=${JSON.stringify(expectedIds)}; see phase2-subtree-contract.log`,
      });
    }
  }
} catch (e) {
  failed = true;
  emit({ type: 'error', status: 'FAILED', actual: e.message });
} finally {
  let containers = 'UNKNOWN',
    websiteBaselineUnchanged = false;
  const errors = [];
  try {
    const owned = docker(['ps', '-aq', '--filter', 'label=' + label])
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (owned.length) docker(['rm', '-f', '-v', ...owned]);
    containers = docker(['ps', '-aq', '--filter', 'label=' + label]).trim();
    websiteBaselineUnchanged =
      before !== null && JSON.stringify(before) === JSON.stringify(baseline());
  } catch (e) {
    errors.push(e.message);
  }
  const clean = !containers && websiteBaselineUnchanged && !errors.length;
  emit({
    type: 'cleanup',
    status: clean ? 'PASS' : 'FAILED',
    expected: { containers: '', websiteBaselineUnchanged: true, websiteWrites: false, errors: [] },
    actual: { containers, websiteBaselineUnchanged, websiteWrites: false, errors },
  });
  process.exitCode = failed || !clean ? 1 : 0;
}
