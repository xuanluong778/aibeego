const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto'),
  { spawnSync } = require('node:child_process');
const { server, png, fixtureVideo } = require('./integration.cjs');
const text = 'Bình giữ nhiệt 500 ml giá 299.000đ.';
const input = () => ({ primaryText: text });
let index = 0;
const api = (title, data, expected, run) => ({
  title,
  input: data,
  expected,
  run: async (ctx, p) => {
    const s = await server(ctx.directory, 'studio-qa-' + process.pid + '-' + ++index);
    try {
      return await run(s, p, ctx);
    } finally {
      await s.close();
    }
  },
});
module.exports = [
  {
    title: 'OCR chữ trên khung video giữ đúng mốc thời gian trong kết quả HTTP',
    input: { ocr: 'Giảm 10 kg trong 7 ngày' },
    expected: { found: true, temporal: true },
    run: async (ctx) => {
      const s = await server(ctx.directory, 'studio-qa-ocr-risk-' + process.pid);
      try {
        const u = await s.upload(
            await fixtureVideo(ctx.directory),
            'ocr-fixture.mp4',
            'video/mp4',
            true,
          ),
          a = await s.waitAsset(u.body.id),
          r = await s.call('POST', '/check', { input: { ...input(), assetIds: [a.id] } });
        const f = r.body.findings.find(
          (f) => f.policyId === 'health-appearance' && f.evidence.field === 'image',
        );
        return { found: Boolean(f), temporal: f?.evidence.startSec > 0 && f?.evidence.endSec <= 2 };
      } finally {
        await s.close();
      }
    },
  },
  {
    title: 'Checksum engine, controller, drawer và bridge cũ không đổi',
    input: { baseline: 'tmp/content-ads-studio/baseline.json' },
    expected: [],
    run: ({ root }, p) => {
      const manifest = JSON.parse(fs.readFileSync(path.join(root, p.baseline)));
      return Object.entries(manifest)
        .filter(
          ([file, hash]) =>
            crypto
              .createHash('sha256')
              .update(fs.readFileSync(path.join(root, file)))
              .digest('hex') !== hash,
        )
        .map(([file]) => file);
    },
  },
  api(
    'HTTP bắt buộc xác thực và TenantGuard ngăn tenant khác',
    { input: input() },
    { anonymous: 401, tenantMismatch: 403 },
    async (s, p) => ({
      anonymous: (await s.call('POST', '/check', p, null)).status,
      tenantMismatch: (await s.call('POST', '/check', { ...p, organizationId: 'qa-org-B' })).status,
    }),
  ),
  api(
    'HTTP kiểm tra nội dung ngắn vẫn phát hiện sản phẩm cấm',
    { input: { primaryText: 'Bán súng' } },
    { status: 201, result: 'prohibited', hasEvidence: true },
    async (s, p) => {
      const r = await s.call('POST', '/check', p);
      return {
        status: r.status,
        result: r.body.status,
        hasEvidence: r.body.findings.some((f) => f.evidence.quote === 'súng'),
      };
    },
  ),
  api(
    'GET kết quả qua HTTP đúng tổ chức và người dùng',
    { input: input() },
    { own: 200, otherOrg: 400, otherUser: 400 },
    async (s, p) => {
      const r = await s.call('POST', '/check', p),
        id = r.body.id;
      return {
        own: (await s.call('GET', '/checks/' + id)).status,
        otherOrg: (await s.call('GET', '/checks/' + id, undefined, 'b')).status,
        otherUser: (await s.call('GET', '/checks/' + id, undefined, 'c')).status,
      };
    },
  ),
  api(
    'Upload PNG thật, Redis/BullMQ xử lý và tái sử dụng hash',
    { filename: 'fixture.png' },
    { status: 201, state: 'complete', sameHash: true, otherOrg: 400 },
    async (s, p) => {
      const u = await s.upload(png, p.filename),
        a = await s.waitAsset(u.body.id),
        cached = await s.upload(png, p.filename);
      return {
        status: u.status,
        state: a.state,
        sameHash: cached.body.id === a.id,
        otherOrg: (await s.call('GET', '/assets/' + a.id, undefined, 'b')).status,
      };
    },
  ),
  api(
    'Video có âm thanh không đồng ý phiên âm giữ incomplete',
    { audioConsent: false },
    { state: 'partial', status: 'incomplete', sttCalls: 0 },
    async (s, p, ctx) => {
      const u = await s.upload(
          await fixtureVideo(ctx.directory),
          'fixture.mp4',
          'video/mp4',
          p.audioConsent,
        ),
        a = await s.waitAsset(u.body.id);
      const r = await s.call('POST', '/check', { input: { ...input(), assetIds: [a.id] } });
      return { state: a.state, status: r.body.status, sttCalls: s.sttCalls() };
    },
  ),
  api(
    'Video đồng ý phiên âm có transcript và bằng chứng thời gian',
    { audioConsent: true },
    { state: 'complete', sttCalls: 1, temporal: true },
    async (s, p, ctx) => {
      const u = await s.upload(
          await fixtureVideo(ctx.directory),
          'fixture.mp4',
          'video/mp4',
          p.audioConsent,
        ),
        a = await s.waitAsset(u.body.id);
      const r = await s.call('POST', '/check', { input: { ...input(), assetIds: [a.id] } });
      return {
        state: a.state,
        sttCalls: s.sttCalls(),
        temporal: r.body.findings.some(
          (f) =>
            f.policyId === 'health-appearance' &&
            f.evidence.startSec === 0 &&
            f.evidence.endSec === 2,
        ),
      };
    },
  ),
  api(
    'Ảnh không giải mã được không làm kết quả báo đã kiểm tra đủ',
    { bytes: 'not-image' },
    { state: 'partial', status: 'incomplete' },
    async (s, p) => {
      const u = await s.upload(Buffer.from(p.bytes)),
        a = await s.waitAsset(u.body.id),
        r = await s.call('POST', '/check', { input: { ...input(), assetIds: [a.id] } });
      return { state: a.state, status: r.body.status };
    },
  ),
  api(
    'Handoff dùng snapshot server, từ chối nội dung đã đổi',
    { input: input() },
    { handoff: 201, changed: 400, draft: 200, otherOrg: 400 },
    async (s, p) => {
      const c = await s.call('POST', '/check', p),
        r = await s.call('POST', '/handoff', { ...p, checkId: c.body.id, target: 'ads' });
      const changed = await s.call('POST', '/handoff', {
        input: { primaryText: text + ' Đã đổi' },
        checkId: c.body.id,
        target: 'ads',
      });
      return {
        handoff: r.status,
        changed: changed.status,
        draft: (await s.call('GET', '/versions/' + r.body.draftId)).status,
        otherOrg: (await s.call('GET', '/versions/' + r.body.draftId, undefined, 'b')).status,
      };
    },
  ),
  api(
    'HTTP rewrite selected giữ ngoài đoạn sửa và yêu cầu recheck',
    { input: { primaryText: 'Bạn đang bị nám da? Xem thông tin sản phẩm.' } },
    { status: 201, count: 1, keepsSuffix: true, recheck: true },
    async (s, p) => {
      const c = await s.call('POST', '/check', p),
        id = c.body.findings.find((f) => f.policyId === 'personal-attributes').id;
      const r = await s.call('POST', '/optimize', {
        ...p,
        checkId: c.body.id,
        options: { action: 'rewrite', scope: 'selected', findingIds: [id] },
      });
      return {
        status: r.status,
        count: r.body.variants?.length,
        keepsSuffix: r.body.variants?.[0]?.primaryText.endsWith('? Xem thông tin sản phẩm.'),
        recheck: r.body.needsRecheck,
      };
    },
  ),
  api(
    'Ưu đãi chưa xác nhận không được tạo bản tối ưu',
    {
      input: {
        ...input(),
        offer: {
          type: 'gift',
          description: 'Tặng túi vải',
          conditions: 'Đơn từ 299.000đ',
          confirmed: false,
        },
      },
      options: { action: 'optimize', scope: 'all' },
    },
    { status: 201, variants: 0, warning: true },
    async (s, p) => {
      const r = await s.call('POST', '/optimize', p);
      return {
        status: r.status,
        variants: r.body.variants?.length,
        warning: r.body.warnings?.some((w) => w.includes('chưa được người dùng xác nhận')),
      };
    },
  ),
  api(
    'API sáng tạo trả 5 mở đầu/3 CTA; DTO từ chối action lạ',
    { input: input() },
    { creative: 201, hooks: 5, ctas: 3, invalidAction: 400 },
    async (s, p) => {
      const r = await s.call('POST', '/creative', p),
        bad = await s.call('POST', '/optimize', {
          ...p,
          options: { action: 'publish_now', scope: 'all' },
        });
      return {
        creative: r.status,
        hooks: r.body.hooks?.length,
        ctas: r.body.ctas?.length,
        invalidAction: bad.status,
      };
    },
  ),
  {
    title: 'Hai regression policy/UI helper cũ vẫn chạy nguyên assertion',
    input: {
      scripts: ['scripts/test-facebook-policy-check.ts', 'scripts/test-facebook-policy-ui.ts'],
    },
    expected: [0, 0],
    run: ({ root }, p) =>
      p.scripts.map(
        (file) =>
          spawnSync(
            process.execPath,
            [
              '-r',
              path.join(root, 'scripts/test-lab/studio/load-source.cjs'),
              path.join(root, file),
            ],
            { encoding: 'utf8', windowsHide: true, timeout: 30000 },
          ).status,
      ),
  },
  {
    title: 'Typecheck toàn bộ dependency của feature API và web',
    input: { targets: ['api', 'web'] },
    expected: [
      { feature: 0, dependencies: 0 },
      { feature: 0, dependencies: 0 },
    ],
    run: ({ root }) =>
      ['api', 'web'].map((target) => {
        const r = spawnSync(
          process.execPath,
          [
            path.join(root, 'scripts/test-lab/studio/typecheck.cjs'),
            ...(target === 'web' ? ['--web'] : []),
          ],
          { encoding: 'utf8', windowsHide: true, timeout: 60000 },
        );
        const last = r.stdout.trim().split('\n').at(-1);
        let data;
        try {
          data = JSON.parse(last);
        } catch {
          throw new Error(r.stderr || r.stdout);
        }
        if (r.status !== 0) throw new Error(r.stdout);
        return { feature: data.featureErrors, dependencies: data.otherDependencyDiagnostics };
      }),
  },
];
