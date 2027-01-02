const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('./baseline.cjs');

const root = B.root;
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab-lp-thank-you-surface', id);
fs.mkdirSync(out, { recursive: true });

const API_TAG = 'aibeego-api:lp-thank-you-surface-20270102-local';
const WEB_TAG = 'aibeego-web:lp-thank-you-surface-20270102-local';
const API_OLD_TAG = 'aibeego-api:before-lp-thank-you-surface-20270102';
const WEB_OLD_TAG = 'aibeego-web:before-lp-thank-you-surface-20270102';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';
const WORK_DIR = path.join(root, 'tmp/lp-thank-you-surface-local-' + id);

const composeBase = ['compose', '-p', 'aibeego', '-f', 'docker-compose.yml', '-f', 'docker-compose.local-db.yml'];

function dockerCmd(args, label, timeout = 300000) {
  const composeExe = 'C:/Program Files/Docker/cli-plugins/docker-compose.exe';
  const useCompose = args[0] === 'compose' && process.platform === 'win32' && fs.existsSync(composeExe);
  const r = spawnSync(useCompose ? composeExe : 'docker', useCompose ? args.slice(1) : args, {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    timeout,
    maxBuffer: 25e6,
  });
  fs.writeFileSync(path.join(out, label + '.log'), (r.stdout || '') + '\n---STDERR---\n' + (r.stderr || ''));
  assert.equal(r.status, 0, `${label} failed (exit=${r.status}): ${(r.stderr || r.stdout || '').slice(-1500)}`);
  return (r.stdout || '').trim();
}

function inspectContainer(name) {
  return JSON.parse(dockerCmd(['inspect', name], 'inspect-' + name))[0];
}

function readDbCounts() {
  return dockerCmd(
    [
      'exec',
      'marketingspa-postgres',
      'psql',
      '-U',
      'marketingspa',
      '-d',
      'marketingspa',
      '-At',
      '-c',
      'SELECT (SELECT count(*) FROM landing_pages),(SELECT count(*) FROM leads),(SELECT count(*) FROM customers),(SELECT count(*) FROM users),(SELECT count(*) FROM work_tasks);',
    ],
    'db-counts',
    20000,
  );
}

function readRuntimeSnapshot() {
  return ['marketingspa-postgres', 'marketingspa-redis', 'marketingspa-worker', 'marketingspa-nginx', 'marketingspa-api', 'marketingspa-web'].map(
    (n) => {
      const c = inspectContainer(n);
      const envDigest = crypto.createHash('sha256').update((c.Config.Env || []).slice().sort().join('\n')).digest('hex');
      return { name: n, image: c.Image, state: c.State?.Status, envDigest };
    },
  );
}

function copyWorkspaceTree(dst) {
  const skipNames = new Set(['node_modules', '.next', 'dist', '.git', 'tmp', 'backups', '.tmp', '.pnpm-store']);
  const skipPaths = new Set(['apps/api/uploads', 'apps/api/uploads-private']);
  const copyDir = (rel) => {
    const srcDir = path.join(root, rel);
    const dstDir = path.join(dst, rel);
    if (!fs.existsSync(srcDir)) return;
    fs.mkdirSync(dstDir, { recursive: true });
    for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
      if (skipNames.has(ent.name)) continue;
      const r = rel ? rel + '/' + ent.name : ent.name;
      if (skipPaths.has(r)) continue;
      if (ent.name.endsWith('.tsbuildinfo') || ent.name.endsWith('.dump') || ent.name.endsWith('.sql')) continue;
      if (ent.isDirectory()) copyDir(r);
      else if (ent.isFile()) fs.copyFileSync(path.join(root, r), path.join(dst, r));
    }
  };
  for (const dirName of ['apps/web', 'apps/api', 'packages/shared', 'packages/config', 'packages/database', 'scripts']) {
    copyDir(dirName);
  }
  for (const fileName of ['package.json', 'pnpm-workspace.yaml', 'tsconfig.json', 'turbo.json', '.eslintrc.cjs', '.prettierrc', '.prettierignore']) {
    const p = path.join(root, fileName);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(dst, fileName));
  }
}

