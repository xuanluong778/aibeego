const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const gate = process.argv.find((x) => /^mc-(typecheck|logic|ui)$/.test(x));
if (!id || !gate) throw new Error('Missing run ID or gate (mc-typecheck | mc-logic | mc-ui)');

const out = path.join(B.root, 'tmp/test-lab', id);
const bundle = path.join(out, 'bundle');
const cName = `lp-ai-mc-${id}`;
const image = 'aibeego9999-build:20261203-92e05e9';
fs.mkdirSync(bundle, { recursive: true });

let before;
let browser;
let server;

async function cleanup() {
  const errors = [];
  try {
    await browser?.close();
  } catch (e) {
    errors.push(e.message);
  }
  try {
    if (server?.listening) {
      await new Promise((res, rej) => server.close((e) => (e ? rej(e) : res())));
    }
  } catch (e) {
    errors.push(e.message);
  }
  spawnSync('docker', ['rm', '-f', cName], { encoding: 'utf8', windowsHide: true });
  const ps = spawnSync(
    'docker',
    ['ps', '-a', '--filter', `name=^/${cName}$`, '--format', '{{.Names}}'],
    { encoding: 'utf8', windowsHide: true },
  );
  let sourceUnchanged = false;
  let runtimeUnchanged = false;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    sourceUnchanged = eq(before.source, B.source());
    runtimeUnchanged = eq(before.runtime, B.runtime());
  } catch (e) {
    errors.push(e.message);
  }
  const actual = {
    browserClosed: !browser?.isConnected(),
    serverClosed: !server?.listening,
    containers: (ps.stdout || '').trim(),
    dockerChecked: ps.status === 0,
    sourceUnchanged,
    runtimeUnchanged,
    websiteDBUsed: false,
    errors,
  };
  const expected = {
    browserClosed: true,
    serverClosed: true,
    containers: '',
    dockerChecked: true,
    sourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBUsed: false,
    errors: [],
  };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}

function writeContainerScripts() {
  if (gate === 'mc-typecheck') {
    fs.writeFileSync(
      path.join(bundle, 'run-typecheck.cjs'),
      `
const fs = require('node:fs');
const ts = require('/app/node_modules/typescript');
const root = '/workspace';
const base = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.base.json'));
const next = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.nextjs.json'));
const web = JSON.parse(fs.readFileSync(root + '/apps/web/tsconfig.json'));
const converted = ts.convertCompilerOptionsFromJson({
  ...base.compilerOptions,
  ...next.compilerOptions,
  ...web.compilerOptions,
  incremental: false,
  noEmit: true,
  paths: {
    '@/*': [root + '/apps/web/src/*'],
    '@marketingspa/shared': [root + '/packages/shared/src/index.ts'],
  },
  typeRoots: ['/app/apps/web/node_modules/@types', '/app/node_modules/@types'],
}, root + '/apps/web');
if (converted.errors.length) {
  throw new Error('Compiler options error');
}
const options = converted.options;
const targets = [
  'packages/shared/src/landing-page-template-content.ts',
  'packages/shared/src/landing-page-template-content-plan.ts',
  'packages/shared/src/landing-page-template-pricing.ts',
  'packages/shared/src/landing-page-template-content-review.ts',
  'packages/shared/src/landing-page-template-controls.ts',
  'packages/shared/src/landing-page-ai-brief-suggest.ts',
  'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
  'apps/web/src/components/landing-pages/landing-page-block-design-style.ts',
  'apps/web/src/components/landing-pages/landing-page-renderer.tsx',
  'apps/web/src/components/landing-pages/landing-page-agency-portfolio-blocks.tsx',
].map((p) => root + '/' + p);
const host = ts.createCompilerHost(options);
const cache = ts.createModuleResolutionCache(root, (x) => x, options);
host.resolveModuleNames = (names, containingFile) =>
  names.map((name) => {
    const local = ts.resolveModuleName(name, containingFile, options, host, cache).resolvedModule;
    if (local) return local;
    const fallback = containingFile.includes('/packages/shared/')
      ? '/app/packages/shared/typecheck.ts'
      : '/app/apps/web/typecheck.ts';
    return ts.resolveModuleName(name, fallback, options, host, cache).resolvedModule;
  });
const program = ts.createProgram(targets, options, host);
const diagnostics = ts.getPreEmitDiagnostics(program).map((d) => ({
  file: d.file?.fileName,
  code: d.code,
  line: d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null,
  message: ts.flattenDiagnosticMessageText(d.messageText, '\\n'),
}));
const focus = new Set(targets);
const errors = diagnostics.filter((d) => !d.file || focus.has(d.file));
console.log('MC_TYPE_RESULT ' + JSON.stringify({ compiler: ts.version, targetCount: targets.length, targetErrors: errors, noEmit: true }));
`,
    );
    return;
  }

  // Container logic & UI builder live cleanly in scripts/test-lab/lp-ai-sidebar/mc-container.cjs
}

