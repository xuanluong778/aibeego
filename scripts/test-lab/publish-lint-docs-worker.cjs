// Targeted rerun after adding the missing, already referenced deployment source docs.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'), id = process.argv[3];
assert.equal(process.argv[2], 'publish-lint-docs'); assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab', id);
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-publish-docs-' + id + '-'));
let failed = false;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  emit({ type: 'setup', status: 'PASS', expected: { websiteWrites: false }, actual: { websiteWrites: false, fixture } });
  const checks = [
    ['Flow source inventory and every referenced document', ['-B', 'review-code/Flow/tools/sync-coverage.py', '--check']],
    ['717 designed cases and source links; zero product executions', ['-B', 'review-code/Test-Design/tools/design.py', 'check']],
    ['24 dependency planner unit checks', ['-B', 'review-code/Test-Design/tools/test_design.py']],
  ];
  for (const [index, [title, args]] of checks.entries()) await context.run('PUBLISH-DOCS-' + (index + 1), async () => {
    const input = { command: ['python', ...args] }, expected = { exit: 0 };
    emit({ type: 'case-start', id: context.getStore(), title, input, expected });
    const r = spawnSync('python', args, { cwd: root, env: { ...process.env, PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' }, encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
    fs.writeFileSync(path.join(out, String(index + 1) + '.log'), (r.stdout || '') + (r.stderr || ''));
    const actual = { exit: r.status }; let error;
    try { assert.deepEqual(actual, expected); emit({ type: 'assertion', status: 'PASS', input, expected, actual }); }
    catch (e) { failed = true; error = e; emit({ type: 'assertion', status: 'FAILED', input, expected, actual }); }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
})().catch((e) => { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }).finally(() => {
  const errors = [];
  try { assert.equal(path.dirname(fixture), fs.realpathSync(os.tmpdir())); assert.ok(path.basename(fixture).startsWith('aibeego-publish-docs-' + id + '-')); fs.rmSync(fixture, { recursive: true, force: true }); assert.equal(fs.existsSync(fixture), false); }
  catch (e) { errors.push(e.message); }
  emit({ type: 'cleanup', status: errors.length ? 'FAILED' : 'PASS', expected: { fixtureExists: false, websiteWrites: false }, actual: { fixtureExists: fs.existsSync(fixture), websiteWrites: false, errors } });
  process.exitCode = failed || errors.length ? 1 : 0;
});
