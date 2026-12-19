const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const crypto = require('node:crypto'), assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'), id = process.argv[3];
assert.equal(process.argv[2], 'lint-remediation-static');
assert.match(id || '', /^[a-f0-9]{12}$/);
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'tmp/stage1/original-baseline.json')));
const ledger = JSON.parse(fs.readFileSync(path.join(root, 'tmp/lint-remediation/approved-change-manifest.json')));
const out = path.join(root, 'tmp/test-lab', id);
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-lint-static-' + id + '-'));
const env = { ...process.env, PATH: path.dirname(baseline.node) + path.delimiter + process.env.PATH,
  CI: 'true', DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:9/lint?connect_timeout=1',
  REDIS_URL: 'redis://127.0.0.1:9', NEXT_TELEMETRY_DISABLED: '1',
  PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' };
let failed = false;
const rows = [];
const hash = (p) => fs.existsSync(p) ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') : null;
async function check(n, title, input, expected, fn) {
  await context.run('LINT-STATIC-' + String(n).padStart(2, '0'), async () => {
    emit({ type: 'case-start', id: context.getStore(), title, input, expected });
    let actual, error;
    try { actual = await fn(); assert.deepEqual(actual, expected); emit({ type: 'assertion', status: 'PASS', input, expected, actual }); }
    catch (e) { error = e; failed = true; emit({ type: 'assertion', status: 'FAILED', input, expected, actual: actual ?? e.stack }); }
    rows.push({ id: context.getStore(), title, status: error ? 'FAILED' : 'PASS', actual });
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
const pnpm = (...args) => [baseline.node, [baseline.pnpmCli, ...args]];
function command(n, title, [bin, args]) {
  return check(n, title, { command: [bin, ...args], websiteEnvironment: false }, { exit: 0 }, () => {
    const r = spawnSync(bin, args, { cwd: root, env, windowsHide: true, encoding: 'utf8', timeout: 360000, maxBuffer: 96 * 1024 * 1024 });
    const log = String(n).padStart(2, '0') + '.log';
    fs.writeFileSync(path.join(out, log), (r.stdout || '') + (r.stderr || ''));
    emit({ type: 'diagnostics', status: r.status === 0 ? 'PASS' : 'FAILED', actual: { exit: r.status, signal: r.signal, completeLog: log, processError: r.error?.message } });
    return { exit: r.status };
  });
}
function originalChanges() {
  return [...Object.entries(baseline.sourceHashes), ...Object.entries(baseline.protectedEnvironmentHashes)]
    .filter(([name, sha]) => hash(path.join(baseline.originalRoot, name)) !== sha).map(([name]) => name);
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  emit({ type: 'setup', status: 'PASS', expected: { websiteWrites: false, migration: false, seed: false }, actual: { websiteWrites: false, migration: false, seed: false, fixture } });
  await check(1, 'Chỉ source đã duyệt thay đổi; cấu hình lint và baseline lịch sử giữ nguyên',
    { allowedSourceFiles: ledger.files.length, originalBaseline: 'tmp/stage1/original-baseline.json' },
    { unexpectedSourceChanges: [], changedProtectedFiles: [], originalChanges: [], nodeMajor: 20 }, () => {
      const allowed = new Map(ledger.files.map((f) => [f.file, f.sha256]));
      const unexpected = new Set();
      for (const [name, sha] of Object.entries(baseline.sourceHashes)) {
        if (!/^apps\/(api|worker|web)\/src\//.test(name)) continue;
        if (hash(path.join(root, name)) !== (allowed.get(name) || sha)) unexpected.add(name);
      }
      for (const [name, sha] of allowed) if (hash(path.join(root, name)) !== sha) unexpected.add(name);
      const protectedFiles = Object.keys(baseline.sourceHashes).filter((name) => /(?:^|\/)baseline[^/]*\.json$/.test(name)
        || ['pnpm-lock.yaml', 'packages/database/prisma/schema.prisma', 'packages/config/eslint.js',
          '.eslintrc.cjs', '.prettierrc.json', 'apps/web/.eslintrc.json'].includes(name));
      return { unexpectedSourceChanges: [...unexpected], changedProtectedFiles: protectedFiles.filter((name) => hash(path.join(root, name)) !== baseline.sourceHashes[name]), originalChanges: originalChanges(), nodeMajor: +process.versions.node.split('.')[0] };
    });
  await command(2, 'Build Shared', pnpm('--filter', '@marketingspa/shared', 'build'));
  await command(3, 'Build Database', pnpm('--filter', '@marketingspa/database', 'build'));
  let n = 4;
  for (const project of ['shared', 'database', 'api', 'worker', 'web']) await command(n++, 'Full typecheck ' + project,
    pnpm('--filter', '@marketingspa/' + project, 'exec', 'tsc', '--noEmit', '--incremental', 'false', '--pretty', 'false', '--noErrorTruncation'));
  for (const project of ['api', 'worker', 'web']) await command(n++, 'Full lint ' + project + ' — existing rules, no fixes/cache',
    [baseline.node, [path.join(__dirname, 'stage1-lint.cjs'), project, path.join(out, 'lint-' + project + '.json')]]);
  await command(12, 'Flow source inventory: check-only', ['python', ['-B', 'review-code/Flow/tools/sync-coverage.py', '--check']]);
  await command(13, '717 mã thiết kế: check-only', ['python', ['-B', 'review-code/Test-Design/tools/design.py', 'check']]);
  await command(14, '24 unit planner; không chạy 717 case sản phẩm', ['python', ['-B', 'review-code/Test-Design/tools/test_design.py']]);
})().catch((e) => { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }).finally(() => {
  const errors = [], changes = originalChanges();
  if (changes.length) errors.push('Original source/environment changed');
  const indexUnchanged = hash(baseline.originalIndex) === baseline.indexSha256;
  if (!indexUnchanged) errors.push('Original index changed');
  try { assert.equal(path.dirname(fixture), fs.realpathSync(os.tmpdir())); assert.ok(path.basename(fixture).startsWith('aibeego-lint-static-' + id + '-')); fs.rmSync(fixture, { recursive: true, force: true }); assert.equal(fs.existsSync(fixture), false); }
  catch (e) { errors.push(e.message); }
  const cleanup = errors.length ? 'FAILED' : 'PASS';
  fs.writeFileSync(path.join(out, 'lint-static-summary.json'), JSON.stringify({ rows, cleanup, originalChanges: changes, indexUnchanged, productCasesExecuted: 0 }, null, 2));
  emit({ type: 'cleanup', status: cleanup, expected: { fixtureExists: false, originalChanges: [], indexUnchanged: true, websiteWrites: false }, actual: { fixtureExists: fs.existsSync(fixture), originalChanges: changes, indexUnchanged, websiteWrites: false, errors }, retained: 'Isolated dependencies/build outputs and complete evidence are deliverables.' });
  process.exitCode = failed || errors.length ? 1 : 0;
});