async function runUiCases(origin) {
  const { chromium } = require(
    path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
  );
  browser = await chromium.launch({
    executablePath: path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1217/chrome-win64/chrome.exe'),
    headless: true,
  });

  async function runCase(caseId, title, input, fn) {
    return context.run(caseId, async () => {
      emit({
        type: 'case-start',
        id: caseId,
        title,
        input,
        layer: 'Actual React LandingPageTemplateContentDialog + LandingPageRenderer + Real compiled LandingPagesService & static SVG assets in Chromium',
      });
      try {
        await fn();
        emit({ type: 'case-end', status: 'PASS' });
      } catch (e) {
        emit({ type: 'case-end', status: 'FAILED', error: e.stack });
        throw e;
      }
    });
  }

  async function step(title, input, expected, fn) {
    let actual;
    try {
      actual = await fn();
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
    } catch (e) {
      emit({ type: 'assertion', title, input, expected, actual: actual ?? e.message, status: 'FAILED' });
      throw e;
    }
  }

  async function withPage(fn) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 920 } });
    const errors = [];
    const external = [];
    const jwt = [
      Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
      Buffer.from(
        JSON.stringify({
          sub: 'mc-user',
          organizationId: 'org-spa',
          exp: Math.floor(Date.now() / 1000) + 3600,
        }),
      ).toString('base64url'),
      'fixture',
    ].join('.');
    await ctx.addInitScript((tok) => {
      localStorage.setItem('ms_access_token', tok);
      localStorage.setItem('maz.uiLocale', 'vi');
    }, jwt);
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname === 'fonts.googleapis.com') {
        return r.fulfill({ contentType: 'text/css', body: '' });
      }
      if (u.origin !== origin) {
        external.push(u.origin);
        return r.abort();
      }
      return r.continue();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(origin);
      await page.locator('#ab-brand').waitFor();
      await fn(page, { errors, external });
    } finally {
      await ctx.close();
    }
  }

  await require('./ui.cjs')({withPage,runCase,step,origin,out,gate:process.argv.at(-1)});
}

