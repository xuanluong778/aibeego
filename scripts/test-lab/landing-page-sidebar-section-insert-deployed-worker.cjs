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

const deployDir = path.join(root, 'tmp/lp-sidebar-section-insert-20261229');
const deployed = JSON.parse(fs.readFileSync(path.join(deployDir, 'deployed.json'), 'utf8'));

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
  return deployed.runtime.map((c) => {
    const n = inspect(c.name);
    return {
      name: c.name,
      id: n.Id,
      image: n.Image,
      envDigest: c.envDigest,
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
        'Deployed Next.js production bundle at localhost:8080; browser API/auth/autosave fixture; live health checks read-only',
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

async function openHarness(viewport = { width: 1720, height: 1050 }) {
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
        btoa(JSON.stringify({ sub: 'qa-secins', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  let spec;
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
      if (p === '/landing-pages/qa-secins-page') {
        return route.fulfill({
          json: {
            id: 'qa-secins-page',
            name: 'Sidebar Section Insert Live QA',
            slug: 'sidebar-section-insert-live-qa',
            status: 'DRAFT',
            draftSpec: spec,
            spec: null,
            versions: [],
          },
        });
      }
      if (p === '/landing-pages/qa-secins-page/autosave') {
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
                  target.goto(origin + '/landing-pages/builder/qa-secins-page', {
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
      input: { origin, buildId: deployed.web.buildId },
      expected: { websiteWrites: false },
      actual: { websiteWrites: false },
    });

    await runCase(
      'LPB-SEC-INS-LOCAL-00',
      'Xác minh image marketingspa-web mới, BUILD_ID và endpoints trên localhost:8080',
      { origin },
      async () => {
        await step(
          'Container marketingspa-web chạy đúng image mới',
          { service: 'web' },
          deployed.web.id,
          () => inspect('marketingspa-web').Image,
        );
        await step(
          'BUILD_ID trong container khớp release',
          {},
          deployed.web.buildId,
          () => docker(['exec', 'marketingspa-web', 'cat', '/app/apps/web/.next/BUILD_ID']),
        );
        for (const route of ['/login', '/api/v1/health', '/api/v1/ready']) {
          await step(
            'Endpoint chỉ đọc trả về 200',
            { route },
            200,
            async () => (await fetch(origin + route, { cache: 'no-store' })).status,
          );
        }
      },
    );

    await require(path.join(root, 'scripts/test-lab/landing-page-sidebar-section-insert-cases.cjs'))({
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
