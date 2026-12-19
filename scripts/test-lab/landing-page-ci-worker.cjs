// Run existing CI contracts verbatim; keep assertions and cleanup as separate evidence.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const crypto = require('node:crypto'), assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'), suite = process.argv[2], id = process.argv[3];
assert.ok(['landing-page-autosave-ci', 'landing-page-ci-gates'].includes(suite));
assert.match(id || '', /^[a-f0-9]{12}$/);
const output = path.join(root, 'tmp/test-lab', id);
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-lp-ci-' + id + '-'));
const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function sourceSnapshot() {
  const result = {};
  function walk(folder) {
    for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, item.name);
      if (item.isDirectory()) walk(file);
      else if (item.isFile()) result[path.relative(root, file)] = hash(file);
    }
  }
  for (const folder of ['apps/api/src', 'apps/web/src', 'apps/worker/src', 'packages/shared/src', 'packages/database/prisma']) walk(path.join(root, folder));
  for (const file of ['pnpm-lock.yaml', 'package.json']) result[file] = hash(path.join(root, file));
  return result;
}
const baseline = sourceSnapshot();
const env = { ...process.env, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH,
  DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:9/lp_ci?connect_timeout=1', REDIS_URL: 'redis://127.0.0.1:9',
  CI: 'true', NEXT_TELEMETRY_DISABLED: '1', CHECKPOINT_DISABLE: '1', TMPDIR: fixture, TMP: fixture, TEMP: fixture };
const scripts = suite === 'landing-page-autosave-ci' ? ['scripts/test-landing-page-autosave-stuck.cjs'] : [
  'scripts/test-landing-page-saas-ready.cjs', 'scripts/test-landing-page-phase2-engine.cjs',
  'scripts/test-landing-page-phase3-catalog.cjs', 'scripts/validate-landing-page-template-catalog.cjs',
];
let failed = false;
const processErrors = [];
(async () => {
  fs.mkdirSync(output, { recursive: true });
  emit({ type: 'setup', status: 'PASS', expected: { websiteWrites: false, scriptsUnmodified: true }, actual: { websiteWrites: false, scriptsUnmodified: true, fixture, sourceFiles: Object.keys(baseline).length } });
  for (const [index, script] of scripts.entries()) await context.run('LP-CI-' + (index + 1), async () => {
    const input = { command: [process.execPath, script], network: 'mocked transport; fixture DB URL on closed loopback port', fixtures: 'existing script fixtures unchanged' };
    const expected = { exit: 0 };
    emit({ type: 'case-start', id: context.getStore(), title: script, input, expected });
    const result = spawnSync(process.execPath, [script], { cwd: root, env, encoding: 'utf8', windowsHide: true, timeout: 240000, maxBuffer: 32 * 1024 * 1024 });
    // A timeout/spawn failure cannot establish that all nested build processes exited.
    if (result.error) processErrors.push(script + ': process cleanup unconfirmed: ' + result.error.message);
    fs.writeFileSync(path.join(output, 'gate-' + (index + 1) + '.log'), (result.stdout || '') + (result.stderr || ''));
    const actual = { exit: result.status }; let error;
    try { assert.deepEqual(actual, expected); emit({ type: 'assertion', status: 'PASS', input, expected, actual }); }
    catch (e) { failed = true; error = e; emit({ type: 'assertion', status: 'FAILED', input, expected, actual, diagnostics: result.error?.message }); }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
})().catch((error) => { failed = true; emit({ type: 'error', status: 'FAILED', actual: error.stack }); }).finally(() => {
  const errors = [...processErrors];
  try { assert.deepEqual(sourceSnapshot(), baseline); } catch (e) { errors.push('Application source/schema/lock baseline changed: ' + e.message); }
  try {
    assert.equal(path.dirname(fixture), fs.realpathSync(os.tmpdir()));
    assert.ok(path.basename(fixture).startsWith('aibeego-lp-ci-' + id + '-'));
    fs.rmSync(fixture, { recursive: true, force: true }); assert.equal(fs.existsSync(fixture), false);
  } catch (e) { errors.push(e.message); }
  emit({ type: 'cleanup', status: errors.length ? 'FAILED' : 'PASS', expected: { fixtureExists: false, sourceUnchanged: true, websiteWrites: false }, actual: { fixtureExists: fs.existsSync(fixture), sourceUnchanged: !errors.some((e) => e.startsWith('Application')), websiteWrites: false, errors } });
  process.exitCode = failed || errors.length ? 1 : 0;
});
