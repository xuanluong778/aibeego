// Owned Redis only, loopback HTTP. Never connects to website DB or real AI providers.
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict'),
  { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
require('./studio/load-source.cjs');
const suite = process.argv[2],
  runId = process.argv[3];
if (suite !== 'studio-stage-10' || !/^[a-f0-9]{12}$/.test(runId || ''))
  throw new Error('Invalid run');
const name = 'content-ads-integration-' + runId,
  label = 'aibeego.content-ads-integration=' + runId,
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-cas-integration-' + runId + '-')),
  root = path.resolve(__dirname, '../..');
let failed = false,
  portBaseline = false;
function docker(args, allow = false) {
  const r = spawnSync('docker', args, { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (!allow && (r.error || r.status !== 0)) throw new Error(r.error?.message || r.stderr);
  return { status: r.status, stdout: r.stdout?.trim() || '' };
}
async function portOpen() {
  const net = require('node:net');
  return new Promise((resolve) => {
    const s = net.connect(4323, '127.0.0.1');
    s.once('connect', () => {
      s.destroy();
      resolve(true);
    });
    s.once('error', () => resolve(false));
    s.setTimeout(500, () => {
      s.destroy();
      resolve(false);
    });
  });
}
async function main() {
  portBaseline = await portOpen();
  if (portBaseline) throw new Error('Cổng 4323 đang được sử dụng.');
  docker(['network', 'create', '--label', label, name + '-net']);
  docker([
    'run',
    '-d',
    '--name',
    name,
    '--label',
    label,
    '--network',
    name + '-net',
    '-p',
    '127.0.0.1:4323:6379',
    '--tmpfs',
    '/data:rw,nosuid,size=64m',
    'redis:7-alpine',
    'redis-server',
    '--save',
    '',
    '--appendonly',
    'no',
  ]);
  let ready = false;
  for (let i = 0; i < 30; i++) {
    if (docker(['exec', name, 'redis-cli', 'ping'], true).stdout === 'PONG') {
      ready = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!ready) throw new Error('Redis sandbox chưa sẵn sàng.');
  emit({
    type: 'setup',
    status: 'PASS',
    input: { label, port: 4323, provider: 'fixture', storage: dir },
    expected: { databaseUsed: false, redisIsolated: true },
    actual: { databaseUsed: false, redisIsolated: true },
  });
  const cases = require('./studio/stage-10.cjs');
  for (const [i, c] of cases.entries())
    await context.run('CAS10-' + String(i + 1).padStart(2, '0'), async () => {
      const id = context.getStore();
      emit({
        type: 'case-start',
        id,
        title: c.title,
        input: c.input,
        layer: 'NestJS HTTP + BullMQ/Redis thật riêng; AI fixture; không DB website',
      });
      const directory = path.join(dir, id);
      fs.mkdirSync(directory);
      let error, actual;
      try {
        actual = await c.run({ root, directory }, structuredClone(c.input));
        assert.deepEqual(actual, c.expected);
        emit({
          type: 'assertion',
          title: c.title,
          input: c.input,
          expected: c.expected,
          actual,
          status: 'PASS',
        });
      } catch (e) {
        error = e;
        failed = true;
        emit({
          type: 'assertion',
          title: c.title,
          input: c.input,
          expected: c.expected,
          actual: actual === undefined ? e.message : actual,
          status: 'FAILED',
        });
      } finally {
        try {
          fs.rmSync(directory, { recursive: true, force: true });
          assert.equal(fs.existsSync(directory), false);
          emit({
            type: 'teardown-case',
            status: 'PASS',
            expected: { fixtureDirectoryExists: false },
            actual: { fixtureDirectoryExists: fs.existsSync(directory) },
          });
        } catch (e) {
          error ||= e;
          failed = true;
          emit({ type: 'teardown-case', status: 'FAILED', actual: e.message });
        }
      }
      emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
    });
}
main()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(async () => {
    const errors = [];
    try {
      const ids = docker(['ps', '-aq', '--filter', 'label=' + label])
        .stdout.split(/\s+/)
        .filter(Boolean);
      if (ids.length) docker(['rm', '-f', ...ids]);
      for (const n of docker(['network', 'ls', '-q', '--filter', 'label=' + label])
        .stdout.split(/\s+/)
        .filter(Boolean))
        docker(['network', 'rm', n]);
      if (!path.resolve(dir).startsWith(path.resolve(os.tmpdir()) + path.sep))
        throw new Error('Invalid cleanup target');
      fs.rmSync(dir, { recursive: true, force: true });
    } catch (e) {
      errors.push(e.message);
    }
    const containers = docker(['ps', '-aq', '--filter', 'label=' + label], true),
      networks = docker(['network', 'ls', '-q', '--filter', 'label=' + label], true),
      port = await portOpen();
    if (
      containers.status !== 0 ||
      networks.status !== 0 ||
      containers.stdout ||
      networks.stdout ||
      fs.existsSync(dir) ||
      port !== portBaseline
    )
      errors.push('Baseline chưa được xác nhận.');
    emit({
      type: 'cleanup',
      status: errors.length ? 'FAILED' : 'PASS',
      expected: { containers: '', networks: '', portOpen: portBaseline, directoryExists: false },
      actual: {
        containers: containers.stdout,
        networks: networks.stdout,
        portOpen: port,
        directoryExists: fs.existsSync(dir),
        databaseUsed: false,
        errors,
      },
    });
    process.exitCode = failed || errors.length ? 1 : 0;
  });
