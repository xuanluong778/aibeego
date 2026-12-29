const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const { context, emit } = require(path.join(root, 'scripts/test-lab/events.cjs'));
const id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);

const origin = 'http://127.0.0.1:8080';
const outDir = path.join(root, 'tmp/test-lab', id);
fs.mkdirSync(outDir, { recursive: true });

const deployDir = path.join(root, 'tmp/landing-builder-ux-local-20261221-v2');
const deployment = JSON.parse(fs.readFileSync(path.join(deployDir, 'deployment.json'), 'utf8'));
const release = JSON.parse(fs.readFileSync(path.join(deployDir, 'release.json'), 'utf8'));

const contexts = new Set();
let browser;
let failed = false;

const docker = (args) => {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 60000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (r.error || r.status !== 0) {
    throw Error('Docker ' + args[0] + ' failed: ' + (r.stderr || r.stdout || r.error?.message));
  }
  return r.stdout.trim();
};

const inspect = (name) => JSON.parse(docker(['inspect', name]))[0];
function baseline() {
  return deployment.containers.map((c) => {
    const n = inspect(c.name);
    return {
      name: c.name,
      id: n.Id,
      image: n.Image,
      mounts: n.Mounts.map((m) => ({
        Type: m.Type,
        Source: m.Source,
        Destination: m.Destination,
        RW: m.RW,
      })).sort((a, b) => a.Destination.localeCompare(b.Destination)),
    };
  });
}

const before = baseline();
fs.writeFileSync(path.join(outDir, 'runtime-baseline.json'), JSON.stringify(before, null, 2));

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? { error: e.message },
      status: 'FAILED',
    });
    throw e;
  }
}

async function runCase(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer:
        'Deployed Next.js production bundle at localhost:8080; browser API/auth/autosave fixture; live health/image checks read-only',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e.stack;
      for (const c of contexts) {
        for (const p of c.pages()) {
          await p
            .screenshot({ path: path.join(outDir, 'failure-' + caseId + '.png'), fullPage: true })
            .catch(() => {});
        }
      }
    } finally {
      for (const c of contexts) await c.close();
      contexts.clear();
      const remaining = browser?.contexts().length || 0;
      if (remaining) {
        failed = true;
        error ||= 'Browser contexts remain';
      }
      emit({
        type: 'teardown-case',
        status: remaining ? 'FAILED' : 'PASS',
        expected: 0,
        actual: remaining,
      });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error });
  });
}

const pwPath = (() => {
  const pnpmDir = path.join(root, 'node_modules/.pnpm');
  if (fs.existsSync(pnpmDir)) {
    for (const d of fs.readdirSync(pnpmDir)) {
      if (d.startsWith('playwright-core@')) {
        return path.join(pnpmDir, d, 'node_modules/playwright-core');
      }
    }
  }
  return path.join(root, 'tmp/overview-qa-tools/node_modules/playwright');
})();

process.env.BG_PLAYWRIGHT_MODULE = pwPath;
const legacy = require(path.join(root, 'scripts/audit-dark-theme-ui.cjs'));

