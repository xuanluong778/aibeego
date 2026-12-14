const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { spawnSync } = require('node:child_process');
const { context, emit } = require('./events.cjs');
require('./studio/load-source.cjs');
const {
  normalizeStudioInput,
} = require('../../apps/api/src/content-marketing/content-ads-studio/studio.contract.ts');
const {
  scanStudioText,
} = require('../../apps/api/src/content-marketing/content-ads-studio/studio.text.ts');
const {
  aggregateStudioCheck,
} = require('../../apps/api/src/content-marketing/content-ads-studio/studio.results.ts');
const {
  studioOfferFindings,
} = require('../../apps/api/src/content-marketing/content-ads-studio/studio.offer.ts');
const {
  optimizeStudioContent,
} = require('../../apps/api/src/content-marketing/content-ads-studio/studio.optimize.ts');
const { asset } = require('./studio/fixtures.cjs');
const root = path.resolve(__dirname, '../..'),
  runId = process.argv[2];
if (!/^[a-f0-9]{12}$/.test(runId || '')) throw new Error('Invalid run');
const candidate = process.argv.includes('--candidate'), deployed = process.argv.includes('--deployed'), artifact = candidate || deployed;
const releaseImage = 'aibeego-web:local-content-ads-studio-20261212';
const out = path.join(root, 'tmp/test-lab', runId),
  origin = deployed ? 'http://127.0.0.1:8080' : 'http://127.0.0.1:4322',
  name = 'content-ads-ui-' + runId,
  label = 'aibeego.content-ads-ui=' + runId;
const pw = require(path.join(root, 'tmp/overview-qa-tools/node_modules/playwright'));
process.env.BG_PLAYWRIGHT_MODULE = path.join(root, 'tmp/overview-qa-tools/node_modules/playwright');
const legacy = require('../audit-dark-theme-ui.cjs');
let browser,
  failed = false,
  baselinePort = false;
