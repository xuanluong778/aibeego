const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { emit } = require('./events.cjs');

const id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);

const root = path.resolve(__dirname, '../..');
const outDir = path.join(root, 'tmp/test-lab', id);
const label = 'aibeego.landing-page-api=' + id;
const net = 'lp-api-' + id;
const pg = net + '-pg';
const redis = net + '-redis';
const testCtn = net + '-test';

function docker(args, allowFail = false) {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 240000,
    maxBuffer: 16 * 1024 * 1024,
  });
  if ((r.error || r.status) && !allowFail) {
    throw Error(r.error?.message || r.stdout + r.stderr);
  }
  return r;
}

function cleanupResources() {
  const errors = [];
  let containers = 'UNKNOWN';
  let networks = 'UNKNOWN';
  try {
    const ids = docker(['ps', '-aq', '--filter', 'label=' + label], true)
      .stdout.trim()
      .split(/\s+/)
      .filter(Boolean);
    if (ids.length) docker(['rm', '-f', ...ids], true);
    const nets = docker(['network', 'ls', '-q', '--filter', 'label=' + label], true)
      .stdout.trim()
      .split(/\s+/)
      .filter(Boolean);
    if (nets.length) docker(['network', 'rm', ...nets], true);
    containers = docker(['ps', '-aq', '--filter', 'label=' + label], true).stdout.trim();
    networks = docker(['network', 'ls', '-q', '--filter', 'label=' + label], true).stdout.trim();
  } catch (e) {
    errors.push(e.message);
  }
  const clean = !containers && !networks && !errors.length;
  emit({
    type: 'cleanup',
    status: clean ? 'PASS' : 'FAILED',
    expected: { containers: '', networks: '', websiteWrites: false, errors: [] },
    actual: { containers, networks, websiteWrites: false, errors },
  });
  return clean;
}

if (process.argv.includes('--cleanup-only')) {
  const clean = cleanupResources();
  process.exitCode = clean ? 0 : 1;
} else {
  let failed = false;
  try {
    fs.mkdirSync(outDir, { recursive: true });
    docker(['network', 'create', '--internal', '--label', label, net]);
    docker([
      'run', '-d', '--name', pg, '--label', label, '--network', net,
      '--tmpfs', '/var/lib/postgresql/data',
      '-e', 'POSTGRES_PASSWORD=Fixture-only-qa',
      '-e', 'POSTGRES_DB=qa',
      'postgres:16-alpine',
    ]);
    docker([
      'run', '-d', '--name', redis, '--label', label, '--network', net,
      'redis:7-alpine',
    ]);

    let pgReady = false;
    for (let i = 0; i < 60; i++) {
      if (docker(['exec', pg, 'pg_isready', '-U', 'postgres', '-d', 'qa'], true).status === 0) {
        pgReady = true;
        break;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
    if (!pgReady) throw Error('PostgreSQL tmpfs fixture not ready');

    let redisReady = false;
    for (let i = 0; i < 40; i++) {
      if (docker(['exec', redis, 'redis-cli', 'ping'], true).stdout.trim() === 'PONG') {
        redisReady = true;
        break;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150);
    }
    if (!redisReady) throw Error('Redis fixture not ready');

    const qaDbUrl = `postgresql://postgres:Fixture-only-qa@${pg}:5432/qa`;
    const qaRedisUrl = `redis://${redis}:6379`;

    const shellCmd = [
      'cd /app/packages/database',
      '&& (/app/packages/database/node_modules/.bin/prisma db push --schema=/workspace/packages/database/prisma/schema.prisma --skip-generate --accept-data-loss >/tmp/prisma-push.log 2>&1 || { cat /tmp/prisma-push.log; exit 1; })',
      '&& node /workspace/scripts/test-lab/landing-page-api-artifact.cjs',
    ].join(' ');

    const res = docker(
      [
        'run', '--name', testCtn, '--label', label, '--network', net,
        '-e', 'DATABASE_URL=' + qaDbUrl,
        '-e', 'QA_DATABASE_URL=' + qaDbUrl,
        '-e', 'REDIS_URL=' + qaRedisUrl,
        '-e', 'LANDING_PAGE_PLATFORM_SUBDOMAINS_ENABLED=true',
        '-e', 'LANDING_PAGE_PLATFORM_BASE_DOMAIN=pages.qa.invalid',
        '-e', 'LP_CHATBOT_CUSTOM_DOMAIN_E2E_PASS=1',
        '-e', 'LANDING_PAGE_REVALIDATE_SECRET=qa-revalidate-secret-123',
        '-e', 'JWT_SECRET=qa-jwt-secret-only-fixture',
        '--mount', `type=bind,source=${root},target=/workspace,readonly`,
        'aibeego9999-build:20261203-92e05e9',
        'sh', '-c', shellCmd,
      ],
      true,
    );

    const logText = (res.stdout || '') + '\n' + (res.stderr || '');
    fs.writeFileSync(path.join(outDir, 'api-artifact.log'), logText);

    let eventCount = 0;
    for (const line of logText.split(/\r?\n/)) {
      if (line.startsWith('LAB_EVENT ')) {
        process.stdout.write(line + '\n');
        eventCount++;
      }
    }
    if (res.status !== 0 || eventCount === 0) {
      failed = true;
      emit({
        type: 'error',
        status: 'FAILED',
        actual: `Landing Page API container exited ${res.status} with ${eventCount} events. Check tmp/test-lab/${id}/api-artifact.log`,
      });
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.message });
  } finally {
    const clean = cleanupResources();
    process.exitCode = failed || !clean ? 1 : 0;
  }
}