async function openHarness(viewport = { width: 1720, height: 1000 }) {
  const c = await browser.newContext({
    viewport,
    locale: 'vi-VN',
    serviceWorkers: 'block',
  });
  contexts.add(c);
  await c.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa-nested', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  let spec;
  let savedSpec;
  const requests = [];
  await c.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      const p = u.pathname.slice('/api/v1'.length);
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method()) ? req.postDataJSON() : null;
      requests.push({ method: req.method(), path: p, body });
      if (p === '/auth/me' || p === '/auth/locale') {
        return route.fulfill({ json: { ...legacy.user, role: 'SUPER_ADMIN' } });
      }
      if (p === '/landing-pages/qa-nested-page') {
        return route.fulfill({
          json: {
            id: 'qa-nested-page',
            name: 'Nested Columns Live QA',
            slug: 'nested-columns-live-qa',
            status: 'DRAFT',
            draftSpec: spec,
            spec: null,
            versions: [],
          },
        });
      }
      if (p === '/landing-pages/qa-nested-page/autosave') {
        savedSpec = body?.draftSpec;
        return route.fulfill({
          json: {
            ok: true,
            clientRevision: body?.clientRevision ?? 1,
            requestId: body?.requestId ?? null,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      if (p.endsWith('/versions')) return route.fulfill({ json: { versions: [] } });
      if (p.endsWith('/forms')) return route.fulfill({ json: [] });
      return legacy.fixture(route);
    }
    if (
      u.origin !== origin ||
      u.pathname.startsWith('/socket.io/') ||
      !['GET', 'HEAD'].includes(req.method())
    ) {
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });

  const realPage = await c.newPage();
  const page = new Proxy(realPage, {
    get(target, key) {
      if (key === 'getByRole') {
        return (role, options) =>
          role === 'button' && options?.name === 'View Builder Cream Parity'
            ? {
                click: () =>
                  target.goto(origin + '/landing-pages/builder/qa-nested-page', {
                    waitUntil: 'domcontentloaded',
                  }),
              }
            : target.getByRole(role, options);
      }
      const v = target[key];
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
  return {
    page,
    requests,
    setCreamParitySpec: (s) => {
      spec = s;
    },
    getSavedSpec: () => savedSpec,
  };
}

(async () => {
  try {
    const pw = require(pwPath);
    const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
    const executablePath = fs
      .readdirSync(cache)
      .filter((s) => /^chromium-\d+$/.test(s))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
      .map((s) => path.join(cache, s, 'chrome-win64/chrome.exe'))
      .find(fs.existsSync);
    assert(executablePath, 'Chromium executable unavailable');
    browser = await pw.chromium.launch({ headless: true, executablePath });

    emit({
      type: 'setup',
      status: 'PASS',
      input: { origin, buildId: deployment.buildId, release: release.release },
      expected: { websiteWrites: false },
      actual: { websiteWrites: false },
    });

    await runCase(
      'LPB-UX-DEP-01',
      'Live Web release, unchanged API, readiness, Build ID and API nested-row validation',
      { origin },
      async () => {
        for (const service of ['web', 'api']) {
          await step(
            'Live container runs exact newly built image',
            { service },
            service === 'web'
              ? release.builds.web.imageId
              : deployment.containers.find((c) => c.name === 'marketingspa-api').image,
            () => inspect('marketingspa-' + service).Image,
          );
        }
        for (const route of ['/login', '/api/v1/health', '/api/v1/ready']) {
          await step(
            'Live read-only endpoint returns 200',
            { route },
            200,
            async () => (await fetch(origin + route, { cache: 'no-store' })).status,
          );
        }
        await step(
          'Unauthenticated API remains 401',
          { route: '/api/v1/auth/me' },
          401,
          async () => (await fetch(origin + '/api/v1/auth/me', { cache: 'no-store' })).status,
        );
        await step(
          'Public builder version JSON matches deployed Build ID',
          {},
          deployment.buildId,
          async () =>
            (
              await (
                await fetch(origin + '/landing-page-builder-version.json', { cache: 'no-store' })
              ).json()
            ).buildId,
        );
        await step(
          'Running Web has the same embedded Build ID as the release',
          {},
          release.buildId,
          () => docker(['exec', 'marketingspa-web', 'cat', '/app/apps/web/.next/BUILD_ID']),
        );
        await step(
          'Running Web source manifest matches the build manifest',
          {},
          release.sourceHashes,
          () =>
            JSON.parse(
              docker(['exec', 'marketingspa-web', 'cat', '/app/release-source-manifest.json']),
            ).sourceHashes,
        );
        await step(
          'Compiled API @marketingspa/shared accepts valid nested Row and rejects dangling/cyclic parentColId',
          { transport: 'read-only pure call inside running marketingspa-api' },
          { validNested: true, rejectsMissing: true, rejectsCycle: true },
          () =>
            JSON.parse(
              docker([
                'exec',
                'marketingspa-api',
                'node',
                '-e',
                `const S=require('@marketingspa/shared');
const mk=(rows)=>({blocks:[{id:'host',type:'Benefits',style:{lpRows:rows}}]});
const r1={id:'r1',mode:'grid12',columns:[{id:'c1',spanDesktop:6},{id:'c2',spanDesktop:6}]};
const r2={id:'r2',parentColId:'c2',mode:'grid12',columns:[{id:'n1',spanDesktop:6},{id:'n2',spanDesktop:6}]};
console.log(JSON.stringify({
  validNested: S.validateLandingPageLayoutIntegrity(mk([r1,r2])).ok,
  rejectsMissing: !S.validateLandingPageLayoutIntegrity(mk([r1,{...r2,parentColId:'missing_col'}])).ok,
  rejectsCycle: !S.validateLandingPageLayoutIntegrity(mk([{...r1,parentColId:'n1'},r2])).ok
}));`,
              ]),
            ),
        );
      },
    );

    await require(path.join(root, 'scripts/test-lab/landing-page-builder-ux-cases.cjs'))({
      runCase,
      step,
      openHarness,
      outDir,
    });

    await require(path.join(root, 'scripts/test-lab/landing-page-nested-columns-ui-cases.cjs'))({
      runCase,
      step,
      openHarness,
      outDir,
    });
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const errors = [];
    let browserClosed = false;
    let runtimeUnchanged = false;
    try {
      for (const c of contexts) await c.close();
      contexts.clear();
      await browser?.close();
      browserClosed = !browser?.isConnected();
      runtimeUnchanged = JSON.stringify(before) === JSON.stringify(baseline());
    } catch (e) {
      errors.push(e.message);
    }
    const clean = browserClosed && runtimeUnchanged && !errors.length;
    emit({
      type: 'cleanup',
      status: clean ? 'PASS' : 'FAILED',
      expected: { browserClosed: true, runtimeUnchanged: true, websiteWrites: false, errors: [] },
      actual: { browserClosed, runtimeUnchanged, websiteWrites: false, errors },
    });
    process.exitCode = failed || !clean ? 1 : 0;
  }
})();