async function waitHealthy() {
  for (let i = 0; i < 60; i++) {
    try {
      const statuses = await Promise.all(
        ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
          fetch('http://127.0.0.1:8080' + p, { signal: AbortSignal.timeout(3000) }).then((r) => r.status),
        ),
      );
      if (statuses.every((s) => s === 200)) return statuses;
    } catch {
      /* waiting */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('localhost:8080 health checks timed out');
}

function rollback() {
  const rb = path.join(root, 'deploy/local-lp-thank-you-surface-rollback.yml');
  if (!fs.existsSync(rb)) return;
  dockerCmd([...composeBase, '-f', 'deploy/local-lp-thank-you-surface-rollback.yml', 'up', '-d', '--no-deps', '--no-build', 'api', 'web'], 'rollback-up');
  dockerCmd(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'rollback-nginx');
}

let beforeRuntime;
let beforeDb;
let beforeSource;
let failed = false;
let deployedAttempted = false;

(async () => {
  try {
    beforeRuntime = readRuntimeSnapshot();
    beforeDb = readDbCounts();
    beforeSource = B.source();
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBWrites: false, containers: beforeRuntime.length },
      actual: { websiteDBWrites: false, containers: beforeRuntime.length, dbCounts: beforeDb },
    });

    await context.run('TY-BLD-01', async () => {
      const input = { targets: ['api', 'web'], offlineBuild: true, dbPreserved: true, otherContainersUntouched: true };
      const expected = {
        apiUpdated: true,
        webUpdated: true,
        nginxReloaded: true,
        health200: [200, 200, 200],
        protectedContainersIntact: true,
        envDigestUnchanged: true,
        dbCountsUnchanged: true,
      };
      emit({
        type: 'case-start',
        id: 'TY-BLD-01',
        title: 'Build scoped @marketingspa/api + @marketingspa/web từ source hiện tại & cập nhật http://localhost:8080',
        input,
        expected,
      });

      let actual;
      let err;
      try {
        fs.mkdirSync(WORK_DIR, { recursive: true });
        const srcCtx = path.join(WORK_DIR, 'ctx');
        copyWorkspaceTree(srcCtx);

        const prevApi = inspectContainer('marketingspa-api');
        const prevWeb = inspectContainer('marketingspa-web');
        dockerCmd(['tag', prevApi.Image, API_OLD_TAG], 'tag-api-old');
        dockerCmd(['tag', prevWeb.Image, WEB_OLD_TAG], 'tag-web-old');

        const apiDf = [
          `FROM ${BUILDDEPS_TAG} AS builder`,
          'RUN rm -rf /app/apps/api/src /app/packages/shared/src /app/packages/database/src /app/packages/database/prisma /app/packages/config',
          'COPY . .',
          'ENV DATABASE_URL="postgresql://x:x@127.0.0.1:1/x"',
          'RUN pnpm exec prisma generate --schema=packages/database/prisma/schema.prisma >/dev/null && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/database build && pnpm --filter @marketingspa/api build',
          `FROM ${prevApi.Image} AS runner`,
          'RUN rm -rf /app/dist /tmp/shared-dist',
          'COPY --from=builder /app/apps/api/dist /app/dist',
          'COPY --from=builder /app/packages/shared/dist /tmp/shared-dist',
          'COPY --from=builder /app/packages/shared/package.json /tmp/shared-pkg.json',
          'RUN dest="$(readlink -f /app/node_modules/@marketingspa/shared)" && rm -rf "$dest/dist" && cp -a /tmp/shared-dist "$dest/dist" && cp /tmp/shared-pkg.json "$dest/package.json" && rm -rf /tmp/shared-dist /tmp/shared-pkg.json',
        ].join('\n');
        fs.writeFileSync(path.join(srcCtx, 'Api.Dockerfile'), apiDf);
        dockerCmd(['build', '--force-rm', '--network=none', '--pull=false', '-f', path.join(srcCtx, 'Api.Dockerfile'), '-t', API_TAG, srcCtx], 'docker-build-api', 1200000);

        const webEnvMap = Object.fromEntries(
          (prevWeb.Config.Env || []).map((s) => {
            const idx = s.indexOf('=');
            return [s.slice(0, idx), s.slice(idx + 1)];
          }),
        );
        const buildEnv = {
          NEXT_TELEMETRY_DISABLED: '1',
          DOCKER_BUILD: 'true',
          NODE_ENV: 'production',
          LP_RELEASE_BUILD: '1',
          NEXT_PUBLIC_APP_URL: webEnvMap.NEXT_PUBLIC_APP_URL || 'http://localhost:8080',
          NEXT_PUBLIC_API_URL: webEnvMap.NEXT_PUBLIC_API_URL || 'http://localhost:8080',
          NEXT_PUBLIC_WS_URL: webEnvMap.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080',
          NEXT_PUBLIC_GOOGLE_CLIENT_ID: webEnvMap.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
          API_INTERNAL_URL: webEnvMap.API_INTERNAL_URL || 'http://api:4000',
        };
        const originalWebDf = fs.readFileSync(path.join(root, 'apps/web/Dockerfile'), 'utf8');
        const runnerStage = originalWebDf.slice(originalWebDf.indexOf('FROM node:20-alpine AS runner'));
        const webDf = [
          `FROM ${BUILDDEPS_TAG} AS builder`,
          'RUN rm -rf /app/apps/web/src /app/apps/web/public /app/apps/api/src /app/packages/shared/src /app/packages/config /app/scripts',
          'COPY . .',
          'ENV ' + Object.entries(buildEnv).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' '),
          "RUN find apps/web/src apps/api/src packages/shared/src scripts -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} + && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/web build",
          runnerStage,
        ].join('\n');
        fs.writeFileSync(path.join(srcCtx, 'Web.Dockerfile'), webDf);
        dockerCmd(['build', '--force-rm', '--network=none', '--pull=false', '-f', path.join(srcCtx, 'Web.Dockerfile'), '-t', WEB_TAG, srcCtx], 'docker-build-web', 1200000);

        fs.mkdirSync(path.join(root, 'deploy'), { recursive: true });
        fs.writeFileSync(
          path.join(root, 'deploy/local-lp-thank-you-surface.yml'),
          `services:\n  api:\n    image: ${API_TAG}\n  web:\n    image: ${WEB_TAG}\n`,
        );
        fs.writeFileSync(
          path.join(root, 'deploy/local-lp-thank-you-surface-rollback.yml'),
          `services:\n  api:\n    image: ${API_OLD_TAG}\n  web:\n    image: ${WEB_OLD_TAG}\n`,
        );

        deployedAttempted = true;
        dockerCmd(
          [...composeBase, '-f', 'deploy/local-lp-thank-you-surface.yml', 'up', '-d', '--no-deps', '--no-build', 'api', 'web'],
          'deploy-up',
          240000,
        );
        dockerCmd(['exec', 'marketingspa-nginx', 'nginx', '-t'], 'nginx-test');
        dockerCmd(['exec', 'marketingspa-nginx', 'nginx', '-s', 'reload'], 'nginx-reload');

        const health200 = await waitHealthy();
        const afterRuntime = readRuntimeSnapshot();
        const afterDb = readDbCounts();

        const apiImgNow = inspectContainer('marketingspa-api').Image;
        const webImgNow = inspectContainer('marketingspa-web').Image;
        const expectedApiId = JSON.parse(dockerCmd(['image', 'inspect', API_TAG], 'img-api'))[0].Id;
        const expectedWebId = JSON.parse(dockerCmd(['image', 'inspect', WEB_TAG], 'img-web'))[0].Id;

        const protectedNames = ['marketingspa-postgres', 'marketingspa-redis', 'marketingspa-worker', 'marketingspa-nginx'];
        const protectedContainersIntact = protectedNames.every((name) => {
          const b = beforeRuntime.find((x) => x.name === name);
          const a = afterRuntime.find((x) => x.name === name);
          return b && a && b.image === a.image && a.state === 'running';
        });
        const envDigestUnchanged = ['marketingspa-api', 'marketingspa-web'].every((name) => {
          const b = beforeRuntime.find((x) => x.name === name);
          const a = afterRuntime.find((x) => x.name === name);
          return b && a && b.envDigest === a.envDigest;
        });

        actual = {
          apiUpdated: apiImgNow === expectedApiId,
          webUpdated: webImgNow === expectedWebId,
          nginxReloaded: true,
          health200,
          protectedContainersIntact,
          envDigestUnchanged,
          dbCountsUnchanged: afterDb === beforeDb,
        };
        assert.deepEqual(actual, expected);
        emit({ type: 'assertion', title: 'Local8080 API + Web deploy scoped & integrity verified', status: 'PASS', input, expected, actual });
      } catch (e) {
        failed = true;
        err = e;
        if (deployedAttempted) {
          try {
            rollback();
          } catch {
            /* ignore */
          }
        }
        emit({ type: 'assertion', title: 'Local8080 API + Web deploy scoped & integrity verified', status: 'FAILED', input, expected, actual: actual || { error: e.message } });
      }
      emit({ type: 'case-end', status: err ? 'FAILED' : 'PASS', error: err?.message });
    });
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const errors = [];
    try {
      fs.rmSync(WORK_DIR, { recursive: true, force: true });
    } catch (e) {
      errors.push(e.message);
    }
    const cleanActual = {
      workDirRemoved: !fs.existsSync(WORK_DIR),
      sourceUnchanged: Boolean(beforeSource) && eq(B.source(), beforeSource),
      websiteDBRestored: false,
      errors,
    };
    const cleanExpected = { workDirRemoved: true, sourceUnchanged: true, websiteDBRestored: false, errors: [] };
    const clean = eq(cleanActual, cleanExpected);
    emit({ type: 'cleanup', status: clean ? 'PASS' : 'FAILED', expected: cleanExpected, actual: cleanActual });
    process.exitCode = failed || !clean ? 1 : 0;
  }
})();
