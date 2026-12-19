// Stage 1 only: local toolchain, generated client, compilation/lint and design checks.
// No application bootstrap, website DB connection, Docker, migration, seed or provider calls.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..');
const id = process.argv[3];
assert.ok(['stage1-static', 'stage1-prisma-sync'].includes(process.argv[2]));
assert.match(id || '', /^[a-f0-9]{12}$/);
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'tmp/stage1/original-baseline.json')));
const output = path.join(root, 'tmp/test-lab', id);
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-stage1-' + id + '-'));
const env = { ...process.env, PATH: path.dirname(baseline.node) + path.delimiter + process.env.PATH,
  CI: 'true', DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:9/stage1?connect_timeout=1',
  REDIS_URL: 'redis://127.0.0.1:9', PRISMA_HIDE_UPDATE_MESSAGE: '1', CHECKPOINT_DISABLE: '1',
  NEXT_TELEMETRY_DISABLED: '1', PYTHONDONTWRITEBYTECODE: '1', PYTHONUTF8: '1' };
const results = [];
let failed = false;
function hash(file) { return fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null; }
function command(bin, args, timeout = 360000) {
  const r = spawnSync(bin, args, { cwd: root, env, windowsHide: true, encoding: 'utf8', timeout, maxBuffer: 96 * 1024 * 1024 });
  return { exit: r.status, signal: r.signal, stdout: r.stdout || '', stderr: r.stderr || '', error: r.error?.message };
}
const pnpm = (...args) => command(baseline.node, [baseline.pnpmCli, ...args]);
async function check(n, title, input, expected, fn) {
  await context.run('STAGE1-' + String(n).padStart(2, '0'), async () => {
    emit({ type: 'case-start', id: context.getStore(), title, input, expected, layer: 'Isolated local static checks; product runtime cases executed=0' });
    let actual, error;
    try { actual = await fn(); assert.deepEqual(actual, expected); emit({ type: 'assertion', status: 'PASS', input, expected, actual }); }
    catch (e) { failed = true; error = e; emit({ type: 'assertion', status: 'FAILED', input, expected, actual: actual ?? e.stack }); }
    results.push({ id: context.getStore(), title, input, expected, actual, status: error ? 'FAILED' : 'PASS', error: error?.message });
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS' });
  });
}
function execute(n, title, bin, args, extra) {
  return check(n, title, { command: [bin, ...args], noWebsiteEnvironment: true }, { exit: 0 }, () => {
    const r = command(bin, args);
    const log = String(n).padStart(2, '0') + '.log';
    fs.writeFileSync(path.join(output, log), r.stdout + r.stderr);
    const diagnostics = (r.stdout + r.stderr).split(/\r?\n/).filter((s) => /error TS\d+:/.test(s));
    emit({ type: 'diagnostics', status: r.exit === 0 ? 'PASS' : 'FAILED', actual: { exit: r.exit, diagnosticCount: diagnostics.length, completeLog: log, processError: r.error, signal: r.signal } });
    if (extra) extra(r);
    return { exit: r.exit };
  });
}
async function prismaSync() {
  await execute(3, 'Prisma generate và đối chiếu hai schema qua Prisma formatter đã được duyệt', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/database', 'exec', 'prisma', 'generate'], () => {
    const resolveFrom = path.join(root, 'packages/database');
    const client = require.resolve('@prisma/client/package.json', { paths: [resolveFrom] });
    const generated = require.resolve('.prisma/client/schema.prisma', { paths: [path.dirname(client)] });
    const schemas = [path.join(root, 'packages/database/prisma/schema.prisma'), generated];
    const formatted = schemas.map((source, index) => {
      const copy = path.join(fixture, 'schema-' + index + '.prisma');
      fs.copyFileSync(source, copy);
      const result = pnpm('--filter', '@marketingspa/database', 'exec', 'prisma', 'format', '--schema', copy);
      fs.writeFileSync(path.join(output, 'prisma-format-' + index + '.log'), result.stdout + result.stderr);
      emit({ type: 'assertion', status: result.exit === 0 ? 'PASS' : 'FAILED',
        input: { command: 'prisma format', schema: index === 0 ? 'fixture copy of current source' : 'fixture copy of generated client schema' },
        expected: { exit: 0 }, actual: { exit: result.exit } });
      assert.equal(result.exit, 0);
      return fs.readFileSync(copy, 'utf8').replaceAll('\r\n', '\n');
    });
    const matches = formatted[0] === formatted[1];
    const sourceHash = crypto.createHash('sha256').update(formatted[0]).digest('hex');
    const generatedHash = crypto.createHash('sha256').update(formatted[1]).digest('hex');
    emit({ type: 'assertion', status: matches ? 'PASS' : 'FAILED',
      input: { comparison: 'exact text after the same Prisma formatter; approval received from user; old FAILED history retained' },
      expected: { matchesSource: true }, actual: { matchesSource: matches, formattedSourceSha256: sourceHash, formattedGeneratedSha256: generatedHash } });
    assert.equal(matches, true);
  });
}
(async () => {
  fs.mkdirSync(output, { recursive: true });
  emit({ type: 'setup', status: 'PASS', expected: { migration: false, seed: false, websiteWrites: false }, actual: { migration: false, seed: false, websiteWrites: false, fixture, sourceCheckout: root } });
  if (process.argv[2] === 'stage1-prisma-sync') {
    await prismaSync();
    return;
  }
  await check(1, 'Node20, pnpm đúng lock và dependency tách biệt', { nodeMajor: 20, pnpm: '9.15.0', frozenLockfile: true }, { nodeMajor: 20, pnpm: '9.15.0', installExit: 0, lockUnchanged: true, isolated: true }, () => {
    const receipt = JSON.parse(fs.readFileSync(path.join(root, 'tmp/stage1/dependency-install.json')));
    const snapshotDifferences = Object.entries(baseline.sourceHashes)
      .filter(([name]) => name !== 'scripts/test-lab/catalog.cjs')
      .filter(([name, sha]) => hash(path.join(root, name)) !== sha)
      .map(([name]) => name);
    // Independent filesystem inventory: catches staged additions and source directories
    // named "uploads" without confusing them with actual uploaded customer data.
    function compareTree(directory) {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.name === 'node_modules') continue;
        const source = path.join(directory, entry.name);
        if (entry.isDirectory()) compareTree(source);
        else if (entry.isFile()) {
          const name = path.relative(baseline.originalRoot, source).split(path.sep).join('/');
          if (hash(source) !== hash(path.join(root, name)) && !snapshotDifferences.includes(name)) snapshotDifferences.push(name);
        }
      }
    }
    for (const directory of ['apps/api/src', 'apps/worker/src', 'apps/web/src', 'packages/shared/src', 'packages/database/src', 'packages/config']) {
      compareTree(path.join(baseline.originalRoot, directory));
    }
    emit({ type: 'assertion', status: snapshotDifferences.length ? 'FAILED' : 'PASS',
      input: { snapshotIncludesStagedAndUnstagedFiles: true, checkedFiles: Object.keys(baseline.sourceHashes).length },
      expected: { snapshotDifferences: [] }, actual: { snapshotDifferences } });
    assert.deepEqual(snapshotDifferences, []);
    const version = pnpm('--version');
    return { nodeMajor: +process.versions.node.split('.')[0], pnpm: version.stdout.trim(), installExit: receipt.exit,
      lockUnchanged: hash(path.join(root, 'pnpm-lock.yaml')) === baseline.sourceHashes['pnpm-lock.yaml'],
      isolated: fs.realpathSync(path.join(root, 'node_modules')) !== fs.realpathSync(path.join(baseline.originalRoot, 'node_modules')) };
  });
  await execute(2, 'Prisma validate với URL fixture không thể kết nối', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/database', 'exec', 'prisma', 'validate']);
  await prismaSync();
  await execute(4, 'Build Shared bằng cấu hình thật', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/shared', 'build']);
  await execute(5, 'Build Database bằng cấu hình thật', baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/database', 'build']);
  let number = 6;
  for (const project of ['shared', 'database', 'api', 'worker', 'web']) {
    await execute(number++, 'Full typecheck ' + project, baseline.node, [baseline.pnpmCli, '--filter', '@marketingspa/' + project, 'exec', 'tsc', '--noEmit', '--incremental', 'false', '--pretty', 'false', '--noErrorTruncation']);
  }
  for (const project of ['api', 'worker', 'web']) {
    const detail = path.join(output, 'lint-' + project + '.json');
    await execute(number++, 'Full lint ' + project + ': giữ nguyên rule, không fix/cache', baseline.node, [path.join(__dirname, 'stage1-lint.cjs'), project, detail], () => {
      if (fs.existsSync(detail)) {
        const report = JSON.parse(fs.readFileSync(detail));
        emit({ type: 'diagnostics', status: report.blocked ? 'BLOCKED' : 'OBSERVED', actual: { project, counts: report.counts, blocked: report.blocked, completeReport: path.basename(detail) } });
      }
    });
  }
  await execute(14, 'Flow inventory và link: check-only', 'python', ['-B', 'review-code/Flow/tools/sync-coverage.py', '--check']);
  await execute(15, '717 case thiết kế và DAG: check-only', 'python', ['-B', 'review-code/Test-Design/tools/design.py', 'check']);
  await execute(16, '24 unit planner, không chạy case sản phẩm', 'python', ['-B', 'review-code/Test-Design/tools/test_design.py']);
})().catch((e) => { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }).finally(() => {
  const errors = [];
  const originalChanges = [];
  for (const [name, sha] of Object.entries(baseline.sourceHashes)) {
    if (hash(path.join(baseline.originalRoot, name)) !== sha) originalChanges.push(name);
  }
  for (const [name, sha] of Object.entries(baseline.protectedEnvironmentHashes)) {
    if (hash(path.join(baseline.originalRoot, name)) !== sha) originalChanges.push(name);
  }
  const indexUnchanged = hash(baseline.originalIndex) === baseline.indexSha256;
  if (originalChanges.length || !indexUnchanged) errors.push('Original workspace baseline changed');
  try {
    assert.equal(path.dirname(fixture), fs.realpathSync(os.tmpdir()));
    assert.ok(path.basename(fixture).startsWith('aibeego-stage1-' + id + '-'));
    fs.rmSync(fixture, { recursive: true, force: true });
    assert.equal(fs.existsSync(fixture), false);
  } catch (e) { errors.push(e.message); }
  const summary = { results, passed: results.filter((r) => r.status === 'PASS').length, failed: results.filter((r) => r.status === 'FAILED').length, cleanup: errors.length ? 'FAILED' : 'PASS', originalChanges, indexUnchanged, productCasesExecuted: 0 };
  fs.writeFileSync(path.join(output, 'stage1-summary.json'), JSON.stringify(summary, null, 2));
  emit({ type: 'cleanup', status: summary.cleanup, expected: { fixtureExists: false, originalChanges: [], indexUnchanged: true, websiteWrites: false }, actual: { fixtureExists: fs.existsSync(fixture), originalChanges, indexUnchanged, websiteWrites: false, errors }, retained: 'Isolated toolchain, dependencies, generated client/build outputs and complete evidence are deliverables, not website data or disposable test fixtures.' });
  process.exitCode = failed || errors.length ? 1 : 0;
});
