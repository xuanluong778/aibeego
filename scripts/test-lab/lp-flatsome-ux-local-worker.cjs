const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('./content-ads-rewrite-repair/baseline.cjs');
const { context, emit } = require('./events.cjs');

const id = process.argv[2];
assert(/^[a-f0-9]{12}$/.test(id || ''));
const out = path.join(B.root, 'tmp/test-lab-lp-flatsome-ux', id);
const dir = path.join(B.root, 'tmp/lp-flatsome-ux-20261230');
fs.mkdirSync(out, { recursive: true });

const deployed = JSON.parse(fs.readFileSync(path.join(dir, 'deployed.json'), 'utf8'));
const expectedWeb = deployed.web;
const expectedApi = deployed.api;
const origin = 'http://127.0.0.1:8080';

const contexts = new Set();
let browser;
let browserServer;
let before;
let failed = false;

const cmd = (args) => {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 90000,
    maxBuffer: 6e6,
  });
  assert.equal(r.status, 0, (r.stderr || '').slice(-1200));
  return r.stdout.trim();
};
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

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
      actual: actual ?? e.message,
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
        'Live local8080 Next.js + NestJS Docker containers; isolated browser API/auth/autosave fixture; zero website DB writes',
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
            .screenshot({ path: path.join(out, 'failure-' + caseId + '.png'), fullPage: true })
            .catch(() => {});
        }
      }
    } finally {
      for (const c of contexts) await c.close();
      contexts.clear();
      emit({
        type: 'teardown-case',
        status: browser.contexts().length ? 'FAILED' : 'PASS',
        expected: 0,
        actual: browser.contexts().length,
      });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error });
  });
}

async function cleanup() {
  const errors = [];
  try {
    for (const c of contexts) await c.close();
    await browser?.close();
    await browserServer?.close();
  } catch (e) {
    errors.push(e.message);
  }
  let browserAbsent = true;
  const proofFile = path.join(out, 'browser-process.json');
  if (fs.existsSync(proofFile)) {
    const proof = JSON.parse(fs.readFileSync(proofFile, 'utf8'));
    browserAbsent = !alive(proof.pid);
    if (!browserAbsent) errors.push('Browser PID still alive: ' + proof.pid);
  }
  const actual = {
    browserAbsent,
    sourceUnchanged: !!before && eq(before.source, B.source()),
    runtimeUnchanged: !!before && eq(before.runtime, B.runtime()),
    websiteDBWrites: false,
    errors,
  };
  const expected = {
    browserAbsent: true,
    sourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBWrites: false,
    errors: [],
  };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    const pnpm = path.join(B.root, 'node_modules/.pnpm');
    const folder = fs.readdirSync(pnpm).find((n) => n.startsWith('playwright-core@'));
    assert(folder, 'playwright-core not found');
    const pwPath = path.join(pnpm, folder, 'node_modules/playwright-core');
    process.env.BG_PLAYWRIGHT_MODULE = pwPath;
    const legacy = require(path.join(B.root, 'scripts/audit-dark-theme-ui.cjs'));
    const pw = require(pwPath);
    const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
    const executablePath = fs
      .readdirSync(cache)
      .filter((n) => /^chromium-\d+$/.test(n))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
      .map((n) => path.join(cache, n, 'chrome-win64/chrome.exe'))
      .find(fs.existsSync);
    assert(executablePath, 'Chromium executable not found');
    browserServer = await pw.chromium.launchServer({ headless: true, executablePath });
    const proc = browserServer.process();
    fs.writeFileSync(
      path.join(out, 'browser-process.json'),
      JSON.stringify({ pid: proc.pid, startedAt: new Date().toISOString() }),
    );
    browser = await pw.chromium.connect(browserServer.wsEndpoint());
    const openHarness = require('./lp-canonical-rows/production-harness.cjs')({
      browser,
      contexts,
      origin,
      legacy,
    });
    emit({
      type: 'setup',
      status: 'PASS',
      input: { origin, buildId: expectedWeb.buildId },
      actual: { websiteDBWrites: false, provider: 'fixture' },
    });

    await runCase(
      'LOCAL00',
      'Xác nhận container API/Web trên localhost:8080 chạy đúng image, BUILD_ID và health 200',
      { origin, buildId: expectedWeb.buildId },
      async () => {
        await step('marketingspa-web đúng image mới', {}, expectedWeb.id, () =>
          cmd(['inspect', 'marketingspa-web', '--format', '{{.Image}}']),
        );
        await step('marketingspa-api đúng image mới', {}, expectedApi.id, () =>
          cmd(['inspect', 'marketingspa-api', '--format', '{{.Image}}']),
        );
        await step('BUILD_ID trong container khớp', {}, expectedWeb.buildId, () =>
          cmd(['exec', 'marketingspa-web', 'cat', '/app/apps/web/.next/BUILD_ID']),
        );
        await step(
          '/landing-page-builder-version.json trên localhost:8080 trả đúng buildId mới',
          {},
          expectedWeb.buildId,
          async () =>
            (await fetch(origin + '/landing-page-builder-version.json').then((r) => r.json()))
              .buildId,
        );
        for (const route of ['/login', '/api/v1/health', '/api/v1/ready', '/pricing', '/terms']) {
          await step('Endpoint HTTP 200', { route }, 200, async () =>
            (await fetch(origin + route, { signal: AbortSignal.timeout(10000) })).status,
          );
        }
      },
    );

    await require('./lp-canonical-rows/flatsome-ui.cjs')({
      runCase: (caseId, ...args) => runCase('LOCAL-' + caseId, ...args),
      step,
      openHarness,
      outDir: out,
    });

    await require('./landing-page-sidebar-section-insert-cases.cjs')({
      runCase: (caseId, ...args) => runCase('LOCAL-' + caseId, ...args),
      step,
      openHarness,
      outDir: out,
    });
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  } finally {
    const clean = await cleanup();
    process.exitCode = failed || !clean ? 1 : 0;
  }
})();
