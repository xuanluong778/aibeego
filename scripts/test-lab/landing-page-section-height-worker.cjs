const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..');
const id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);
const outDir = path.join(root, 'tmp/test-lab', id);
const buildDir = path.join(outDir, 'ui-build');
const label = 'aibeego.section-height=' + id;
const docker = (args) =>
  execFileSync('docker', args, {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 180000,
  }).trim();
const websiteSnapshot = () =>
  docker([
    'ps',
    '--filter',
    'label=com.docker.compose.project=aibeego',
    '--format',
    '{{.ID}} {{.Names}} {{.Image}} {{.State}}',
  ])
    .split(/\r?\n/)
    .filter(Boolean)
    .sort();
let server, browser, origin, baseline, port;
let failed = false;
const contexts = new Set();

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (error) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? error.stack,
      status: 'FAILED',
    });
    throw error;
  }
}
async function runCase(caseId, title, input, fn) {
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer: 'Real Builder/renderer + Chromium + isolated API fixtures',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e;
      for (const c of contexts)
        for (const p of c.pages())
          await p
            .screenshot({ path: path.join(outDir, 'failure.png'), fullPage: true })
            .catch(() => {});
    } finally {
      for (const c of contexts) await c.close();
      contexts.clear();
      const remaining = browser.contexts().length;
      if (remaining) {
        failed = true;
        error ||= new Error('Context cleanup failed');
      }
      emit({
        type: 'teardown-case',
        status: remaining ? 'FAILED' : 'PASS',
        expected: 0,
        actual: remaining,
      });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.stack });
  });
}
async function openHarness(viewport) {
  const c = await browser.newContext({ viewport, locale: 'vi-VN', serviceWorkers: 'block' });
  contexts.add(c);
  await c.addInitScript(() =>
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa-height', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    ),
  );
  let spec;
  const requests = [],
    errors = [];
  await c.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.pathname.startsWith('/api/v1/')) {
      const api = url.pathname.slice('/api/v1'.length);
      const body = ['POST', 'PATCH', 'PUT'].includes(req.method()) ? req.postDataJSON() : null;
      requests.push({ method: req.method(), path: api, body });
      if (api === '/auth/me')
        return route.fulfill({
          json: {
            id: 'qa-height',
            email: 'qa@aibeego.invalid',
            role: 'OWNER',
            permissions: ['landing_page.write', 'lead.read', 'lead.write'],
          },
        });
      if (api === '/landing-pages/qa-height-page')
        return route.fulfill({
          json: {
            id: 'qa-height-page',
            name: 'Section height QA',
            slug: 'section-height-qa',
            status: 'DRAFT',
            draftSpec: spec,
          },
        });
      if (api.endsWith('/autosave'))
        return route.fulfill({
          json: {
            ok: true,
            clientRevision: body?.clientRevision ?? 1,
            requestId: body?.requestId ?? null,
            updatedAt: new Date().toISOString(),
          },
        });
      if (api.endsWith('/versions')) return route.fulfill({ json: { versions: [] } });
      if (api.endsWith('/forms')) return route.fulfill({ json: [] });
      return route.fulfill({ json: { items: [] } });
    }
    if (url.origin !== origin || !['GET', 'HEAD'].includes(req.method()))
      return route.abort('blockedbyclient');
    return route.continue();
  });
  const page = await c.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  return {
    page,
    errors,
    requests,
    setCreamParitySpec: (value) => {
      spec = value;
    },
  };
}
async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  baseline = websiteSnapshot();
  assert.equal(docker(['ps', '-aq', '--filter', 'label=' + label]), '');
  const candidates = [process.env.LP_PLAYWRIGHT_MODULE, 'playwright', 'playwright-core'].filter(
    Boolean,
  );
  const pnpm = path.join(root, 'node_modules/.pnpm');
  if (fs.existsSync(pnpm)) {
    for (const name of fs.readdirSync(pnpm).filter((n) => n.startsWith('playwright-core@'))) {
      candidates.push(path.join(pnpm, name, 'node_modules/playwright-core'));
    }
  }
  let pw;
  for (const candidate of candidates) {
    try {
      pw = require(candidate);
      break;
    } catch {}
  }
  assert.ok(pw, 'Install Playwright or set LP_PLAYWRIGHT_MODULE');
  fs.mkdirSync(buildDir, { recursive: true });
  const log = docker([
    'run',
    '--name',
    'section-height-build-' + id,
    '--label',
    label,
    '--network',
    'none',
    '--mount',
    `type=bind,source=${root},target=/workspace,readonly`,
    '--mount',
    `type=bind,source=${buildDir},target=/output`,
    process.env.LP_UI_BUILD_IMAGE || 'aibeego9999-build:20261203-92e05e9',
    'node',
    '/workspace/scripts/test-lab/landing-page-section-height-build.cjs',
  ]);
  fs.writeFileSync(path.join(outDir, 'build.log'), log);
  server = http.createServer((req, res) => {
    const file = req.url === '/ui.js' ? 'ui.js' : req.url === '/ui.css' ? 'ui.css' : null;
    res.setHeader(
      'Content-Type',
      file === 'ui.js' ? 'application/javascript' : file ? 'text/css' : 'text/html; charset=utf-8',
    );
    res.end(
      file
        ? fs.readFileSync(path.join(buildDir, file))
        : '<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><body><div id="root"></div><script src="/ui.js"></script></body></html>',
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
  origin = 'http://127.0.0.1:' + port;
  let executablePath = process.env.LP_CHROMIUM_PATH;
  if (!executablePath && process.platform === 'win32') {
    const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
    executablePath = fs
      .readdirSync(cache)
      .filter((s) => /^chromium-\d+$/.test(s))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
      .map((s) => path.join(cache, s, 'chrome-win64/chrome.exe'))
      .find(fs.existsSync);
  }
  browser = await pw.chromium.launch({ headless: true, executablePath });
  emit({
    type: 'setup',
    status: 'PASS',
    input: { origin, baseline },
    expected: { websiteWrites: false },
    actual: { websiteWrites: false },
  });
  await require('./landing-page-section-height-cases.cjs')({
    runCase,
    step,
    openHarness,
    outDir,
    openBuilder: (page) => page.goto(origin),
  });
}
main()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(async () => {
    const errors = [];
    let portClosed = false,
      containersRemoved = false,
      websiteUnchanged = false;
    try {
      for (const c of contexts) await c.close();
      await browser?.close();
      if (server) await new Promise((resolve) => server.close(resolve));
      portClosed = !port;
      if (port) {
        try {
          await fetch(origin, { signal: AbortSignal.timeout(500) });
        } catch {
          portClosed = true;
        }
      }
      const ids = docker(['ps', '-aq', '--filter', 'label=' + label])
        .split(/\s+/)
        .filter(Boolean);
      if (ids.length) docker(['rm', '-f', ...ids]);
      containersRemoved = docker(['ps', '-aq', '--filter', 'label=' + label]) === '';
      assert.equal(path.dirname(buildDir), outDir);
      fs.rmSync(buildDir, { recursive: true, force: true });
      websiteUnchanged = JSON.stringify(websiteSnapshot()) === JSON.stringify(baseline);
    } catch (e) {
      errors.push(e.message);
    }
    const actual = {
      browserClosed: !browser || !browser.isConnected(),
      portClosed,
      containersRemoved,
      buildDirectoryRemoved: !fs.existsSync(buildDir),
      websiteUnchanged,
      websiteWrites: false,
      errors,
    };
    const expected = {
      browserClosed: true,
      portClosed: true,
      containersRemoved: true,
      buildDirectoryRemoved: true,
      websiteUnchanged: true,
      websiteWrites: false,
      errors: [],
    };
    const clean = JSON.stringify(actual) === JSON.stringify(expected);
    emit({ type: 'cleanup', status: clean ? 'PASS' : 'FAILED', expected, actual });
    process.exitCode = failed || !clean ? 1 : 0;
  });
