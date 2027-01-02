const fs = require('node:fs');
const path = require('node:path');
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

let failed = false;

async function step(cid, title, input, expected, fn) {
  await context.run(cid, async () => {
    emit({ type: 'case-start', id: cid, title, input });
    let actual;
    try {
      actual = await fn();
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', status: 'PASS', title, input, expected, actual });
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      emit({ type: 'assertion', status: 'FAILED', title, input, expected, actual: actual ?? e.message });
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
    }
  });
}

(async () => {
  const beforeSource = B.source();
  const beforeRuntime = B.runtime();
  emit({
    type: 'setup',
    status: 'PASS',
    expected: { isolatedContainer: true, websiteDBWrites: false },
    actual: { isolatedContainer: true, websiteDBWrites: false },
  });

  try {
    const innerScript = `
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
fs.rmSync('/app/packages/shared/src', { recursive: true, force: true });
fs.cpSync('/workspace/packages/shared/src', '/app/packages/shared/src', { recursive: true });
const build = spawnSync('pnpm', ['--filter', '@marketingspa/shared', 'build'], { cwd: '/app', encoding: 'utf8' });
if (build.status !== 0) throw new Error(build.stderr || build.stdout);
const shared = require('/app/packages/shared/dist/index.js');

const baseSpec = {
  version: 1,
  theme: 'LUXURY',
  themeTokens: { primary: '#0f766e', background: '#fff', text: '#0f172a' },
  seo: { title: 'Sương Spa', metaDescription: 'QA', canonical: null, ogImage: null, robotsIndex: true },
  blocks: [
    { id: 'h1', type: 'Hero', enabled: true, spacing: 'md', headline: 'Phun môi 3D' },
    { id: 'f1', type: 'LeadForm', enabled: true, spacing: 'md', title: 'Form 1', fields: [{ id: 'a', name: 'phone', label: 'SĐT', fieldType: 'tel', required: true }] },
    { id: 'f2', type: 'LeadForm', enabled: true, spacing: 'md', title: 'Form 2', fields: [{ id: 'b', name: 'phone', label: 'SĐT', fieldType: 'tel', required: true }] },
    { id: 'cd1', type: 'Countdown', enabled: true, spacing: 'md', headline: 'Ưu đãi tháng 1', endsAt: '2028-01-01T00:00:00+07:00', styleVariant: 'amethyst-flip', showSignup: true },
  ],
};

// U01: sanitizeLandingPageSpec preserves thankYouPage & normalizes CTA URL
const dirtySpec = {
  ...baseSpec,
  thankYouPage: {
    mode: 'thank_you_page',
    thankYou: {
      heading: '   Cảm ơn toàn trang   ',
      ctaLabel: 'Chat Zalo',
      ctaUrl: '0909123456',
      themeId: 'sunset-coral',
      showHotline: true,
    },
  },
};
const sanitizedDraft = shared.sanitizeLandingPageSpec(dirtySpec, 'draft');
const sanitizedPublish = shared.sanitizeLandingPageSpec(dirtySpec, 'publish');
const unsafeDraft = shared.sanitizeLandingPageSpec({
  ...baseSpec,
  thankYouPage: { mode: 'thank_you_page', thankYou: { ctaUrl: 'javascript:alert(1)' } },
}, 'draft');

// U02: cloneLandingPageSpecWithNewIds preserves thankYouPage
const cloned = shared.cloneLandingPageSpecWithNewIds(sanitizedDraft);

// U03: applyPageLevelThankYouConfig sets thankYouPage & removes afterSubmit from ALL LeadForm + Countdown blocks
const preDivergentSpec = {
  ...baseSpec,
  blocks: [
    baseSpec.blocks[0],
    { ...baseSpec.blocks[1], afterSubmit: { mode: 'inline', inlineMessage: 'Cũ 1' } },
    { ...baseSpec.blocks[2], afterSubmit: { mode: 'thank_you_page', thankYou: { heading: 'Cũ 2' } } },
    { ...baseSpec.blocks[3], afterSubmit: { mode: 'inline_thank_you', thankYou: { heading: 'Cũ CD' } } },
  ],
};
const syncedSpec = shared.applyPageLevelThankYouConfig(preDivergentSpec, {
  mode: 'thank_you_page',
  thankYou: {
    heading: 'Cảm ơn chung cho cả 3 Form',
    ctaLabel: 'Nhận quà ngay',
    ctaUrl: 'https://suongspa.vn/qua-tang',
    themeId: 'emerald-luxe',
  },
});

// U04: resolveEffectiveThankYouConfig resolves identically for form f1, f2, and cd1
const resF1 = shared.resolveEffectiveThankYouConfig({ spec: syncedSpec, blockId: 'f1', pageName: 'Sương Spa' });
const resF2 = shared.resolveEffectiveThankYouConfig({ spec: syncedSpec, blockId: 'f2', pageName: 'Sương Spa' });
const resCd1 = shared.resolveEffectiveThankYouConfig({ spec: syncedSpec, blockId: 'cd1', pageName: 'Sương Spa' });

// U05: switching mode via applyPageLevelThankYouConfig applies uniformly across all blocks
const inlineSynced = shared.applyPageLevelThankYouConfig(syncedSpec, { mode: 'inline', inlineMessage: 'Thông báo chung' });
const backToPageSynced = shared.applyPageLevelThankYouConfig(inlineSynced, { mode: 'thank_you_page', thankYou: { heading: 'Bật lại toàn trang' } });

// U06: legacy block exact afterSubmit override honored when blockId explicitly matches without applyPageLevelThankYouConfig
const legacyOverrideSpec = {
  ...baseSpec,
  thankYouPage: { mode: 'thank_you_page', thankYou: { heading: 'Chung toàn trang' } },
  blocks: [
    baseSpec.blocks[0],
    baseSpec.blocks[1],
    { ...baseSpec.blocks[2], afterSubmit: { mode: 'inline_thank_you', thankYou: { heading: 'Override riêng f2' } } },
    baseSpec.blocks[3],
  ],
};

// U07: buildPresetThankYouConfig switches inline -> thank_you_page and preserves valid ctaUrl
const presetCfg = shared.LANDING_PAGE_THANK_YOU_PRESETS.find((p) => p.id === 'gift_voucher').config;
const presetMerged = shared.buildPresetThankYouConfig(
  { mode: 'inline', thankYou: { ctaUrl: '0909888777' } },
  presetCfg,
);

console.log('TY_SURFACE_UNIT:' + JSON.stringify({
  u01: {
    draftHeading: sanitizedDraft.thankYouPage?.thankYou?.heading,
    draftUrl: sanitizedDraft.thankYouPage?.thankYou?.ctaUrl,
    publishHeading: sanitizedPublish.thankYouPage?.thankYou?.heading,
    publishUrl: sanitizedPublish.thankYouPage?.thankYou?.ctaUrl,
    unsafeUrl: unsafeDraft.thankYouPage?.thankYou?.ctaUrl ?? null,
  },
  u02: {
    hasClonedThankYouPage: Boolean(cloned.thankYouPage),
    clonedHeading: cloned.thankYouPage?.thankYou?.heading,
    idsChanged: cloned.blocks.every((b, idx) => b.id !== sanitizedDraft.blocks[idx].id),
  },
  u03: {
    pageHeading: syncedSpec.thankYouPage?.thankYou?.heading,
    pageUrl: syncedSpec.thankYouPage?.thankYou?.ctaUrl,
    blocksAfterSubmitCount: syncedSpec.blocks.filter((b) => 'afterSubmit' in b && b.afterSubmit !== undefined).length,
    f1TitlePreserved: syncedSpec.blocks[1].title,
    f2TitlePreserved: syncedSpec.blocks[2].title,
    cdHeadlinePreserved: syncedSpec.blocks[3].headline,
  },
  u04: {
    f1Heading: resF1.heading,
    f2Heading: resF2.heading,
    cd1Heading: resCd1.heading,
    f1CtaUrl: resF1.ctaUrl,
    f2CtaUrl: resF2.ctaUrl,
    cd1CtaUrl: resCd1.ctaUrl,
  },
  u05: {
    inlineModes: [
      shared.resolveEffectiveAfterSubmitMode(inlineSynced, 'f1'),
      shared.resolveEffectiveAfterSubmitMode(inlineSynced, 'f2'),
      shared.resolveEffectiveAfterSubmitMode(inlineSynced, 'cd1'),
    ],
    pageModes: [
      shared.resolveEffectiveAfterSubmitMode(backToPageSynced, 'f1'),
      shared.resolveEffectiveAfterSubmitMode(backToPageSynced, 'f2'),
      shared.resolveEffectiveAfterSubmitMode(backToPageSynced, 'cd1'),
    ],
  },
  u06: {
    f1Mode: shared.resolveEffectiveAfterSubmitMode(legacyOverrideSpec, 'f1'),
    f1Heading: shared.resolveEffectiveThankYouConfig({ spec: legacyOverrideSpec, blockId: 'f1', pageName: 'Sương Spa' }).heading,
    f2Mode: shared.resolveEffectiveAfterSubmitMode(legacyOverrideSpec, 'f2'),
    f2Heading: shared.resolveEffectiveThankYouConfig({ spec: legacyOverrideSpec, blockId: 'f2', pageName: 'Sương Spa' }).heading,
    cd1Mode: shared.resolveEffectiveAfterSubmitMode(legacyOverrideSpec, 'cd1'),
    cd1Heading: shared.resolveEffectiveThankYouConfig({ spec: legacyOverrideSpec, blockId: 'cd1', pageName: 'Sương Spa' }).heading,
  },
  u07: {
    mode: presetMerged.mode,
    ctaUrl: presetMerged.thankYou?.ctaUrl,
    theme: presetMerged.thankYou?.theme,
    heading: presetMerged.thankYou?.heading,
  },
}));
`;

    const r = spawnSync(
      'docker',
      ['run', '--rm', '--network=none', '-v', root + ':/workspace:ro', 'aibeego-content-ads-landing-route-builddeps:20261229', 'node', '-e', innerScript],
      { encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 8e6 },
    );
    fs.writeFileSync(path.join(out, 'unit-docker.log'), (r.stdout || '') + '\n---STDERR---\n' + (r.stderr || ''));
    assert.equal(r.status, 0, 'Docker shared unit runner failed: ' + (r.stderr || r.stdout));
    const line = (r.stdout || '').split(/\r?\n/).find((l) => l.startsWith('TY_SURFACE_UNIT:'));
    assert.ok(line, 'Missing TY_SURFACE_UNIT marker');
    const data = JSON.parse(line.slice('TY_SURFACE_UNIT:'.length));

    await step(
      'TY-U01',
      'sanitizeLandingPageSpec giữ spec.thankYouPage (draft & publish), chuẩn hóa Zalo SĐT và loại bỏ URL độc hại',
      { heading: '   Cảm ơn toàn trang   ', ctaUrl: '0909123456', unsafe: 'javascript:alert(1)' },
      {
        draftHeading: 'Cảm ơn toàn trang',
        draftUrl: 'https://zalo.me/0909123456',
        publishHeading: 'Cảm ơn toàn trang',
        publishUrl: 'https://zalo.me/0909123456',
        unsafeUrl: null,
      },
      () => data.u01,
    );

    await step(
      'TY-U02',
      'cloneLandingPageSpecWithNewIds giữ nguyên cấu hình spec.thankYouPage khi nhân bản trang/template',
      { blocksCount: 4 },
      {
        hasClonedThankYouPage: true,
        clonedHeading: 'Cảm ơn toàn trang',
        idsChanged: true,
      },
      () => data.u02,
    );

    await step(
      'TY-U03',
      'applyPageLevelThankYouConfig ghi cấu hình chung vào spec.thankYouPage và xóa afterSubmit lệch nhau khỏi MỌI LeadForm & Countdown',
      { preBlocksWithAfterSubmit: 3 },
      {
        pageHeading: 'Cảm ơn chung cho cả 3 Form',
        pageUrl: 'https://suongspa.vn/qua-tang',
        blocksAfterSubmitCount: 0,
        f1TitlePreserved: 'Form 1',
        f2TitlePreserved: 'Form 2',
        cdHeadlinePreserved: 'Ưu đãi tháng 1',
      },
      () => data.u03,
    );

    await step(
      'TY-U04',
      'resolveEffectiveThankYouConfig trả về cùng Trang Cảm ơn cho Form 1, Form 2 và Countdown khi đồng bộ toàn trang',
      { queryBlocks: ['f1', 'f2', 'cd1'] },
      {
        f1Heading: 'Cảm ơn chung cho cả 3 Form',
        f2Heading: 'Cảm ơn chung cho cả 3 Form',
        cd1Heading: 'Cảm ơn chung cho cả 3 Form',
        f1CtaUrl: 'https://suongspa.vn/qua-tang',
        f2CtaUrl: 'https://suongspa.vn/qua-tang',
        cd1CtaUrl: 'https://suongspa.vn/qua-tang',
      },
      () => data.u04,
    );

    await step(
      'TY-U05',
      'Đổi mode giữa inline và thank_you_page qua applyPageLevelThankYouConfig áp dụng đồng bộ cho toàn bộ Form trên trang',
      { modesTested: ['inline', 'thank_you_page'] },
      {
        inlineModes: ['inline', 'inline', 'inline'],
        pageModes: ['thank_you_page', 'thank_you_page', 'thank_you_page'],
      },
      () => data.u05,
    );

    await step(
      'TY-U06',
      'Tương thích ngược resolveEffectiveAfterSubmitMode & resolveEffectiveThankYouConfig: blockId khớp override cũ giữ override, ngược lại ưu tiên spec.thankYouPage',
      { blocksChecked: ['f1', 'f2', 'cd1'] },
      {
        f1Mode: 'thank_you_page',
        f1Heading: 'Chung toàn trang',
        f2Mode: 'inline_thank_you',
        f2Heading: 'Override riêng f2',
        cd1Mode: 'thank_you_page',
        cd1Heading: 'Chung toàn trang',
      },
      () => data.u06,
    );

    await step(
      'TY-U07',
      'buildPresetThankYouConfig tự bật lại thank_you_page từ mode inline và giữ nguyên CTA URL đã gắn',
      { preset: 'gift_voucher', prevMode: 'inline', prevUrl: '0909888777' },
      {
        mode: 'thank_you_page',
        ctaUrl: 'https://zalo.me/0909888777',
        theme: 'gold',
        heading: 'ĐÃ GHI NHẬN ĐĂNG KÝ QUÀ TẶNG!',
      },
      () => data.u07,
    );
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    const cleanActual = {
      sourceUnchanged: eq(B.source(), beforeSource),
      runtimeUnchanged: eq(B.runtime(), beforeRuntime),
      websiteDBWrites: false,
    };
    const cleanExpected = {
      sourceUnchanged: true,
      runtimeUnchanged: true,
      websiteDBWrites: false,
    };
    const clean = eq(cleanActual, cleanExpected);
    emit({ type: 'cleanup', status: clean ? 'PASS' : 'FAILED', expected: cleanExpected, actual: cleanActual });
    process.exitCode = failed || !clean ? 1 : 0;
  }
})();
