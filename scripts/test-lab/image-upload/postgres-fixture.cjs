const { spawnSync } = require('node:child_process'),
  path = require('node:path');
function docker(args) {
  const p = spawnSync('docker', args, { encoding: 'utf8', windowsHide: true, timeout: 90000 });
  if (p.status !== 0) throw Error(p.stderr || p.error?.message || p.stdout);
  return p.stdout.trim();
}
module.exports = async function postgresFixture(ctx) {
  const label = 'aibeego.image-test=' + ctx.runId,
    network = 'aibeego-image-' + ctx.runId;
  const pg = 'aibeego-image-pg-' + ctx.runId,
    api = 'aibeego-image-check-' + ctx.runId;
  if (docker(['ps', '-aq', '--filter', 'label=' + label]))
    throw Error('Fixture baseline is not empty');
  ctx.addCleanup(() => {
    const containers = docker(['ps', '-aq', '--filter', 'label=' + label]);
    if (containers) docker(['rm', '-f', ...containers.split(/\s+/)]);
    const networks = docker(['network', 'ls', '-q', '--filter', 'label=' + label]);
    if (networks) docker(['network', 'rm', ...networks.split(/\s+/)]);
    if (
      docker(['ps', '-aq', '--filter', 'label=' + label]) ||
      docker(['network', 'ls', '-q', '--filter', 'label=' + label])
    )
      throw Error('Docker fixture baseline not restored');
  });
  docker(['network', 'create', '--internal', '--label', label, network]);
  docker([
    'run',
    '-d',
    '--name',
    pg,
    '--label',
    label,
    '--network',
    network,
    '--tmpfs',
    '/var/lib/postgresql/data:rw,nosuid,size=128m',
    '--memory',
    '512m',
    '-e',
    'POSTGRES_USER=image_fixture',
    '-e',
    'POSTGRES_PASSWORD=fixture-only',
    '-e',
    'POSTGRES_DB=image_fixture',
    'postgres:16-alpine',
  ]);
  let ready = false;
  for (let i = 0; i < 50; i++) {
    const p = spawnSync(
      'docker',
      ['exec', pg, 'pg_isready', '-U', 'image_fixture', '-d', 'image_fixture'],
      { encoding: 'utf8', windowsHide: true, timeout: 10000 },
    );
    if (p.status === 0) {
      ready = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!ready) throw Error('Fixture PostgreSQL not ready');
  const code = path.join(ctx.root, 'scripts/test-lab/image-upload/postgres-check.cjs');
  const output = docker([
    'run',
    '--rm',
    '--name',
    api,
    '--label',
    label,
    '--network',
    network,
    '--read-only',
    '--user',
    '1000:1000',
    '--tmpfs',
    '/fixture-data:rw,nosuid,noexec,size=64m,mode=1777',
    '--mount',
    `type=bind,source=${code},target=/fixture/check.cjs,readonly`,
    '-e',
    `DATABASE_URL=postgresql://image_fixture:fixture-only@${pg}:5432/image_fixture`,
    'aibeego-api:sharp-candidate',
    'node',
    '/fixture/check.cjs',
  ]);
  const line = output.split('\n').find((x) => x.startsWith('RESULT '));
  if (!line) throw Error(output);
  const result = JSON.parse(line.slice(7));
  ctx.evidence('postgres-check.json', result);
  return result;
};
