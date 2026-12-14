const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  net = require('node:net'),
  { spawnSync } = require('node:child_process');
const { emit } = require('./events.cjs');
const id = process.argv[2],
  root = path.resolve(__dirname, '../..');
if (!/^[a-f0-9]{12}$/.test(id || '')) throw new Error('Invalid run');
const report = JSON.parse(fs.readFileSync(path.join(root, 'tmp/test-lab', id + '.json')));
const errors = [];
let removed = [];
function docker(args) {
  const r = spawnSync('docker', args, { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (r.status !== 0) throw new Error(r.stderr || 'Docker verification failed');
  return r.stdout.trim();
}
async function main() {
  if (report.status === 'RUNNING' || report.exitCode === undefined)
    throw new Error('Tiến trình chưa được xác nhận đã kết thúc.');
  const integration = report.suite === 'studio-stage-10';
  const parseFailure =
    report.suite === 'studio-stage-09' &&
    report.events.some((e) => e.type === 'error' && e.actual?.includes('SyntaxError')) &&
    !report.events.some((e) => e.type === 'setup');
  if (!integration && !parseFailure)
    throw new Error('Không đủ baseline để tự xác nhận browser đã đóng.');
  const label = (integration ? 'aibeego.content-ads-integration=' : 'aibeego.content-ads-ui=') + id;
  const ids = docker(['ps', '-aq', '--filter', 'label=' + label])
    .split(/\s+/)
    .filter(Boolean);
  if (ids.length) docker(['rm', '-f', ...ids]);
  for (const n of docker(['network', 'ls', '-q', '--filter', 'label=' + label])
    .split(/\s+/)
    .filter(Boolean))
    docker(['network', 'rm', n]);
  if (integration) {
    const prefix = 'aibeego-cas-integration-' + id + '-';
    for (const name of fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith(prefix))) {
      const target = path.resolve(os.tmpdir(), name);
      if (
        path.dirname(target) !== path.resolve(os.tmpdir()) ||
        !path.basename(target).startsWith(prefix)
      )
        throw new Error('Invalid cleanup target');
      fs.rmSync(target, { recursive: true, force: true });
      if (fs.existsSync(target)) throw new Error('Fixture remains');
      removed.push(target);
    }
  }
  if (
    docker(['ps', '-aq', '--filter', 'label=' + label]) ||
    docker(['network', 'ls', '-q', '--filter', 'label=' + label])
  )
    throw new Error('Owned resources remain');
  const port = integration ? 4323 : 4322;
  const open = await new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1');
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
  if (open) throw new Error('Cổng chưa về baseline đóng.');
  emit({
    type: 'cleanup',
    status: 'PASS',
    title: 'Recovery cleanup được kiểm chứng riêng; kết quả test lỗi được giữ nguyên',
    expected: { ownedContainers: 0, ownedNetworks: 0, portOpen: false, fixtureDirectories: 0 },
    actual: {
      ownedContainers: 0,
      ownedNetworks: 0,
      portOpen: false,
      fixtureDirectories: 0,
      removed,
      childExited: report.exitCode,
      parseFailedBeforeSetup: parseFailure,
      databaseUsed: false,
    },
  });
}
main().catch((e) => {
  emit({ type: 'cleanup', status: 'FAILED', actual: e.message });
  process.exitCode = 1;
});