const contexts = new Set();
function docker(args, allow = false) {
  const r = spawnSync('docker', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 120000,
    maxBuffer: 1024 * 1024 * 3,
  });
  if (!allow && (r.error || r.status !== 0)) throw new Error(r.error?.message || r.stderr);
  return { status: r.status, stdout: r.stdout?.trim() || '' };
}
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
      actual: actual === undefined ? e.message : actual,
      status: 'FAILED',
    });
    throw e;
  }
}
async function test(n, title, input, fn) {
  await context.run('CAS09-' + String(n).padStart(2, '0'), async () => {
    emit({
      type: 'case-start',
      id: context.getStore(),
      title,
      layer: artifact ? 'Chromium + production artifact; API/provider fixture, không DB website' : 'Chromium + Next source thật; API/provider fixture, không DB website',
      input,
    });
    let error;
    try {
      assert.equal(browser.contexts().length, 0);
      await fn();
    } catch (e) {
      error = e;
      failed = true;
      for (const c of contexts)
        for (const page of c.pages())
          await page
            .screenshot({ path: path.join(out, 'case-' + n + '-failure.png'), fullPage: true })
            .catch(() => {});
    } finally {
      try {
        for (const c of contexts) await c.close();
        contexts.clear();
        assert.equal(browser.contexts().length, 0);
        emit({
          type: 'teardown-case',
          status: 'PASS',
          expected: { browserContexts: 0 },
          actual: { browserContexts: browser.contexts().length },
        });
      } catch (e) {
        failed = true;
        error ||= e;
        emit({ type: 'teardown-case', status: 'FAILED', actual: e.message });
      }
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
async function open(route = '/content?tab=create&section=facebook-check') {
  const c = await browser.newContext({
    viewport: { width: 1600, height: 1100 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    serviceWorkers: 'block',
  });
  contexts.add(c);
  await c.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
    localStorage.setItem('maz.uiLocale', 'vi');
    localStorage.setItem('ms_auth_session_epoch', '0');
    localStorage.setItem('ms_auth_token_epoch', '0');
  });
  const requests = [],
    assets = [];
  await c.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.pathname.startsWith('/api/v1/')) {
      const endpoint = url.pathname.slice(7);
      requests.push({
        path: endpoint,
        method: req.method(),
        body:
          req.method() === 'POST' && !req.headers()['content-type']?.includes('multipart')
            ? req.postDataJSON()
            : null,
      });
      let data;
      const body = requests.at(-1).body;
      if (endpoint === '/auth/me' || endpoint === '/auth/locale')
        data = { ...legacy.user, uiLocale: 'vi' };
      else if (endpoint.startsWith('/content-marketing/content-ads-studio/')) {
        const p = body?.input ? normalizeStudioInput(body.input) : null;
        if (endpoint.endsWith('/capabilities'))
          data = { aiConfigured: true, audioCreditPerMinute: 100, retentionHours: 24 };
        else if (endpoint.endsWith('/assets')) {
          const a = asset('video');
          a.state = 'partial';
          a.progress = 100;
          a.filename = 'fixture.mp4';
          a.visualCoverage = 'complete';
          a.audioCoverage = 'unavailable';
          a.warnings = ['Âm thanh chưa được phiên âm.'];
          assets.push(a);
          data = a;
        } else if (endpoint.includes('/assets/'))
          data = assets.find((a) => a.id === endpoint.split('/').at(-1));
        else if (endpoint.endsWith('/check'))
          data = aggregateStudioCheck({
            input: p,
            assets: assets.filter((a) => p.assetIds.includes(a.id)),
            findings: [...scanStudioText(p), ...studioOfferFindings(p)],
            aiState: 'complete',
            organizationId: 'qa-org',
            userId: 'qa-user',
          });
        else if (endpoint.endsWith('/optimize')) {
          const fixture = {
            isConfigured: () => true,
            chatCompletion: async () =>
              JSON.stringify({
                variants: Array.from(
                  { length: body.options.action === 'optimize' ? 3 : 1 },
                  (_, i) => ({
                    id: 'v' + i,
                    label: 'fixture',
                    headline: p.headline,
                    primaryText:
                      p.primaryText +
                      [
                        ' Xem thông tin sản phẩm.',
                        ' Chọn theo nhu cầu của bạn.',
                        ' Tìm hiểu trước khi chọn.',
                      ][i],
                    cta: p.cta,
                  }),
                ),
              }),
          };
          data = await optimizeStudioContent(p, body.options, fixture);
        } else if (endpoint.endsWith('/creative'))
          data = {
            source: 'ai',
            hooks: [
              'Khám phá thông tin sản phẩm.',
              'Một lựa chọn theo nhu cầu.',
              'Bạn đang chọn một chiếc bình?',
              'Cùng tìm hiểu trước khi chọn.',
              'Điều gì cần biết về sản phẩm?',
            ],
            ctas: ['Nhắn tin chọn màu', 'Gửi câu hỏi', 'Xem thông tin đặt hàng'],
            warnings: [],
          };
        else if (endpoint.endsWith('/versions')) data = { id: require('node:crypto').randomUUID() };
        else if (endpoint.endsWith('/versions/11111111-1111-4111-8111-111111111111')) data = { input: normalizeStudioInput({primaryText: 'Bản nháp bình giữ nhiệt 500 ml, giá 299.000đ.'}) };
        else
          return route.fulfill({
            status: 400,
            json: { message: 'Fixture endpoint not implemented' },
          });
      }
      if (data !== undefined) return route.fulfill({ status: 200, json: data });
      return legacy.fixture(route);
    }
    if (
      url.origin !== origin ||
      url.pathname.startsWith('/socket.io/') ||
      !['GET', 'HEAD'].includes(req.method())
    )
      return route.abort('blockedbyclient');
    return route.continue();
  });
  const page = await c.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.locator('[data-app-shell-main="1"]').waitFor({ timeout: 60000 });
  if (route.includes('facebook-check'))
    await page.locator('[data-content-ads-studio]').waitFor({ timeout: 60000 });
  return { page, requests, errors };
}
const text = 'Bình giữ nhiệt 500 ml giá 299.000đ.';
async function fill(page, value = text) {
  await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).fill(value);
}
async function check(page) {
  await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
  await page
    .getByText('Đã kiểm tra trong phạm vi được hiển thị bên dưới.', { exact: true })
    .waitFor();
}
async function main() {
  fs.mkdirSync(out, { recursive: true });
  try {
    await fetch(origin, { signal: AbortSignal.timeout(500) });
    baselinePort = true;
  } catch {}
  if (deployed && !baselinePort) throw new Error('Website local chưa sẵn sàng.');
  if (!deployed && baselinePort) throw new Error('Cổng 4322 đang được sử dụng.');
  if (!deployed) {
  docker(['network', 'create', '--label', label, name + '-net']);
  if (candidate) {
    docker(['run','-d','--name',name,'--label',label,'--network',name+'-net','-p','127.0.0.1:4322:3000','-e','API_INTERNAL_URL=http://127.0.0.1:9',releaseImage]);
  } else {
  const mounts = [
    ['apps/web/src', '/app/apps/web/src'],
    ['apps/web/next.config.js', '/app/apps/web/next.config.js'],
    ['apps/web/tailwind.config.ts', '/app/apps/web/tailwind.config.ts'],
    ['apps/web/postcss.config.js', '/app/apps/web/postcss.config.js'],
  ].flatMap(([s, t]) => ['--mount', `type=bind,source=${path.join(root, s)},target=${t},readonly`]);
  docker([
    'run',
    '-d',
    '--name',
    name,
    '--label',
    label,
    '--network',
    name + '-net',
    '-p',
    '127.0.0.1:4322:3000',
    '-w',
    '/app/apps/web',
    '-e',
    'NEXT_DIST_DIR=/tmp/content-ads-next',
    '-e',
    'API_INTERNAL_URL=http://127.0.0.1:9',
    '-e',
    'NEXT_TELEMETRY_DISABLED=1',
    ...mounts,
    '--entrypoint',
    'node',
    'aibeego9999-build:20261203-92e05e9',
    '/app/apps/web/node_modules/next/dist/bin/next',
    'dev',
    '--hostname',
    '0.0.0.0',
    '--port',
    '3000',
  ]);
  }
  }
  if (artifact) {
    const target = deployed ? 'marketingspa-web' : name;
    const inspect = JSON.parse(docker(['inspect',target]).stdout)[0];
    const imageId = JSON.parse(docker(['image','inspect',releaseImage]).stdout)[0].Id;
    assert.equal(inspect.Image,imageId,'Deployed artifact image');
    assert.equal(inspect.Mounts.some(m=>m.Destination.includes('/src')),false,'No source mount');
    const m=JSON.parse(docker(['exec',target,'cat','/app/content-ads-studio-release.json']).stdout);
    const crypto=require('node:crypto');
    for(const [file,hash]of Object.entries(m.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'),hash,'Reviewed source '+file);
    emit({type:'setup',status:'PASS',title:'Đúng image production đã nghiệm thu',expected:{imageId,release:'content-ads-studio-20261212',sourceMount:false},actual:{imageId:inspect.Image,release:m.release,sourceMount:false}});
  }
  let ready = false;
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(origin + '/login', { signal: AbortSignal.timeout(10000) });
      if (r.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  if (!ready)
    throw new Error(
      'QA Next.js chưa sẵn sàng: ' + docker(['logs', '--tail', '20', name], true).stdout,
    );
  const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const chrome = fs
    .readdirSync(cache)
    .filter((s) => /^chromium-\d+$/.test(s))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    .map((s) => path.join(cache, s, 'chrome-win64/chrome.exe'))
    .find(fs.existsSync);
  browser = await pw.chromium.launch({ headless: true, executablePath: chrome });
  emit({
    type: 'setup',
    status: 'PASS',
    input: { origin, source: artifact ? 'production image, no source mount' : 'read-only source mount', fixture: 'API isolated' },
    expected: { databaseUsed: false },
    actual: { databaseUsed: false },
  });
  await test(
    1,
    'Giao diện trống, hai khung và thông tin nâng cao thu gọn',
    { width: 1600 },
    async () => {
      const { page, errors } = await open();
      await step(
        'Không chèn dữ liệu giả; các vùng chính rõ ràng',
        {},
        { empty: true, advancedClosed: true, twoColumns: true, errors: [] },
        async () => ({
          empty:
            (await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue()) === '',
          advancedClosed: await page
            .getByText('Thông tin bổ sung', { exact: false })
            .first()
            .evaluate((n) => !n.closest('details').open),
          twoColumns: await page
            .locator('[data-content-ads-studio] aside')
            .evaluate(
              (n) =>
                n.getBoundingClientRect().x >
                document.querySelector('[data-content-ads-studio] textarea').getBoundingClientRect()
                  .right,
            ),
          errors,
        }),
      );
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({ path: path.join(out, 'desktop-empty.png'), fullPage: true });
    },
  );
  await test(
    2,
    'Kiểm tra trả lỗi và bằng chứng đúng đoạn văn',
    { copy: 'Bạn đang bị nám da?' },
    async () => {
      const { page } = await open();
      await fill(page, 'Bạn đang bị nám da? Xem thông tin sản phẩm.');
      await check(page);
      await step('Cảnh báo thuộc tính cá nhân hiện đúng trích dẫn', {}, true, () =>
        page.getByText('Bạn đang bị nám da', { exact: true }).isVisible(),
      );
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({ path: path.join(out, 'desktop.png'), fullPage: true });
    },
  );
  await test(
    3,
    'Sửa nội dung làm kết quả cũ cần kiểm tra lại',
    { change: 'Đã thay đổi' },
    async () => {
      const { page } = await open();
      await fill(page);
      await check(page);
      await fill(page, text + ' Đã thay đổi.');
      await step('Badge stale xuất hiện', {}, true, () =>
        page.getByText('Đã đổi · Cần kiểm tra lại', { exact: true }).isVisible(),
      );
    },
  );
  await test(
    4,
    'AI không ghi đè trước xác nhận; áp dụng chạy check mới',
    { price: '299.000đ' },
    async () => {
      const { page, requests } = await open();
      await fill(page);
      await check(page);
      await page.getByRole('button', { name: 'Tạo 3 phiên bản', exact: true }).click();
      await page.locator('[data-studio-compare]').waitFor();
      await step('Chưa áp dụng vẫn giữ nguyên bài gốc', {}, text, () =>
        page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
      );
      await page.getByRole('button', { name: 'Áp dụng & kiểm tra lại', exact: true }).click();
      await page
        .getByText('Đã kiểm tra trong phạm vi được hiển thị bên dưới.', { exact: true })
        .waitFor();
      await step(
        'Áp dụng rồi check lại, giá được giữ',
        {},
        { checks: 2, price: true, updated: true },
        async () => ({
          checks: requests.filter((r) => r.path.endsWith('/content-ads-studio/check')).length,
          price: (
            await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue()
          ).includes('299.000đ'),
          updated:
            (await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue()) !== text,
        }),
      );
    },
  );
  await test(5, 'Gợi ý mở đầu/CTA cần xác nhận và có thể hủy', { hooks: 5, ctas: 3 }, async () => {
    const { page } = await open();
    await fill(page);
    await page.locator('summary').filter({ hasText: 'Câu mở đầu & kêu gọi hành động' }).click();
    await page.getByRole('button', { name: 'Tạo 5 mở đầu & 3 CTA', exact: true }).click();
    await page.getByRole('button', { name: 'Nhắn tin chọn màu', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Nhắn tin chọn màu', exact: true }).click();
    await step('Có bản so sánh, bài gốc chưa đổi', {}, { compare: true, text }, async () => ({
      compare: await page.locator('[data-studio-compare]').isVisible(),
      text: await page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
    }));
    await page.getByRole('button', { name: 'Hủy đề xuất', exact: true }).click();
    await step('Hủy giữ bản gốc', {}, text, () =>
      page.getByLabel('Nội dung cần kiểm tra', { exact: true }).inputValue(),
    );
  });
  await test(
    6,
    'Ưu đãi yêu cầu xác nhận; sửa điều kiện hủy xác nhận',
    { gift: 'Tặng túi vải' },
    async () => {
      const { page } = await open();
      await fill(page);
      await page.locator('summary').filter({ hasText: 'Quà tặng & khuyến mãi' }).click();
      await page.getByLabel('Loại ưu đãi', { exact: true }).selectOption('gift');
      await page.getByLabel('Mô tả ưu đãi có thật', { exact: true }).fill('Tặng túi vải');
      await page.getByLabel('Điều kiện áp dụng', { exact: true }).fill('Đơn từ 299.000đ');
      await page
        .getByLabel('Tôi xác nhận ưu đãi và điều kiện trên là chính xác.', { exact: true })
        .check();
      await page.getByLabel('Điều kiện áp dụng', { exact: true }).fill('Đơn đầu tiên');
      await step('Điều kiện đổi phải xác nhận lại', {}, false, () =>
        page
          .getByLabel('Tôi xác nhận ưu đãi và điều kiện trên là chính xác.', { exact: true })
          .isChecked(),
      );
    },
  );
  await test(
    7,
    'Media thiếu âm thanh giữ trạng thái chưa kiểm tra đầy đủ',
    { kind: 'video', audio: 'unavailable' },
    async () => {
      const { page } = await open();
      await fill(page);
      await page
        .getByLabel('Chọn ảnh hoặc video', { exact: true })
        .setInputFiles({
          name: 'fixture.mp4',
          mimeType: 'video/mp4',
          buffer: Buffer.from('UI upload fixture; decoder tested separately'),
        });
      await page.getByText('Chưa kiểm tra đủ', { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Kiểm tra nội dung', exact: true }).click();
      await page.getByText('Chưa kiểm tra đầy đủ', { exact: true }).waitFor();
      await step('Coverage không xanh khi media thiếu dữ liệu', {}, true, () =>
        page.getByText('Chưa kiểm tra đầy đủ', { exact: true }).isVisible(),
      );
    },
  );
  await test(
    8,
    'Responsive 320/390/768/1600px, không tràn ngang',
    { widths: [320, 390, 768, 1600] },
    async () => {
      const { page } = await open();
      await fill(page);
      for (const width of [320, 390, 768, 1600]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        );
        await page.locator('[data-app-shell-main-col]').evaluate(async (n) => {
          await Promise.all(
            n
              .getAnimations()
              .filter((a) => a.playState === 'running')
              .map((a) => a.finished.catch(() => {})),
          );
        });
        await step(
          'Bố cục ở ' + width + 'px',
          { width },
          { overflow: false, columns: width >= 1150 ? 2 : 1 },
          () =>
            page
              .locator('[data-content-ads-studio] aside')
              .evaluate((n) => ({
                overflow: document.documentElement.scrollWidth > innerWidth + 1,
                columns:
                  n.getBoundingClientRect().x >
                  document
                    .querySelector('[data-content-ads-studio] textarea')
                    .getBoundingClientRect().right
                    ? 2
                    : 1,
              })),
        );
        if (width === 390)
          await page.screenshot({ path: path.join(out, 'mobile.png'), fullPage: true });
      }
    },
  );
  await test(
    9,
    'Module CRM và công cụ tạo content không bị thay bằng Studio',
    { routes: ['/crm', '/content?tab=create&section=ad'] },
    async () => {
      const crm = await open('/crm');
      await step(
        'CRM giữ đúng 3 chức năng và không có Studio',
        {},
        { count: 3, studio: 0 },
        async () => ({
          count: await crm.page.locator('a[class~="min-h-[148px]"]').count(),
          studio: await crm.page.locator('[data-content-ads-studio]').count(),
        }),
      );
      const ad = await open('/content?tab=create&section=ad');
      await step('Công cụ tạo content vẫn hiện riêng', {}, { studio: 0, errors: [] }, async () => ({
        studio: await ad.page.locator('[data-content-ads-studio]').count(),
        errors: ad.errors,
      }));
    },
  );
  if (artifact) await test(10, 'Ads giữ nguyên và nhận bản nháp bằng URL cụ thể', {routes:['/ads','/ads?contentAdsDraft=11111111-1111-4111-8111-111111111111']}, async()=>{
    const plain=await open('/ads');
    await plain.page.getByRole('heading').first().waitFor();
    await step('Ads thường không chèn bản nháp',{}, {inbox:0,versionRequests:0,errors:[]},async()=>({inbox:await plain.page.getByRole('region',{name:'Bản nháp từ Content Ads Studio',exact:true}).count(),versionRequests:plain.requests.filter(r=>r.path.includes('/content-ads-studio/versions/')).length,errors:plain.errors}));
    const draft=await open('/ads?contentAdsDraft=11111111-1111-4111-8111-111111111111');
    await draft.page.getByLabel('Nội dung nháp đã chuyển',{exact:true}).waitFor();
    await step('Nhận đúng nội dung, không tự tạo campaign',{}, {text:'Bản nháp bình giữ nhiệt 500 ml, giá 299.000đ.',writes:0,errors:[]},async()=>({text:await draft.page.getByLabel('Nội dung nháp đã chuyển',{exact:true}).inputValue(),writes:draft.requests.filter(r=>r.method==='POST'&&r.path.startsWith('/content-marketing/content-ads-studio/')).length,errors:draft.errors}));
  });
}
async function cleanup() {
  const errors = [];
  try {
    if (browser) await browser.close();
    const ids = docker(['ps', '-aq', '--filter', 'label=' + label])
      .stdout.split(/\s+/)
      .filter(Boolean);
    if (ids.length) docker(['rm', '-f', ...ids]);
    const nets = docker(['network', 'ls', '-q', '--filter', 'label=' + label])
      .stdout.split(/\s+/)
      .filter(Boolean);
    for (const n of nets) docker(['network', 'rm', n]);
  } catch (e) {
    errors.push(e.message);
  }
  const containers = docker(['ps', '-aq', '--filter', 'label=' + label], true),
    nets = docker(['network', 'ls', '-q', '--filter', 'label=' + label], true);
  let port = false;
  try {
    await fetch(origin, { signal: AbortSignal.timeout(500) });
    port = true;
  } catch {}
  if (
    containers.status !== 0 ||
    nets.status !== 0 ||
    containers.stdout ||
    nets.stdout ||
    (browser && browser.isConnected()) ||
    port !== baselinePort
  )
    errors.push('Baseline chưa được xác nhận.');
  emit({
    type: 'cleanup',
    status: errors.length ? 'FAILED' : 'PASS',
    expected: { containers: '', networks: '', browserClosed: true, portOpen: baselinePort },
    actual: {
      containers: containers.stdout,
      networks: nets.stdout,
      browserClosed: !browser || !browser.isConnected(),
      portOpen: port,
      databaseUsed: false,
      errors,
    },
  });
  if (errors.length) failed = true;
}
if (process.argv.includes('--cleanup-only')) {
  failed = true;
  emit({
    type: 'cleanup',
    status: 'FAILED',
    actual:
      'Lượt gián đoạn cần kiểm chứng browser/cổng và baseline thủ công; không tự tuyên bố đã dọn.',
  });
} else
  main()
    .catch((e) => {
      failed = true;
      emit({ type: 'error', status: 'FAILED', actual: e.stack });
    })
    .finally(async () => {
      await cleanup();
      process.exitCode = failed ? 1 : 0;
    });
