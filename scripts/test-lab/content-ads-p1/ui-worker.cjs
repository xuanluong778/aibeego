const fs = require('fs'),
  path = require('path'),
  http = require('http'),
  assert = require('assert/strict'),
  { spawnSync } = require('child_process'),
  { isDeepStrictEqual: eq } = require('util');
const { context, emit } = require('../events.cjs'),
  B = require('../spa-review-g0/baseline.cjs');
require('../studio/load-source.cjs');
const {
    normalizeStudioInput: normal,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts'),
  {
    aggregateStudioCheck: aggregate,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.results.ts'),
  {
    scanStudioText: scan,
  } = require('../../../apps/api/src/content-marketing/content-ads-studio/studio.text.ts');
const id = process.argv[2],
  mode = process.argv[3],
  production = ['local', 'candidate'].includes(mode),
  out = path.join(B.root, 'tmp/test-lab', id),
  build = path.join(out, 'ui'),
  name = 'ads-p1-ui-' + id;
fs.mkdirSync(build, { recursive: true });
let baseline,
  browser,
  server,
  ctx,
  origin,
  failed = false;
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
async function test(cid, title, fn) {
  await context.run(cid, async () => {
    emit({
      type: 'case-start',
      id: cid,
      title,
      input: { mode, auth: 'fixture', provider: 'fixture' },
      layer:
        mode === 'local'
          ? 'Next production8080, isolated browser/API fixtures'
          : 'Actual source UI, isolated browser/API fixtures',
    });
    let err;
    try {
      await fn();
    } catch (e) {
      err = e;
      failed = true;
      await ctx
        ?.pages()[0]
        ?.screenshot({ path: path.join(out, cid + '-failed.png'), fullPage: true })
        .catch(() => {});
    } finally {
      await ctx?.close();
      ctx = null;
    }
    emit({ type: 'case-end', status: err ? 'FAILED' : 'PASS', error: err?.stack });
  });
}
let forceIncomplete = false, failCheck = false,
  slowCheck = false,
  requests = [],
  pageErrors = [];
async function open() {
  forceIncomplete = false;
  failCheck = false;
  slowCheck = false;
  requests = [];
  pageErrors = [];
  ctx = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    serviceWorkers: 'block',
    locale: 'vi-VN',
  });
  await ctx.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('maz.uiLocale', 'vi');
  });
  process.env.BG_PLAYWRIGHT_MODULE = path.join(
    B.root,
    'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core',
  );
  const legacy = require('../../audit-dark-theme-ui.cjs');
  await ctx.route('**/*', async (route) => {
    const req = route.request(),
      u = new URL(req.url()),
      p = u.pathname.replace(/^\/api\/v1/, '');
    if (u.pathname.startsWith('/api/v1/')) {
      let body = {};
      try {
        body = req.postDataJSON() || {};
      } catch {}
      requests.push({ method: req.method(), path: p, body });
      if (p === '/auth/me' || p === '/auth/locale')
        return route.fulfill({ json: { ...legacy.user, id: 'qa' } });
      if (p === '/content-marketing/facebook-policy/import-url')
        return route.fulfill({
          json: {
            url: body.url,
            finalUrl: body.url,
            sourceType: 'facebook_post',
            primaryText: 'Máy lọc không khí khử mùi thuốc lá.',
            warnings: [],
            insufficientData: false,
          },
        });
      if (p.endsWith('/content-ads-studio/capabilities'))
        return route.fulfill({
          json: {
            aiConfigured: true,
            mediaReady: true,
            audioCreditPerMinute: 50,
            retentionHours: 24,
          },
        });
      if (p.endsWith('/content-ads-studio/check')) {
        if (slowCheck) await new Promise((r) => setTimeout(r, 900));
        if (failCheck)
          return route.fulfill({
            status: 503,
            json: { message: 'Fixture kiểm tra lại tạm thời lỗi' },
          });
        const input = normal(body.input);
        return route.fulfill({
          json: aggregate({
            input,
            assets: [],
            findings: scan(input),
            aiState: mode === 'ai' || forceIncomplete ? 'unavailable' : 'complete',
              ...(mode === 'ai' || forceIncomplete ? { aiDiagnostic: { code: 'invalid_evidence', message: 'Một số nhận định AI chưa khớp đúng đoạn hoặc tệp gốc.', retryable: true, attempts: 2, invalidFindings: 1 } } : {}),
            organizationId: 'qa',
            userId: 'qa',
          }),
        });
      }
      if (p.endsWith('/content-ads-studio/assets') && req.method() === 'POST') {
        requests.at(-1).upload = req.postDataBuffer().toString();
        return route.fulfill({json:{id:'qa-video',kind:'video',filename:'demo.mp4',state:'complete',progress:100,warnings:[],durationSec:10,hasAudio:true}});
      }
      if(p.endsWith('/content-ads-studio/creative')) return route.fulfill({json:{hooks:['Câu mở đầu minh họa'],ctas:['Xem thông tin'],source:'ai',warnings:[]}});
      if(p.endsWith('/content-ads-studio/versions') && req.method()==='POST') return route.fulfill({json:{id:'qa-version'}});
      if (p.endsWith('/content-ads-studio/optimize')) {
        const v = body.input;
        return route.fulfill({
          json: {
            source: 'ai',
            variants: Array.from({length:body.options.action==='optimize'?3:1},(_,i)=>(
              {
                id: 'v'+i,
                label: ['Bản chỉnh sửa','Kể chuyện','Nhấn lợi ích'][i],
                headline: v.headline,
                primaryText: 'Máy lọc không khí. Xem thông số sản phẩm.',
                cta: v.cta,
              })),
            warnings: [],
            changes: [],
            hooks: [],
            ctas: [],
            needsRecheck: true,
          },
        });
      }
      if (req.method() !== 'GET')
        return route.fulfill({
          status: 500,
          json: { message: 'Unexpected write blocked by fixture' },
        });
      return legacy.fixture(route);
    }
    if (u.origin !== origin || u.pathname.startsWith('/socket.io/'))
      return route.fulfill({ body: '' });
    return route.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(origin + (production ? '/content?tab=create&section=facebook-check' : '/'));
  await page.locator('[data-content-ads-studio]').waitFor();
  return page;
}
async function scopeTest() {
  const page = await open();
  await page.getByRole('button', { name: 'Lấy từ URL', exact: true }).click();
  await page
    .getByLabel('Liên kết bài viết hoặc trang đích', { exact: true })
    .fill('https://www.facebook.com/share/v/demo/');
  await page.getByRole('button', { name: 'Lấy nội dung', exact: true }).click();
  await page.locator('[data-studio-source]').waitFor();
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page.locator('[data-studio-result-scope]').waitFor();
  await step(
    'Nguồn video chưa bị coi đã quét',
    {},
    { missing: true, sourceKept: true },
    async () => ({
      missing: (await page.locator('[data-studio-result-scope]').innerText()).includes(
        'chưa kiểm tra đủ',
      ),
      sourceKept: requests
        .filter((x) => x.path.endsWith('/check'))
        .at(-1)
        .body.input.source.url.includes('/share/v/'),
    }),
  );
  await page.getByRole('button',{name:'Bước 1: Nhập nội dung',exact:true}).click();
  await page.getByLabel('Phạm vi kiểm tra bài gốc', { exact: true }).selectOption('text_only');
  await step('Đổi phạm vi làm kết quả cũ stale', {}, true, () =>
    page.getByText('Đã đổi · Cần kiểm tra lại', { exact: true }).filter({visible:true}).isVisible(),
  );
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-studio-result-scope]')?.textContent === 'Chỉ kiểm tra phần chữ',
  );
  await step(
    'Text-only hiển thị rõ trên kết quả',
    {},
    { scope: 'Chỉ kiểm tra phần chữ', errors: [] },
    async () => ({
      scope: await page.locator('[data-studio-result-scope]').innerText(),
      errors: pageErrors,
    }),
  );
  await page.screenshot({ path: path.join(out, 'scope.png'), fullPage: true });
}
async function manualTest() {
  const page = await open();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).fill('Bình giữ nhiệt 500 ml.');
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page
    .getByText('Đã kiểm tra trong phạm vi được hiển thị bên dưới.', { exact: true })
    .waitFor();
  await step(
    'Manual text không nhận warning nguồn Facebook và không tràn',
    {},
    { source: 0, overflow: false, errors: [] },
    async () => ({
      source: await page.locator('[data-studio-source]').count(),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
      errors: pageErrors,
    }),
  );
}
async function rewriteFail() {
  const page = await open();
  const original = 'Máy lọc không khí chữa khỏi 100% bệnh.';
  await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).fill(original);
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page.locator('[data-studio-tools] > summary').click();
  await page.getByRole('button', { name: 'Sửa bài bằng AI', exact: true }).click();
  await page.locator('[data-studio-compare]').waitFor();
  failCheck = true;
  await page.getByRole('button', { name: 'Áp dụng & kiểm tra lại', exact: true }).click();
  await page.getByRole('button', { name: 'Quay về bản trước khi áp dụng', exact: true }).waitFor();
  await step(
    'Recheck lỗi không giữ trạng thái đã đạt',
    {},
    { failure: true, text: 'Máy lọc không khí. Xem thông số sản phẩm.' },
    async () => ({
      failure: (await page.locator('[data-studio-recheck-failed]').innerText()).includes(
        'chưa kiểm tra lại thành công',
      ),
      text: await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
    }),
  );
  await page.getByRole('button', { name: 'Quay về bản trước khi áp dụng', exact: true }).click();
  await step('Hoàn tác khôi phục đúng bản gốc', {}, original, () =>
    page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
  );
}
async function rewriteSuccess() {
  const page = await open();
  await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).fill('Máy lọc không khí.');
  await page.getByRole('button',{name:'Kiểm tra nội dung',exact:true}).click();
  await page.locator('[data-stage=issues]').waitFor();
  await page.locator('[data-studio-tools] > summary').click();
  await page.getByRole('button', { name: 'Sửa bài bằng AI', exact: true }).click();
  await page.locator('[data-studio-compare]').waitFor();
  await page.getByRole('button', { name: 'Áp dụng & kiểm tra lại', exact: true }).click();
  await page
    .getByText('Đã kiểm tra trong phạm vi được hiển thị bên dưới.', { exact: true })
    .waitFor();
  await step('Apply thành công vẫn gọi check mới', {}, { checks: 2, errors: [] }, () => ({
    checks: requests.filter((x) => x.path.endsWith('/check')).length,
    errors: pageErrors,
  }));
  await page.getByRole('button',{name:'Bước 1: Nhập nội dung',exact:true}).click();
  slowCheck = true;
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page
    .getByLabel('Nội dung cần kiểm tra', { exact: true })
    .fill('Nội dung mới khi đang kiểm tra.');
  await page.getByRole('button',{name:'Bước 2: Xem vấn đề',exact:true}).click();
  await page.getByText('Đã đổi · Cần kiểm tra lại', { exact: true }).waitFor();
  await step(
    'Không ghi đè nội dung chỉnh trong lúc chờ',
    {},
    'Nội dung mới khi đang kiểm tra.',
    () => page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
  );
}
async function coreUiTests() {
 const stepButton=(p,n)=>p.getByRole('button',{name:['Bước 1: Nhập nội dung','Bước 2: Xem vấn đề','Bước 3: Duyệt bản sửa'][n-1],exact:true});
 await test('UI-01','Bước ban đầu, responsive và bàn phím',async()=>{
  const p=await open();
  await step('Chỉ nhập nội dung, nâng cao đóng, bước sau khóa',{}, {stage:'input',advanced:false,issues:true,review:true},async()=>({stage:await p.locator('[data-content-ads-studio]').getAttribute('data-stage'),advanced:await p.getByText('Thông tin bổ sung',{exact:false}).first().evaluate(e=>e.closest('details').open),issues:await stepButton(p,2).isDisabled(),review:await stepButton(p,3).isDisabled()}));
  for(const width of [360,390,768,1366,1920]){await p.setViewportSize({width,height:900});await step('Viewport '+width,{},false,()=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1));}
  await p.getByLabel('Nội dung cần kiểm tra',{exact:true}).fill('Bình giữ nhiệt.');await p.getByRole('button',{name:'Kiểm tra nội dung',exact:true}).click();await p.locator('[data-stage=issues]').waitFor();
  await p.screenshot({path:path.join(out,'input-desktop.png'),fullPage:true});
  const calls=requests.length;await stepButton(p,1).focus();await p.keyboard.press('Enter');await step('Enter đổi bước, không gọi AI',{}, {stage:'input',calls},async()=>({stage:await p.locator('[data-content-ads-studio]').getAttribute('data-stage'),calls:requests.length}));
 });
 await test('UI-02','Cảnh báo đủ vị trí, mở rộng và chọn đúng câu',async()=>{
  const p=await open(),text='✨ địt. Địt. Đéo. Lồn. Chữa khỏi 100% bệnh.';
  await p.getByLabel('Nội dung cần kiểm tra',{exact:true}).fill(text);await p.getByRole('button',{name:'Kiểm tra nội dung',exact:true}).click();await p.locator('[data-stage=issues]').waitFor();
  await step('Mặc định3card không scroll lồng',{}, {count:3,scroll:false},async()=>({count:await p.locator('article').count(),scroll:await p.locator('article').first().evaluate(e=>['auto','scroll'].includes(getComputedStyle(e.parentElement).overflowY))}));
  await p.getByRole('button',{name:/Xem tất cả/}).click();await step('Mở đủ5vấn đề',{},5,()=>p.locator('article').count());
  await p.screenshot({path:path.join(out,'issues-desktop.png'),fullPage:true});
  const quote=await p.locator('article blockquote').first().innerText();await p.getByRole('button',{name:'Xem đúng câu',exact:true}).first().click();await p.waitForFunction(()=>document.activeElement?.matches('[data-studio-field=primaryText]')&&document.activeElement.selectionEnd>document.activeElement.selectionStart);
  await step('Focus và selection đúng raw UTF16',{}, {quote,unchanged:text},()=>p.getByLabel('Nội dung cần kiểm tra',{exact:true}).evaluate(e=>({quote:e.value.slice(e.selectionStart,e.selectionEnd),unchanged:e.value})));
  await stepButton(p,2).click();await p.getByRole('checkbox',{name:/Chọn lỗi/}).first().check();await p.getByRole('button',{name:/Sửa lỗi văn bản đã chọn/}).click();await p.locator('[data-stage=review]').waitFor();
  await p.screenshot({path:path.join(out,'review-desktop.png'),fullPage:true});
  await step('Sửa đúng selected findingIds',{},1,()=>requests.filter(x=>x.path.endsWith('/optimize')).at(-1).body.options.findingIds.length);
 });
 await test('UI-03','Áp dụng, recheck lỗi và hoàn tác',rewriteFail);
 await test('UI-04','Nguồn Facebook và phạm vi không bị đánh đồng',scopeTest);
 await test('UI-05','Đồng ý và chi phí hiện trước tải video',async()=>{
  const p=await open(),consent=p.getByRole('checkbox',{name:/Phiên âm âm thanh/});await step('Consent mặc địnhtắt, chi phí hiện rõ',{}, {checked:false,cost:true,above:true},async()=>({checked:await consent.isChecked(),cost:await p.getByText(/50 AI Credit\/phút/).isVisible(),above:await consent.evaluate(e=>e.getBoundingClientRect().top<document.querySelector('input[type=file]').getBoundingClientRect().top)}));
  await consent.check();await p.getByLabel('Chọn ảnh hoặc video',{exact:true}).setInputFiles({name:'demo.mp4',mimeType:'video/mp4',buffer:Buffer.from('fixture video, no processing')});await p.getByText('demo.mp4',{exact:true}).waitFor();
  const upload=requests.find(x=>x.path.endsWith('/assets'));await step('Upload mang consent true',{},true,()=>/name="audioConsent"\r?\n\r?\ntrue/.test(upload.upload));
  await consent.uncheck();await step('Đổi consent không upload lại',{},1,()=>requests.filter(x=>x.path.endsWith('/assets')).length);
  await p.getByRole('button',{name:'Bỏ tệp demo.mp4',exact:true}).click();await step('Gỡ tệp giữ trạng thái nhập',{},0,()=>p.getByText('demo.mp4',{exact:true}).count());
 });
 await test('UI-06','Công cụ nâng cao, ba bản, hủy và chặn đề xuất cũ',async()=>{
  const p=await open(),text='Máy lọc không khí.';await p.getByLabel('Nội dung cần kiểm tra',{exact:true}).fill(text);await p.getByRole('button',{name:'Kiểm tra nội dung',exact:true}).click();await p.locator('[data-stage=issues]').waitFor();
  await step('Tối ưu thu gọn',{},false,()=>p.locator('[data-studio-tools]').evaluate(e=>e.open));await p.locator('[data-studio-tools] > summary').click();
  await p.getByText('Câu mở đầu & kêu gọi hành động',{exact:true}).click();await p.getByRole('button',{name:'Tạo 5 mở đầu & 3 CTA',exact:true}).click();await p.getByRole('button',{name:/Câu mở đầu minh họa/}).waitFor();
  await p.getByText('Quà tặng & khuyến mãi',{exact:false}).first().click();await step('Offer dùng ngày đúng loại',{},0,()=>p.getByLabel('Ngày kết thúc (nếu có)',{exact:true}).count());
  await p.getByLabel('Loại ưu đãi',{exact:true}).selectOption('discount');await step('Hiện calendar khi có ưu đãi',{},'date',()=>p.getByLabel('Ngày kết thúc (nếu có)',{exact:true}).getAttribute('type'));await p.getByLabel('Loại ưu đãi',{exact:true}).selectOption('none');
  await p.getByText('Lưu, copy & chuyển bản nháp',{exact:true}).click();await p.getByRole('button',{name:'Lưu bản',exact:true}).click();await p.getByRole('button',{name:'Bản 1',exact:true}).waitFor();
  await p.getByRole('button',{name:'Tạo 3 phiên bản',exact:true}).click();await p.locator('[data-studio-compare]').waitFor();await step('Ba phiên bản và diff hiện rõ',{}, {count:3,changes:true},async()=>({count:await p.locator('[data-studio-compare] [aria-label="Phiên bản đề xuất"] button').count(),changes:await p.locator('[data-studio-compare] ins').isVisible()}));
  await p.getByRole('button',{name:'Hủy đề xuất',exact:true}).click();await stepButton(p,1).click();await step('Hủy giữ nguyên bài',{},text,()=>p.getByLabel('Nội dung cần kiểm tra',{exact:true}).inputValue());
  await stepButton(p,2).click();await p.getByRole('button',{name:'Sửa bài bằng AI',exact:true}).click();await p.locator('[data-stage=review]').waitFor();await stepButton(p,1).click();await p.getByLabel('Nội dung cần kiểm tra',{exact:true}).fill('Bài đã chỉnh sau đề xuất.');await stepButton(p,3).click();
  await step('Đề xuất stale bị khóa áp dụng',{},true,()=>p.getByRole('button',{name:'Áp dụng & kiểm tra lại',exact:true}).isDisabled());
 });
 await test('UI-07','AI incomplete và apply thành công/concurrency',async()=>{
  const p=await open();forceIncomplete=true;await p.getByLabel('Nội dung cần kiểm tra',{exact:true}).fill('Bình giữ nhiệt.');await p.getByRole('button',{name:'Kiểm tra nội dung',exact:true}).click();await p.locator('[data-studio-ai-diagnostic]').waitFor();await step('Giữ nguyên nhân AI và mã hỗ trợ',{},true,async()=>(await p.locator('[data-studio-ai-diagnostic]').innerText()).includes('invalid_evidence'));await ctx.close();ctx=null;await rewriteSuccess();
 });
}
(async () => {
  try {
    baseline = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(baseline));
    emit({ type: 'setup', status: 'PASS', actual: { mode, websiteDBUsed: false } });
    if (!production) {
      const r = spawnSync(
        'docker',
        [
          'run',
          '--rm',
          '--network',
          'none',
          '--name',
          name,
          '-v',
          B.root + ':/workspace:ro',
          '-v',
          build + ':/output',
          'aibeego9999-build:20261203-92e05e9',
          'node',
          '/workspace/scripts/test-lab/content-ads-p0/build-ui.cjs',
        ],
        { encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 4e6 },
      );
      fs.writeFileSync(path.join(out, 'build.log'), (r.stdout || '') + (r.stderr || ''));
      if (r.status !== 0) throw Error('UI build failed: ' + r.stderr);
      server = http.createServer((req, res) => {
        const f = req.url.split('?')[0];
        if (['/ui.js', '/ui.css'].includes(f)) {
          res.setHeader('Content-Type', f.endsWith('.css') ? 'text/css' : 'application/javascript');
          return res.end(fs.readFileSync(path.join(build, f.slice(1))));
        }
        res.setHeader('Content-Type', 'text/html');
        res.end(
          '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><style>body{margin:0;background:#0a3d30;font-family:Arial}*{box-sizing:border-box}</style><div id="root"></div><script src="/ui.js"></script></html>',
        );
      });
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
      origin = 'http://127.0.0.1:' + server.address().port;
    } else if (mode === 'candidate') {
      const meta = JSON.parse(
        fs.readFileSync(path.join(B.root, 'tmp/content-ads-p1-20261228/web-candidate.json')),
      );
      const r = spawnSync(
        'docker',
        ['run', '-d', '--name', name, '--network', Object.keys(JSON.parse(B.docker(['inspect','marketingspa-web']))[0].NetworkSettings.Networks)[0], '-p', '127.0.0.1:4329:3000', meta.id],
        { windowsHide: true, encoding: 'utf8' },
      );
      if (r.status !== 0) throw Error(r.stderr);
      origin = 'http://127.0.0.1:4329';
      let ready = false;
      for (let i = 0; i < 40; i++) {
        try {
          if (
            (await fetch(origin + '/login', { signal: AbortSignal.timeout(2000) })).status === 200
          ) {
            ready = true;
            break;
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 500));
      }
      if (!ready) throw Error('Candidate web not ready');
    } else {
      origin = 'http://127.0.0.1:8080';
      const meta = JSON.parse(
        fs.readFileSync(path.join(B.root, 'tmp/content-ads-p1-20261228/web-candidate.json')),
      );
      if (JSON.parse(B.docker(['inspect', 'marketingspa-web']))[0].Image !== meta.id)
        throw Error('Local web differs from accepted candidate');
    }
    browser = await require(
      path.join(B.root, 'node_modules/.pnpm/playwright-core@1.63.0/node_modules/playwright-core'),
    ).chromium.launch({ headless: true });
    if (mode === 'ai') {
      await test('AI-UI01', 'Hiển thị nguyên nhân AI chưa đủ bằng thông báo dễ hiểu', async () => {
        const page = await open();
        await page.getByLabel('Nội dung cần kiểm tra', {exact:true}).fill('Bình giữ nhiệt 500 ml.');
        await page.getByRole('button', {name:'Kiểm tra nội dung',exact:true}).click();
        await page.locator('[data-studio-ai-diagnostic]').waitFor();
        await step('Có thông báo an toàn và mã hỗ trợ', {}, {message:true, code:true, errors:[]}, async () => ({message:(await page.locator('[data-studio-ai-diagnostic]').innerText()).includes('chưa khớp đúng đoạn'),code:(await page.locator('[data-studio-ai-diagnostic]').innerText()).includes('invalid_evidence'),errors:pageErrors}));
      });
    } else if (mode === 'scope') {
      await test('SCOPE-UI01', 'Import/link/scope', scopeTest);
      await test('SCOPE-UI02', 'Manual/mobile', manualTest);
    } else if (mode === 'rewrite') {
      await test('RW-UI01', 'Recheck lỗi/hoàn tác', rewriteFail);
      await test('RW-UI02', 'Apply thành công/concurrency', rewriteSuccess);
    } else if (mode === 'candidate-old') {
      await test('CANDIDATE-01', 'Next production import/phạm vi', scopeTest);
      await test('CANDIDATE-02', 'Next production apply/recheck/hoàn tác', rewriteFail);
      await test('CANDIDATE-03', 'Next production manual/mobile', manualTest);
    } else {
      await coreUiTests();
      if (production) {
      await test('LOCAL-03', 'Tab đối chứng/HTTP health', async () => {
        const page = await open();
        await page.goto(origin + '/content?tab=create&section=personal');
        await page.getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true }).waitFor();
        await step(
          'Content tab cũ hiển thị đúng, không bị thay bằng Studio',
          {},
          { studio: 0, brand: true, opinion: true },
          async () => ({
            studio: await page.locator('[data-content-ads-studio]').count(),
            brand: await page
              .getByRole('tab', { name: 'Xây dựng thương hiệu', exact: true })
              .isVisible(),
            opinion: await page
              .getByRole('tab', { name: 'Góc nhìn & Chính kiến', exact: true })
              .isVisible(),
          }),
        );
        await page.goto(origin + '/crm');
        await page.getByRole('heading', { name: 'CRM & Khách hàng', exact: true }).waitFor();
        await step(
          'CRM hiển thị đúng và không render Studio',
          {},
          { studio: 0, heading: true, errors: [] },
          async () => ({
            studio: await page.locator('[data-content-ads-studio]').count(),
            heading: await page
              .getByRole('heading', { name: 'CRM & Khách hàng', exact: true })
              .isVisible(),
            errors: pageErrors,
          }),
        );
        const health = await Promise.all(
          ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
            fetch((mode === 'candidate' && p.startsWith('/api/') ? 'http://127.0.0.1:8080' : origin) + p).then((r) => r.status),
          ),
        );
        await step('HTTP local khỏe', {}, [200, 200, 200], () => health);
        const publicPages = await Promise.all(['/facebook-integration','/privacy','/terms','/facebook/data-deletion'].map(p=>fetch(origin+p).then(r=>r.status)));
        await step('Trang công khai App Review vẫn truy cập được',{},[200,200,200,200],()=>publicPages);
        const candidate = JSON.parse(
          fs.readFileSync(path.join(B.root, 'tmp/content-ads-p1-20261228/web-candidate.json')),
        );
        await step(
          'Public version khớp đúng build production',
          {},
          candidate.buildId,
          async () =>
            (await fetch(origin + '/landing-page-builder-version.json').then((r) => r.json()))
              .buildId,
        );
        const guards = await Promise.all(
          ['/check', '/optimize', '/handoff'].map((p) =>
            fetch((mode === 'candidate' ? 'http://127.0.0.1:8080' : origin) + '/api/v1/content-marketing/content-ads-studio' + p, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: '{}',
            }).then((r) => r.status),
          ),
        );
        await step('Route Studio vẫn bắt buộc đăng nhập', {}, [401, 401, 401], () => guards);
      });
      }
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  } finally {
    const errors = [];
    for (const fn of [
      () => ctx?.close(),
      () => browser?.close(),
      () => server && new Promise((r) => server.close(r)),
    ])
      try {
        await fn();
      } catch (e) {
        errors.push(e.message);
      }
    spawnSync('docker', ['rm', '-f', name], { windowsHide: true, stdio: 'ignore' });
    const missing = !B.docker([
      'ps',
      '-a',
      '--filter',
      'name=^/' + name + '$',
      '--format',
      '{{.Names}}',
    ]);
    const actual = {
        browserClosed: !browser?.isConnected(),
        serverClosed: !server?.listening,
        containerRemoved: missing,
        sourceUnchanged: !!baseline && eq(baseline.source, B.source()),
        runtimeUnchanged: !!baseline && eq(baseline.runtime, B.runtime()),
        websiteDBUsed: false,
        errors,
      },
      expected = {
        browserClosed: true,
        serverClosed: true,
        containerRemoved: true,
        sourceUnchanged: true,
        runtimeUnchanged: true,
        websiteDBUsed: false,
        errors: [],
      },
      status = eq(actual, expected) ? 'PASS' : 'FAILED';
    fs.writeFileSync(
      path.join(out, 'cleanup.json'),
      JSON.stringify({ status, expected, actual }, null, 2),
    );
    emit({ type: 'cleanup', status, expected, actual });
    process.exitCode = failed || status !== 'PASS' ? 1 : 0;
  }
})();
