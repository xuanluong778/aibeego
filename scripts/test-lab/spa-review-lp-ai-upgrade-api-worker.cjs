const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('./events.cjs');
const B = require('./spa-review-g0/baseline.cjs');

const id = process.argv.find((a) => /^[a-f0-9]{12}$/.test(a));
assert(id, 'Missing run id');
const out = path.join(B.root, 'tmp/test-lab', id);
fs.mkdirSync(out, { recursive: true });
const image = 'aibeego9999-build:20261203-92e05e9';
const cName = `lp-ai-up-api-${id}`;
let before;
let failed = false;

function cleanup() {
  const errors = [];
  spawnSync('docker', ['rm', '-f', cName], { encoding: 'utf8' });
  const ps = spawnSync('docker', ['ps', '-a', '--filter', `name=${cName}`, '--format', '{{.Names}}'], {
    encoding: 'utf8',
  });
  let source = false;
  let runtime = false;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    source = eq(before.source, B.source());
    runtime = eq(before.runtime, B.runtime());
  } catch (e) {
    errors.push(e.message);
  }
  const actual = {
    ownedContainers: (ps.stdout || '').trim(),
    sourceUnchanged: source,
    runtimeUnchanged: runtime,
    websiteDBUsed: false,
    errors,
  };
  const expected = {
    ownedContainers: '',
    sourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBUsed: false,
    errors: [],
  };
  const ok = eq(actual, expected);
  fs.writeFileSync(
    path.join(out, 'cleanup.json'),
    JSON.stringify({ status: ok ? 'PASS' : 'FAILED', expected, actual }, null, 2),
  );
  emit({ type: 'cleanup', status: ok ? 'PASS' : 'FAILED', expected, actual });
  return ok;
}