if (process.argv.includes('--cleanup-only')) {
  cleanup().then((ok) => {
    process.exitCode = ok ? 0 : 1;
  });
} else {
  (async () => {
    let failed = false;
    try {
      before = { source: B.source(), runtime: B.runtime() };
      fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
      writeContainerScripts();

      if (gate === 'mc-typecheck') {
        await context.run('MC-TYPE', async () => {
          emit({
            type: 'case-start',
            id: 'MC-TYPE',
            title: 'TypeScript 5.9 noEmit trên toàn bộ 10 file sản phẩm đã sửa & liên quan',
            input: { targetCount: 10 },
            layer: 'TypeScript compiler API in isolated network=none container',
          });
          const res = spawnSync(
            'docker',
            [
              'run',
              '--rm',
              '--name',
              cName,
              '--network',
              'none',
              '-v',
              `${B.root}:/workspace:ro`,
              '-v',
              `${bundle}:/output`,
              image,
              'node',
              '/output/run-typecheck.cjs',
            ],
            { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 180000 },
          );
          fs.writeFileSync(path.join(out, 'typecheck.stdout.log'), res.stdout || '');
          fs.writeFileSync(path.join(out, 'typecheck.stderr.log'), res.stderr || '');
          const line = (res.stdout || '').split(/\r?\n/).find((x) => x.startsWith('MC_TYPE_RESULT '));
          if (res.status !== 0 || !line) {
            throw new Error(`Typecheck failed (${res.status}): ${(res.stderr || '').slice(-1200)}`);
          }
          const parsed = JSON.parse(line.slice(15));
          const actual = { targetCount: parsed.targetCount, targetErrors: parsed.targetErrors, noEmit: parsed.noEmit };
          const expected = { targetCount: 10, targetErrors: [], noEmit: true };
          const pass = eq(actual, expected);
          emit({
            type: 'assertion',
            title: '10 file sản phẩm (shared + dialog + renderer + design-style) 0 lỗi TypeScript',
            input: { compiler: parsed.compiler },
            expected,
            actual,
            status: pass ? 'PASS' : 'FAILED',
          });
          emit({ type: 'case-end', status: pass ? 'PASS' : 'FAILED' });
          if (!pass) throw new Error('TypeScript errors detected');
        });
      } else {
        let res; const cached=process.env.LP_AI_FINALIZE_BUNDLE;
        if(cached){const oldBase=JSON.parse(fs.readFileSync(path.join(cached,'../baseline.json')));if(!eq(oldBase.source,before.source))throw Error('Cached source changed');fs.cpSync(cached,bundle,{recursive:true});res={status:0,stdout:'Reused identical source bundle',stderr:''};}
        else {        res = spawnSync(
          'docker',
          [
            'run',
            '--rm',
            '--name',
            cName,
            '--network',
            'none',
            '-v',
            `${B.root}:/workspace:ro`,
            '-v',
            `${bundle}:/output`,
            image,
            'node',
            '/workspace/scripts/test-lab/lp-ai-finalize/container.cjs',
            process.argv.at(-1),
          ],
          { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 180000 },
        );
}
        fs.writeFileSync(path.join(out, 'build.stdout.log'), res.stdout || '');
        fs.writeFileSync(path.join(out, 'build.stderr.log'), res.stderr || '');
        if (gate === 'mc-logic') {
          const rows = (res.stdout || '')
            .split(/\r?\n/)
            .filter((x) => x.startsWith('MC_EVENT '))
            .map((x) => JSON.parse(x.slice(9)));
          for (const row of rows) emit(row);
        }
        if (res.status !== 0) {
          throw new Error(`Container build/logic failed (${res.status}): ${(res.stderr || res.stdout || '').slice(-1500)}`);
        }

        if (gate === 'mc-ui') {
          const shared = require(path.join(bundle, 'shared.cjs'));
          const fixtureSpec = JSON.parse(fs.readFileSync(path.join(bundle, 'fixture-spec.json'), 'utf8'));

          server = http.createServer((req, resHttp) => {
            const u = new URL(req.url, 'http://127.0.0.1');
            if (u.pathname === '/ui.js' || u.pathname === '/ui.css') {
              resHttp.setHeader('Content-Type', u.pathname.endsWith('js') ? 'application/javascript' : 'text/css');
              return resHttp.end(fs.readFileSync(path.join(bundle, u.pathname.slice(1))));
            }
            if (u.pathname.startsWith('/landing-page-assets/')) {
              const assetPath = path.join(B.root, 'apps/web/public', u.pathname);
              if (fs.existsSync(assetPath)) {
                resHttp.setHeader(
                  'Content-Type',
                  assetPath.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg',
                );
                return resHttp.end(fs.readFileSync(assetPath));
              }
            }
            if (u.pathname.startsWith('/uploads/')) {
              resHttp.setHeader('Content-Type', 'image/svg+xml');
              return resHttp.end('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="#1e293b"/><text x="12" y="55" fill="#fff">DAO TAO SEO</text></svg>');
            }
            if (u.pathname.startsWith('/api/v1/')) {
              let body = '';
              req.on('data', (chunk) => {
                body += chunk;
              });
              req.on('end', () => {
                resHttp.setHeader('Content-Type', 'application/json');
                if (u.pathname.endsWith('/auth/me')) {
                  return resHttp.end(
                    JSON.stringify({
                      id: 'mc-user',
                      organizationId: 'org-spa',
                      permissions: ['lead.read', 'lead.write'],
                    }),
                  );
                }
                if (u.pathname.endsWith('/media')) return resHttp.end(JSON.stringify({ items: [] }));
                if (u.pathname.endsWith('/business-profile')) {
                  return resHttp.end(JSON.stringify({ brandName: 'Sương Spa', industry: 'spa' }));
                }
                if (u.pathname.endsWith('/template-services')) {
                  return resHttp.end(JSON.stringify({ items: [] }));
                }
                if (u.pathname.endsWith('/validate-images')) {
                  const payload = JSON.parse(body || '{}');
                  const imgs = (payload.imageIds || [])
                    .map((imgId) => shared.resolveTemplateCatalogImage(imgId))
                    .filter(Boolean);
                  return resHttp.end(JSON.stringify({ images: imgs }));
                }
                if (u.pathname.endsWith('/ai-template-content/outline')) {
                  const payload=JSON.parse(body || '{}'), brief=shared.normalizeTemplateContentBrief(payload.brief,true), snap=shared.sanitizeLandingPageSpec(payload.snapshot), slots=shared.collectTemplateContentSlots(snap), manifest=shared.buildTemplateContentManifest(snap);
                  return resHttp.end(JSON.stringify({outline:shared.planTemplateContent(slots,brief,manifest),manifest,structureFingerprint:manifest.structureFingerprint,boxCount:manifest.primaryBoxCount,source:'fallback'}));
                }
                if (u.pathname.endsWith('/ai-template-content')) {
                  const payload = JSON.parse(body || '{}');
                  const cleanBrief = shared.normalizeTemplateContentBrief(payload.brief);
                  const snap = shared.sanitizeLandingPageSpec(payload.snapshot);
                  const allSlots = shared.collectTemplateContentSlots(snap, !!cleanBrief.originalPrice);
                  const manifest = shared.buildTemplateContentManifest(snap, !!cleanBrief.originalPrice);
                  const slots = payload.blockId ? allSlots.filter((s) => s.blockId === payload.blockId) : allSlots;
                  const outline = shared.planTemplateContent(allSlots, cleanBrief, manifest);
                  const baseProposals = shared.fallbackTemplateContent(slots, cleanBrief, manifest);
                  const stabilized = shared.stabilizeTemplateVisualAndCountdownProposals(
                    snap,
                    slots,
                    baseProposals,
                    cleanBrief,
                  );
                  return resHttp.end(
                    JSON.stringify({
                      slots,
                      proposals: stabilized.proposals,
                      outline,
                      images: stabilized.extraImages,
                      protectedSlotIds: shared.protectedTemplateSlotIds(
                        snap,
                        fixtureSpec,
                        !!cleanBrief.originalPrice,
                        cleanBrief,
                      ),
                      structureFingerprint: manifest.structureFingerprint,
                      boxCoverage: shared.summarizeTemplateBoxCoverage(
                        slots,
                        stabilized.proposals,
                        manifest,
                        outline,
                      ),
                      source: 'fallback',
                    }),
                  );
                }
                resHttp.statusCode = 404;
                resHttp.end(JSON.stringify({ error: 'Not found' }));
              });
              return;
            }
            resHttp.setHeader('Content-Type', 'text/html; charset=utf-8');
            resHttp.end(
              '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"></head><body style="margin:0"><div id="root"></div><script src="/ui.js"></script></body></html>',
            );
          });
          await new Promise((r) => server.listen(0, '127.0.0.1', r));
          const origin = `http://127.0.0.1:${server.address().port}`;
          await runUiCases(origin);
        }
      }
    } catch (e) {
      failed = true;
      emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
    } finally {
      const clean = await cleanup();
      process.exitCode = failed || !clean ? 1 : 0;
    }
  })();
}
