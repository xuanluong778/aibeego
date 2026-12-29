const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
const { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..');
const protectedBaseline=require('./spa-review-g0/baseline.cjs');
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab', id);
fs.mkdirSync(out, { recursive: true });
const label = `aibeego.lpb2.run=${id}`;
const net = `lpb2-${id}`;
const pg = net + '-pg';
const redis = net + '-redis';
const test = net + '-api';
const image = 'aibeego9999-build:20261203-92e05e9';
const gate = process.argv.find((arg) => arg.startsWith('--gate='))?.slice(7) || 'preflight';
assert(['safe01','safe02','safe05','legacy-native','legacy-html','review-auth','oauth-pages','data-deletion','g1-optin','g2-safe03-04','g2-fr06','g3-tpl','g3-edit','g4-lead','g4-rel'].includes(gate), 'Unknown safety gate');
const caseCount = gate==='oauth-pages'||gate==='g4-lead'?7:gate==='g1-optin'||gate==='g2-fr06'||gate==='g3-tpl'||gate==='g3-edit'?4:gate==='g2-safe03-04'||gate==='g4-rel'?3:2;
const envCaseId = 'SP1-'+gate.toUpperCase()+'-ENV';
const baselinePath = path.join(out, 'phase2-baseline.json');
function docker(args, allowFail = false) {
  const r = spawnSync('docker', args, {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 300000,
    maxBuffer: 24 * 1024 * 1024,
  });
  if (!allowFail && (r.error || r.status !== 0))
    throw Error(`Docker ${args[0]} failed: ${r.stderr || r.stdout || r.error?.message}`);
  return r;
}
function names(args) {
  return docker(args).stdout.trim().split(/\r?\n/).filter(Boolean);
}
function inspect(name) {
  return JSON.parse(docker(['inspect', name]).stdout)[0];
}
function website() {
  return names([
    'ps',
    '--filter',
    'label=com.docker.compose.project=aibeego',
    '--format',
    '{{.Names}}',
  ])
    .sort()
    .map((n) => {
      const c = inspect(n);
      return {
        name: n,
        id: c.Id,
        image: c.Image,
        envHash: crypto
          .createHash('sha256')
          .update(JSON.stringify([...c.Config.Env].sort()))
          .digest('hex'),
        mounts: c.Mounts,
        ports: c.HostConfig.PortBindings,
        networks: Object.fromEntries(
          Object.entries(c.NetworkSettings.Networks).map(([k, v]) => [
            k,
            [...(v.Aliases || [])].sort(),
          ]),
        ),
      };
    });
}
let baseline;
let failed = false;
async function cleanup() {
  let containers = 'UNKNOWN',
    networks = 'UNKNOWN',
    websiteBaselineUnchanged = false;
  const errors = [],
    ownedVolumes = [];
  try {
    baseline ||= JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
    const owned = names(['ps', '-aq', '--filter', 'label=' + label]);
    for (const container of owned) {
      const c = inspect(container);
      assert.equal(c.Config.Labels?.['aibeego.lpb2.run'], id);
      for (const m of c.Mounts) if (m.Type === 'volume') ownedVolumes.push(m.Name);
    }
    if (owned.length) docker(['rm', '-f', '-v', ...owned]);
    const nets = names(['network', 'ls', '-q', '--filter', 'label=' + label]);
    if (nets.length) docker(['network', 'rm', ...nets]);
    containers = names(['ps', '-aq', '--filter', 'label=' + label]).join('\n');
    networks = names(['network', 'ls', '-q', '--filter', 'label=' + label]).join('\n');
    for (const volume of ownedVolumes) {
      if (docker(['volume', 'inspect', volume], true).status === 0)
        throw Error('Owned anonymous volume remains: ' + volume);
    }
    const after = website();
    fs.writeFileSync(path.join(out, 'phase2-website-after.json'), JSON.stringify(after, null, 2));
    // Docker may return the same mounts in a different array order. Compare every
    // mount property after sorting by destination; never ignore actual changes.
    const normalize = (items) => items.map((c) => ({
      ...c, mounts: [...c.mounts].sort((a, b) => a.Destination.localeCompare(b.Destination)),
    })).sort((a, b) => a.name.localeCompare(b.name));
    websiteBaselineUnchanged = isDeepStrictEqual(normalize(after), normalize(baseline.website));
    if(baseline.source) assert.deepEqual(protectedBaseline.source(),baseline.source,'Protected app/config source changed');
  } catch (e) {
    errors.push(e.message);
  }
  const clean = containers === '' && networks === '' && websiteBaselineUnchanged && !errors.length;
  emit({
    type: 'cleanup',
    status: clean ? 'PASS' : 'FAILED',
    expected: {
      containers: '',
      networks: '',
      ownedVolumesRemaining: 0,
      websiteBaselineUnchanged: true,
      websiteWrites: false,
      errors: [],
    },
    actual: {
      containers,
      networks,
      ownedVolumesRemaining: errors.some((e) => e.startsWith('Owned anonymous')) ? 'UNKNOWN' : 0,
      websiteBaselineUnchanged,
      websiteWrites: false,
      errors,
    },
  });
  return clean;
}
async function main() {
  if (process.argv.includes('--cleanup-only')) {
    process.exitCode = (await cleanup()) ? 0 : 1;
    return;
  }
  try {
    baseline = { at: new Date().toISOString(), website: website(),source:protectedBaseline.source() };
    assert(
      baseline.website.some((c) => c.name === 'marketingspa-web') &&
        baseline.website.some((c) => c.name === 'marketingspa-api'),
      'Website baseline unavailable',
    );
    fs.writeFileSync(baselinePath, JSON.stringify(baseline, null, 2));
    docker(['network', 'create', '--internal', '--label', label, net]);
    docker([
      'run',
      '-d',
      '--name',
      pg,
      '--label',
      label,
      '--network',
      net,
      '--tmpfs',
      '/var/lib/postgresql/data',
      '-e',
      'POSTGRES_PASSWORD=Fixture-only-qa',
      '-e',
      'POSTGRES_DB=qa',
      'postgres:16-alpine',
    ]);
    docker(['run', '-d', '--name', redis, '--label', label, '--network', net, 'redis:7-alpine']);
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (
        docker(['exec', pg, 'pg_isready', '-U', 'postgres', '-d', 'qa'], true).status === 0 &&
        docker(['exec', redis, 'redis-cli', 'ping'], true).stdout.trim() === 'PONG'
      ) {
        ready = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    assert(ready, 'Isolated PostgreSQL/Redis did not become ready');
    const dbUrl = `postgresql://postgres:Fixture-only-qa@${pg}:5432/qa`;
    const cmd =
      'cd /app/packages/database && /app/packages/database/node_modules/.bin/prisma db push --schema=/workspace/packages/database/prisma/schema.prisma --skip-generate --accept-data-loss >/tmp/lpb2-schema.log 2>&1 && node /workspace/scripts/test-lab/spa-review-g0/gen-prisma.cjs >>/tmp/lpb2-schema.log 2>&1 && node /workspace/scripts/test-lab/spa-review-safety-artifact.cjs';
    docker([
      'create',
      '--name',
      test,
      '--label',
      label,
      '--network',
      net,
      '-e',
      'DATABASE_URL=' + dbUrl,
      '-e',
      'QA_DATABASE_URL=' + dbUrl,
      '-e',
      `REDIS_URL=redis://${redis}:6379`,
      '-e',
      'LPB2_RUN_ID=' + id,
      '-e',
      'LPB2_INTERNAL_NETWORK=1',
      '-e',
      'LPB2_GATE=' + gate,
      '-e',
      'LANDING_PAGE_PLATFORM_SUBDOMAINS_ENABLED=true',
      '-e',
      'LANDING_PAGE_PLATFORM_BASE_DOMAIN=pages.qa.invalid',
      '-e',
      'LP_CHATBOT_CUSTOM_DOMAIN_E2E_PASS=1',
      '-e',
      'LANDING_PAGE_REVALIDATE_SECRET=qa-revalidate-secret-123',
      '-e',
      'JWT_SECRET=qa-jwt-secret-only-fixture',
      '--mount',
      `type=bind,source=${root},target=/workspace,readonly`,
      image,
      'sh',
      '-c',
      cmd,
    ]);
    await context.run(envCaseId, async () => {
      emit({
        type: 'case-start',
        id: envCaseId,
        title: 'Owned internal network, tmpfs DB and readonly source',
        input: { network: net, image },
        layer: 'Environment preflight; not a functional LPB2 case',
      });
      const network = JSON.parse(docker(['network', 'inspect', net]).stdout)[0];
      const c = inspect(test),
        p = inspect(pg),
        r = inspect(redis);
      const pgFilesystem = docker([
        'exec',
        pg,
        'stat',
        '-f',
        '-c',
        '%T',
        '/var/lib/postgresql/data',
      ]).stdout.trim();
      const actual = {
        internal: network.Internal,
        postgresTmpfs:
          Object.hasOwn(p.HostConfig.Tmpfs || {}, '/var/lib/postgresql/data') &&
          pgFilesystem === 'tmpfs',
        ownNetworks: [c, p, r].every(
          (x) =>
            Object.keys(x.NetworkSettings.Networks).length === 1 &&
            !!x.NetworkSettings.Networks[net],
        ),
        sourceReadonly: c.Mounts.some(
          (m) => m.Type === 'bind' && m.Destination === '/workspace' && !m.RW,
        ),
        publishedPorts: [c, p, r].some(
          (x) => Object.keys(x.HostConfig.PortBindings || {}).length > 0,
        ),
        differentFromWebsite: baseline.website.every((x) => ![c.Id, p.Id, r.Id].includes(x.id)),
      };
      const expected = {
        internal: true,
        postgresTmpfs: true,
        ownNetworks: true,
        sourceReadonly: true,
        publishedPorts: false,
        differentFromWebsite: true,
      };
      const ok = JSON.stringify(actual) === JSON.stringify(expected);
      emit({
        type: 'assertion',
        title: 'Topology forbids website DB/Redis reuse and host writes',
        input: { network: net, pgFilesystem, tmpfsConfig: p.HostConfig.Tmpfs },
        expected,
        actual,
        status: ok ? 'PASS' : 'FAILED',
      });
      emit({ type: 'case-end', status: ok ? 'PASS' : 'FAILED' });
      assert.deepEqual(actual, expected);
    });
    const result = docker(['start', '-a', test], true);
    const log = (result.stdout || '') + '\n' + (result.stderr || '');
    fs.writeFileSync(path.join(out, 'phase2-api.log'), log);
    if (gate.startsWith('legacy-')||gate==='review-auth'||gate==='g3-tpl') {
      const srcName=gate==='g3-tpl'?'g3-tpl-definitions.json':`g0-${gate}.json`;
      const copied=docker(['cp', `${test}:/tmp/${srcName}`,path.join(out,srcName)],true);
      if(copied.status!==0) { failed=true; emit({type:'error',status:'FAILED',actual:'Required fixture snapshot unavailable; dependent UI must not proceed'}); }
    }
    let completed = 1;
    for (const line of log.split(/\r?\n/))
      if (line.startsWith('LAB_EVENT ')) {
        process.stdout.write(line + '\n');
        const e = JSON.parse(line.slice(10));
        if (e.type === 'case-end') completed++;
        if (e.status === 'FAILED') failed = true;
      }
    const exit = Number(docker(['inspect', test, '--format', '{{.State.ExitCode}}']).stdout.trim());
    if (result.error || result.status !== 0 || exit !== 0 || completed !== caseCount) {
      failed = true;
      emit({
        type: 'error',
        status: 'FAILED',
        actual: {
          exit,
          completed,
          expectedCases: caseCount,
          error: result.error?.message,
          log: `tmp/test-lab/${id}/phase2-api.log`,
        },
      });
      const schemaLog = docker(
        ['cp', `${test}:/tmp/lpb2-schema.log`, path.join(out, 'phase2-schema.log')],
        true,
      );
      if (schemaLog.status !== 0)
        fs.writeFileSync(
          path.join(out, 'phase2-schema-copy-error.log'),
          schemaLog.stderr || 'Unavailable',
        );
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const clean = await cleanup();
    process.exitCode = failed || !clean ? 1 : 0;
  }
}
main().catch((e) => {
  emit({ type: 'error', status: 'FAILED', actual: e.message });
  process.exitCode = 1;
});
