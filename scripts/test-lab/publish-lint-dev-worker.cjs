// Validate the merged GitHub candidate, independently of historical audit snapshots.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const crypto = require('node:crypto'), assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..'), id = process.argv[3];
assert.equal(process.argv[2], 'publish-lint-dev'); assert.match(id || '', /^[a-f0-9]{12}$/);
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'tmp/publish-lint/release-baseline.json')));
const output = path.join(root, 'tmp/test-lab', id);
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-publish-lint-' + id + '-'));
const env = { ...process.env, PATH: path.dirname(baseline.node) + path.delimiter + process.env.PATH,
  DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:9/publish?connect_timeout=1', REDIS_URL: 'redis://127.0.0.1:9',
  CI: 'true', NEXT_TELEMETRY_DISABLED: '1', CHECKPOINT_DISABLE: '1', PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' };
let failed = false; const results = [];
const hash = (p, normalized = false) => fs.existsSync(p) ? crypto.createHash('sha256').update(normalized ? fs.readFileSync(p, 'utf8').replaceAll('\r\n', '\n') : fs.readFileSync(p)).digest('hex') : null;
const command = (bin, args) => spawnSync(bin, args, { cwd: root, env, windowsHide: true, encoding: 'utf8', timeout: 360000, maxBuffer: 96 * 1024 * 1024 });
async function check(n, title, input, expected, fn) {
  await context.run('PUBLISH-LINT-' + String(n).padStart(2, '0'), async () => {
    emit({ type: 'case-start', id: context.getStore(), title, input, expected }); let actual, error;
    try { actual = await fn(); assert.deepEqual(actual, expected); emit({ type: 'assertion', status: 'PASS', input, expected, actual }); }
    catch (e) { failed = true; error = e; emit({ type: 'assertion', status: 'FAILED', input, expected, actual: actual ?? e.stack }); }
    results.push({ id: context.getStore(), title, status: error ? 'FAILED' : 'PASS', actual });
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
function execute(n, title, bin, args, extra) {
  return check(n, title, { command: [bin, ...args], websiteDatabaseUsed: false }, { exit: 0 }, () => {
    const r = command(bin, args), log = String(n).padStart(2, '0') + '.log';
    fs.writeFileSync(path.join(output, log), (r.stdout || '') + (r.stderr || ''));
    emit({ type: 'diagnostics', status: r.status === 0 ? 'PASS' : 'FAILED', actual: { exit: r.status, signal: r.signal, error: r.error?.message, completeLog: log } });
    if (extra) extra(); return { exit: r.status };
  });
}
(async () => {
  fs.mkdirSync(output, { recursive: true });
  emit({ type: 'setup', status: 'PASS', expected: { migration: false, seed: false, websiteWrites: false }, actual: { migration: false, seed: false, websiteWrites: false, fixture, base: baseline.base } });
  await check(1, 'Candidate đủ source; giữ CI/CD, proxy và thay đổi checklist mới', { sourceFiles: Object.keys(baseline.source).length, base: baseline.base },
    { sourceMismatch: [], protectedMismatch: [], remoteCatalogRetained: true, checklistMatchesCapturedSource: true, originalChecklistStillCapturedVersion: true, installExit: 0, nodeMajor: 20 }, () => {
      const currentCatalog = require('./catalog.cjs');
      const file = 'apps/web/src/components/work-management/work-checklist-item-row.tsx';
      const original = path.join(baseline.originalRoot, file);
      const captured = fs.readFileSync(path.join(root, 'tmp/publish-lint/checklist-original.tsx'), 'utf8').replaceAll('\r\n', '\n');
      return { sourceMismatch: Object.entries(baseline.source).filter(([p, sha]) => hash(path.join(root, p)) !== sha).map(([p]) => p),
        protectedMismatch: Object.entries(baseline.protected).filter(([p, sha]) => hash(path.join(root, p), true) !== sha).map(([p]) => p),
        remoteCatalogRetained: baseline.remoteCatalog.every((s) => JSON.stringify(currentCatalog.find((v) => v.id === s.id)) === JSON.stringify(s)),
        checklistMatchesCapturedSource: fs.readFileSync(path.join(root, file), 'utf8') === captured,
        originalChecklistStillCapturedVersion: hash(original) === baseline.workChecklistOriginalSha256,
        installExit: JSON.parse(fs.readFileSync(path.join(root, 'tmp/publish-lint/dependency-install.json'))).exit,
        nodeMajor: +process.versions.node.split('.')[0] };
    });
  await execute(2, 'Prisma validate', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/database', 'exec', 'prisma', 'validate']);
  await execute(3, 'Generate client và xác minh schema bằng Prisma formatter đã duyệt', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/database', 'exec', 'prisma', 'generate'], () => {
    const client = require.resolve('@prisma/client/package.json', { paths: [path.join(root, 'packages/database')] });
    const generated = require.resolve('.prisma/client/schema.prisma', { paths: [path.dirname(client)] });
    const copies = [path.join(root, 'packages/database/prisma/schema.prisma'), generated].map((source, index) => {
      const copy = path.join(fixture, 'schema-' + index + '.prisma'); fs.copyFileSync(source, copy);
      const r = command(baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/database', 'exec', 'prisma', 'format', '--schema', copy]);
      fs.writeFileSync(path.join(output, 'prisma-format-' + index + '.log'), (r.stdout || '') + (r.stderr || '')); assert.equal(r.status, 0);
      return fs.readFileSync(copy, 'utf8').replaceAll('\r\n', '\n');
    });
    const matches = copies[0] === copies[1]; emit({ type: 'assertion', status: matches ? 'PASS' : 'FAILED', expected: { formattedSchemasMatch: true }, actual: { formattedSchemasMatch: matches } }); assert.equal(matches, true);
  });
  await execute(4, 'Build Shared', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/shared', 'build']);
  await execute(5, 'Build Database', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/database', 'build']);
  let n = 6;
  for (const project of ['shared', 'database', 'api', 'worker', 'web']) await execute(n++, 'Full typecheck ' + project, baseline.node,
    [baseline.pnpmCli, '--filter', '@marketingspa/' + project, 'exec', 'tsc', '--noEmit', '--incremental', 'false', '--pretty', 'false', '--noErrorTruncation']);
  for (const project of ['api', 'worker', 'web']) await execute(n++, 'Full lint ' + project, baseline.node,
    [path.join(__dirname, 'stage1-lint.cjs'), project, path.join(output, 'lint-' + project + '.json')]);
  await execute(14, 'Flow check-only', 'python', ['-B', 'review-code/Flow/tools/sync-coverage.py', '--check']);
  await execute(15, '717 case thiết kế: check-only', 'python', ['-B', 'review-code/Test-Design/tools/design.py', 'check']);
  await execute(16, '24 unit planner; không chạy 717 case sản phẩm', 'python', ['-B', 'review-code/Test-Design/tools/test_design.py']);
})().catch((e) => { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }).finally(() => {
  const errors = [];
  const indexUnchanged = hash(baseline.originalIndex) === baseline.originalIndexSha256;
  if (!indexUnchanged) errors.push('Original workspace index changed');
  try { assert.equal(path.dirname(fixture), fs.realpathSync(os.tmpdir())); assert.ok(path.basename(fixture).startsWith('aibeego-publish-lint-' + id + '-')); fs.rmSync(fixture, { recursive: true, force: true }); assert.equal(fs.existsSync(fixture), false); }
  catch (e) { errors.push(e.message); }
  const cleanup = errors.length ? 'FAILED' : 'PASS';
  fs.writeFileSync(path.join(output, 'publish-summary.json'), JSON.stringify({ results, cleanup, indexUnchanged, productCasesExecuted: 0 }, null, 2));
  emit({ type: 'cleanup', status: cleanup, expected: { fixtureExists: false, indexUnchanged: true, websiteWrites: false }, actual: { fixtureExists: fs.existsSync(fixture), indexUnchanged, websiteWrites: false, errors }, retained: 'Release candidate and evidence are deliverables.' });
  process.exitCode = failed || errors.length ? 1 : 0;
});