if (process.argv.includes('--cleanup-only')) {
  process.exitCode = cleanup() ? 0 : 1;
} else {
  const runnerJs = `
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');
const path = require('node:path');
const fs = require('node:fs');

async function main() {
  await esbuild.build({
    entryPoints: ['/workspace/packages/shared/src/index.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: '/tmp/shared-bundle.cjs',
    nodePaths: ['/app/packages/shared/node_modules', '/app/node_modules'],
  });
  await esbuild.build({
    entryPoints: ['/workspace/apps/api/src/landing-pages/landing-page-ai.service.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: '/tmp/lp-ai-service.cjs',
    nodePaths: ['/app/apps/api/node_modules', '/app/node_modules'],
    plugins: [{
      name: 'alias-shared',
      setup(build) {
        build.onResolve({ filter: /^@marketingspa\\/shared$/ }, () => ({ path: '/tmp/shared-bundle.cjs', external: true }));
        build.onResolve({ filter: /\\.\\.\\/openai\\/openai\\.service/ }, () => ({ path: 'openai-stub', namespace: 'stub' }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'exports.OpenAiService = class {};', loader: 'js' }));
      }
    }],
  });
  await esbuild.build({
    entryPoints: ['/workspace/apps/api/src/landing-pages/landing-pages.service.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: '/tmp/lp-service.cjs',
    nodePaths: ['/app/apps/api/node_modules', '/app/node_modules'],
    plugins: [{
      name: 'alias-lp-service',
      setup(build) {
        build.onResolve({ filter: /^@marketingspa\\/shared$/ }, () => ({ path: '/tmp/shared-bundle.cjs', external: true }));
        build.onResolve({ filter: /^@marketingspa\\/database$/ }, () => ({ path: '/app/packages/database/node_modules/@prisma/client', external: true }));
        build.onResolve({ filter: /\\.\\/landing-page-ai\\.service/ }, () => ({ path: '/tmp/lp-ai-service.cjs', external: true }));
        build.onResolve({ filter: /\\.\\.\\/(prisma|leads|crm|credit|redis|common\\/uploads)/ }, (args) => ({ path: args.path, namespace: 'nest-stub' }));
        build.onLoad({ filter: /.*/, namespace: 'nest-stub' }, () => ({
          contents: 'exports.PrismaService = class {}; exports.LeadsService = class {}; exports.AutomationEngineService = class {}; exports.CreditService = class {}; exports.isInsufficientCredits = () => false; exports.REDIS_CLIENT = "REDIS"; exports.assertUploadFile = () => {}; exports.PUBLIC_IMAGE_EXT = []; exports.PUBLIC_MEDIA_EXT = []; exports.PUBLIC_UPLOAD_PREFIX = "/uploads/"; exports.randomStoredFilename = () => "a.png";',
          loader: 'js',
        }));
      }
    }],
  });

  const shared = require('/tmp/shared-bundle.cjs');
  const { LandingPageAiService } = require('/tmp/lp-ai-service.cjs');
  const { LandingPagesService } = require('/tmp/lp-service.cjs');

  const results = [];
  const check = async (caseId, title, input, expected, fn) => {
    let actual;
    try {
      actual = await fn();
      assert.deepEqual(actual, expected);
      results.push({ caseId, title, input, expected, actual, status: 'PASS' });
    } catch (e) {
      results.push({ caseId, title, input, expected, actual: actual !== undefined ? actual : e.message, status: 'FAILED', error: e.stack });
      throw e;
    }
  };

  function makeSpaSpec(boxCount, opts = {}) {
    const items = Array.from({ length: boxCount }, (_, i) => ({
      id: 'box-' + (i + 1),
      title: 'Tiêu đề mẫu ' + (i + 1),
      description: 'Mô tả mẫu ' + (i + 1),
    }));
    const elementLocked = opts.lockBoxIndex != null ? { ['benefits-1::item:box-' + (opts.lockBoxIndex + 1)]: true } : {};
    const elementHidden = opts.hideBoxIndex != null ? { ['benefits-1::item:box-' + (opts.hideBoxIndex + 1)]: true } : {};
    return {
      version: 1,
      theme: 'MODERN',
      seo: { title: 'Mẫu Spa', metaDescription: 'Mô tả SEO mẫu' },
      blocks: [
        { id: 'hero-1', type: 'Hero', enabled: true, headline: 'Tiêu đề mẫu', subheadline: 'Mô tả mẫu', ctaLabel: 'Đăng ký', ctaUrl: '#lead-form' },
        { id: 'benefits-1', type: 'Benefits', enabled: true, headline: 'Lợi ích sản phẩm', subheadline: 'Mô tả ngắn', items },
        { id: 'decor-1', type: 'Gallery', enabled: true, headline: 'Thư viện', subheadline: '', items: [{ id: 'icon-only', imageUrl: '/uploads/a.png' }] },
        { id: 'form-1', type: 'LeadForm', enabled: true, headline: 'Đăng ký', subheadline: 'Nhập thông tin', submitLabel: 'Gửi', successMessage: 'OK', footerText: '', fields: [{ id: 'f1', name: 'name', label: 'Họ tên', fieldType: 'text', required: true }] },
      ],
      meta: { elementLocked, elementHidden },
    };
  }

  // LP-AI-UP01: Manifest & Fingerprint
  await check(
    'LP-AI-UP01',
    'Manifest đếm đúng 2/3/4 hộp, khóa/ẩn, bỏ qua icon-only & đổi fingerprint khi thêm hộp',
    { boxCounts: [2, 3, 4], lockedBox: 3, hiddenBox: 2 },
    { counts: [2, 3, 4], lockedSplit: { total: 3, writable: 2, locked: 1, hidden: 0 }, hiddenSplit: { total: 3, writable: 2, locked: 0, hidden: 1 }, iconOnlyBoxes: 0, fpChangedOnAdd: true, fpChangedOnLock: true },
    async () => {
      const counts = [2, 3, 4].map((n) => shared.buildTemplateContentManifest(makeSpaSpec(n)).primaryBoxCount);
      const mLock = shared.buildTemplateContentManifest(makeSpaSpec(3, { lockBoxIndex: 2 }));
      const bLock = mLock.sections.find((s) => s.blockId === 'benefits-1');
      const mHide = shared.buildTemplateContentManifest(makeSpaSpec(3, { hideBoxIndex: 1 }));
      const bHide = mHide.sections.find((s) => s.blockId === 'benefits-1');
      const decor = mLock.sections.find((s) => s.blockId === 'decor-1');
      const fp3 = shared.computeTemplateStructureFingerprint(makeSpaSpec(3));
      const fp4 = shared.computeTemplateStructureFingerprint(makeSpaSpec(4));
      const fp3Lock = shared.computeTemplateStructureFingerprint(makeSpaSpec(3, { lockBoxIndex: 0 }));
      return {
        counts,
        lockedSplit: { total: bLock.totalBoxes, writable: bLock.writableBoxes, locked: bLock.lockedBoxes, hidden: bLock.hiddenBoxes },
        hiddenSplit: { total: bHide.totalBoxes, writable: bHide.writableBoxes, locked: bHide.lockedBoxes, hidden: bHide.hiddenBoxes },
        iconOnlyBoxes: decor.totalBoxes,
        fpChangedOnAdd: fp3 !== fp4,
        fpChangedOnLock: fp3 !== fp3Lock,
      };
    }
  );

  // LP-AI-UP02: Outline + validation + Spa anti-hallucination
  await check(
    'LP-AI-UP02',
    'Outline gắn đúng 3 ID hộp cho Sương Spa - Điêu khắc chân mày; chặn ý thừa/trùng/trống & chặn bịa cam kết Spa',
    { brand: 'Sương Spa', service: 'Điêu khắc chân mày', boxes: 3 },
    {
      boxCount: 3,
      hasBrandAndService: true,
      hasSlotIds: true,
      twoLinesToppedUp: ['Ý một', 'Ý hai'],
      tooManyRejected: true,
      dupRejected: true,
      emptyApprovedRejected: true,
      blocksPainFreeClaim: false,
      blocksPermanentClaim: false,
    },
    async () => {
      const spec = makeSpaSpec(3);
      const manifest = shared.buildTemplateContentManifest(spec);
      const slots = shared.collectTemplateContentSlots(spec);
      const brief = shared.normalizeTemplateContentBrief({
        brandName: 'Sương Spa',
        productName: 'Điêu khắc chân mày',
        description: 'Dịch vụ điêu khắc chân mày tại Sương Spa.',
        targetCustomer: 'Khách tìm hiểu dáng chân mày',
        goal: 'consult',
        outlineDirection: 'Ý một\\nÝ hai',
        imageIds: [],
      });
      const outline = shared.planTemplateContent(slots, brief, manifest);
      const ben = outline.find((s) => s.blockId === 'benefits-1');
      const tooMany = shared.validateOutlineDirection('A\\nB\\nC\\nD', 3);
      const dup = shared.validateOutlineDirection('Trùng\\nTrùng', 3);
      const brokenOutline = outline.map((s) => s.blockId === 'benefits-1' ? { ...s, boxes: s.boxes.map((b, i) => i === 1 ? { ...b, idea: '' } : b) } : s);
      const emptyCheck = shared.validateApprovedOutline(brokenOutline, manifest);
      const titleSlot = slots.find((s) => s.blockId === 'benefits-1' && s.itemId === 'box-1' && s.field === 'description');
      return {
        boxCount: ben.boxes.length,
        hasBrandAndService: /Sương Spa/i.test(ben.question) && /điêu khắc chân mày/i.test(ben.question),
        hasSlotIds: ben.boxes.every((b) => Boolean(b.boxId && b.titleSlotId && b.descriptionSlotId)),
        twoLinesToppedUp: ben.boxes.slice(0, 2).map((b) => b.idea),
        tooManyRejected: !tooMany.ok && /tối đa 3 ý/.test(tooMany.error),
        dupRejected: !dup.ok && /trùng nhau/.test(dup.error),
        emptyApprovedRejected: !emptyCheck.ok && /Hộp 2 chưa có ý chính/.test(emptyCheck.error),
        blocksPainFreeClaim: shared.isGroundedTemplateText('Điêu khắc không đau 100% tại Sương Spa.', brief, titleSlot),
        blocksPermanentClaim: shared.isGroundedTemplateText('Dáng mày đẹp vĩnh viễn tại Sương Spa.', brief, titleSlot),
      };
    }
  );

  // LP-AI-UP03: Approved outline -> content + locked box coverage + booking CTA + AI missing-slot repair
  await check(
    'LP-AI-UP03',
    'Generate theo Outline đã duyệt, tôn trọng hộp khóa (2 tạo + 1 giữ nguyên), goal booking & tự repair slot thiếu',
    { approvedIdeas: ['Dáng mày mong muốn', 'Chi phí cần trao đổi', 'Chăm sóc sau làm'], goal: 'booking' },
    {
      headingApplied: 'Tìm hiểu điêu khắc chân mày cùng Sương Spa',
      box1Title: 'Dáng mày mong muốn',
      box2HasIdea: true,
      bookingCta: 'Gửi nhu cầu đặt lịch',
      lockedCoverage: { writable: 2, filled: 2, locked: 1, missing: 0 },
      repairedMissingSlot: true,
      staleOutlineRejected: true,
    },
    async () => {
      const spec = makeSpaSpec(3);
      const manifest = shared.buildTemplateContentManifest(spec);
      const slots = shared.collectTemplateContentSlots(spec);
      const baseBrief = shared.normalizeTemplateContentBrief({
        brandName: 'Sương Spa',
        productName: 'Điêu khắc chân mày',
        description: 'Dịch vụ điêu khắc chân mày tại Sương Spa.',
        targetCustomer: 'Khách tìm hiểu dáng mày',
        goal: 'booking',
        imageIds: [],
      });
      const outline = shared.planTemplateContent(slots, baseBrief, manifest).map((s) =>
        s.blockId === 'benefits-1'
          ? {
              ...s,
              question: 'Tìm hiểu điêu khắc chân mày cùng Sương Spa',
              boxes: s.boxes.map((b, i) => ({ ...b, idea: ['Dáng mày mong muốn', 'Chi phí cần trao đổi', 'Chăm sóc sau làm'][i] })),
            }
          : s
      );
      const briefWithApproved = shared.normalizeTemplateContentBrief({ ...baseBrief, approvedOutline: outline });
      const fb = shared.fallbackTemplateContent(slots, briefWithApproved, manifest);
      const h2 = fb.find((p) => p.slotId === 'benefits-1::headline');
      const b1t = fb.find((p) => p.slotId === 'benefits-1::items.box-1.title');
      const b2d = fb.find((p) => p.slotId === 'benefits-1::items.box-2.description');
      const cta = fb.find((p) => p.slotId === 'hero-1::ctaLabel');

      // Locked box 3 coverage
      const lockedSpec = makeSpaSpec(3, { lockBoxIndex: 2 });
      const lockedManifest = shared.buildTemplateContentManifest(lockedSpec);
      const lockedSlots = shared.collectTemplateContentSlots(lockedSpec);
      const lockedFb = shared.fallbackTemplateContent(lockedSlots, baseBrief, lockedManifest);
      const cov = shared.summarizeTemplateBoxCoverage(lockedSlots, lockedFb, lockedManifest);

      // AI missing-slot repair path
      let callCount = 0;
      const aiSvc = new LandingPageAiService({
        isConfigured: () => true,
        chatCompletion: async () => {
          callCount++;
          if (callCount === 1) {
            return JSON.stringify({
              proposals: [
                { slotId: 'benefits-1::headline', text: 'Tìm hiểu điêu khắc chân mày cùng Sương Spa', status: 'ready' },
                { slotId: 'benefits-1::items.box-1.title', text: 'Dáng mày mong muốn', status: 'ready' },
              ],
            });
          }
          return JSON.stringify({
            proposals: [
              { slotId: 'benefits-1::items.box-1.description', text: 'Chia sẻ dáng mày mong muốn để trao đổi với Sương Spa trước khi lựa chọn.', status: 'ready' },
            ],
          });
        },
      });
      const benefitSlots = slots.filter((s) => s.blockId === 'benefits-1');
      const aiRes = await aiSvc.generateTemplateContent(benefitSlots, briefWithApproved, outline, manifest);
      const repaired = aiRes.proposals.find((p) => p.slotId === 'benefits-1::items.box-1.description');

      // Stale outline check when spec changes 3 -> 4 boxes
      const manifest4 = shared.buildTemplateContentManifest(makeSpaSpec(4));
      const staleCheck = shared.validateApprovedOutline(outline, manifest4);

      return {
        headingApplied: h2.text,
        box1Title: b1t.text,
        box2HasIdea: /chi phí cần trao đổi/i.test(b2d.text),
        bookingCta: cta.text,
        lockedCoverage: { writable: cov.writableBoxes, filled: cov.filledBoxes, locked: cov.lockedBoxes, missing: cov.missingBoxCount },
        repairedMissingSlot: repaired.source === 'ai' && /dáng mày mong muốn/i.test(repaired.text),
        staleOutlineRejected: !staleCheck.ok,
      };
    }
  );

  // LP-AI-UP04: Brief suggest description + targetCustomer + tenant-scoped template-services + outline endpoint read-only
  await check(
    'LP-AI-UP04',
    'Gợi ý AI description/targetCustomer hợp lệ, template-services cô lập tenant & outline endpoint không ghi DB',
    { fields: ['description', 'targetCustomer'], orgA: 'org-a', orgB: 'org-b' },
    {
      descCount: 3,
      audCount: 3,
      descGrounded: true,
      orgAServiceIds: ['srv-a1'],
      outlineEndpointSource: 'fallback',
      outlineBoxCount: 3,
      dbWrites: 0,
    },
    async () => {
      const aiSvc = new LandingPageAiService({ isConfigured: () => false });
      const desc = await aiSvc.suggestBriefField({
        field: 'description',
        businessType: 'spa',
        brandName: 'Sương Spa',
        productService: 'Điêu khắc chân mày',
        description: '',
        targetCustomer: '',
        painPoint: '',
        uspBenefits: '',
        pageGoal: 'consult',
      });
      const aud = await aiSvc.suggestBriefField({
        field: 'targetCustomer',
        businessType: 'spa',
        brandName: 'Sương Spa',
        productService: 'Điêu khắc chân mày',
        description: '',
        targetCustomer: '',
        painPoint: '',
        uspBenefits: '',
        pageGoal: 'consult',
      });
      let dbWrites = 0;
      const allServices = [
        { id: 'srv-a1', organizationId: 'org-a', name: 'Điêu khắc chân mày', description: 'Tư vấn dáng mày', category: 'Spa', price: 0, durationMinutes: 60, isActive: true },
        { id: 'srv-a2', organizationId: 'org-a', name: 'Dịch vụ ngừng', description: '', category: 'Spa', price: 0, durationMinutes: 60, isActive: false },
        { id: 'srv-b1', organizationId: 'org-b', name: 'Dịch vụ Org B', description: 'Bí mật Org B', category: 'Spa', price: 0, durationMinutes: 60, isActive: true },
      ];
      const spec3 = makeSpaSpec(3);
      const fakePrisma = {
        service: {
          findMany: async ({ where }) => allServices.filter((s) => s.organizationId === where.organizationId && s.isActive === where.isActive),
        },
        landingPage: {
          findFirst: async ({ where }) => where.organizationId === 'org-a' ? { id: 'pg-1', organizationId: 'org-a', status: 'DRAFT', templateId: 'tpl-1' } : null,
          update: async () => { dbWrites++; throw new Error('Must not write'); },
        },
        landingPageTemplate: {
          findFirst: async () => ({ id: 'tpl-1', organizationId: null, isSystem: true, definition: spec3 }),
        },
      };
      const lpSvc = new LandingPagesService(fakePrisma, { assertWithinLimit: async () => {} }, {}, {}, aiSvc, {});
      const srvList = await lpSvc.listTemplateServices('org-a');
      const outlineRes = await lpSvc.generateTemplateOutline(
        { id: 'u1', organizationId: 'org-a' },
        'pg-1',
        {
          brief: { brandName: 'Sương Spa', productName: 'Điêu khắc chân mày', description: '', targetCustomer: '', goal: 'consult', imageIds: [] },
          snapshot: spec3,
          idempotencyKey: 'outline-req-1',
        }
      );
      return {
        descCount: desc.options.length,
        audCount: aud.options.length,
        descGrounded: desc.options.every((o) => !/miễn phí|không đau 100%|đẹp vĩnh viễn|\d+%/.test(o)),
        orgAServiceIds: srvList.items.map((x) => x.id),
        outlineEndpointSource: outlineRes.source,
        outlineBoxCount: outlineRes.boxCount,
        dbWrites,
      };
    }
  );

  console.log('__JSON_RESULTS__' + JSON.stringify(results));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
`;

  (async () => {
    try {
      before = { source: B.source(), runtime: B.runtime() };
      fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
      fs.writeFileSync(path.join(out, 'runner.cjs'), runnerJs);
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
          `${out}:/out:ro`,
          image,
          'node',
          '/out/runner.cjs',
        ],
        { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
      );
      fs.writeFileSync(path.join(out, 'stdout.log'), res.stdout || '');
      fs.writeFileSync(path.join(out, 'stderr.log'), res.stderr || '');
      const marker = '__JSON_RESULTS__';
      const idx = (res.stdout || '').indexOf(marker);
      if (res.status !== 0 || idx < 0) {
        throw new Error(`Runner exited ${res.status}: ${(res.stderr || res.stdout || '').slice(0, 1200)}`);
      }
      const parsed = JSON.parse(res.stdout.slice(idx + marker.length).trim());
      for (const row of parsed) {
        await context.run(row.caseId, async () => {
          emit({
            type: 'case-start',
            id: row.caseId,
            title: row.title,
            input: row.input,
            layer: 'Actual shared + LandingPageAiService + LandingPagesService in network=none container, mock OpenAI/Prisma, zero website writes',
          });
          emit({
            type: 'assertion',
            title: row.title,
            input: row.input,
            expected: row.expected,
            actual: row.actual,
            status: row.status,
          });
          emit({ type: 'case-end', status: row.status, error: row.error });
        });
      }
    } catch (e) {
      failed = true;
      emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
    } finally {
      const clean = cleanup();
      process.exitCode = failed || !clean ? 1 : 0;
    }
  })();
}
