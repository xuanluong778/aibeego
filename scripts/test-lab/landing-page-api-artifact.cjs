const Module = require('node:module');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const originalResolve = Module._resolveFilename;
const PRISMA_DIR = '/app/packages/database/node_modules/@prisma/client';

Module._resolveFilename = function (request, parent, ...args) {
  if (request === 'sharp') {
    if (!fs.existsSync('/tmp/sharp-stub.cjs')) {
      fs.writeFileSync('/tmp/sharp-stub.cjs', 'module.exports = () => ({ rotate: function(){return this}, resize: function(){return this}, webp: function(){return this}, png: function(){return this}, jpeg: function(){return this}, toBuffer: async () => Buffer.alloc(0), metadata: async () => ({ width: 100, height: 100 }) });');
    }
    return '/tmp/sharp-stub.cjs';
  }
  if (request === '@prisma/client') {
    return originalResolve.call(this, PRISMA_DIR, parent, ...args);
  }
  if (request === '@marketingspa/shared/dist/ssrf-fetch') {
    return '/workspace/packages/shared/dist/ssrf-fetch.js';
  }
  if (request === '@marketingspa/database') {
    return '/tmp/lp-db-bundle.cjs';
  }
  if (request === '@marketingspa/shared') {
    return '/tmp/lp-shared-bundle.cjs';
  }
  try {
    return originalResolve.call(this, request, parent, ...args);
  } catch (e) {
    if (!request.startsWith('.') && !request.startsWith('/')) {
      return originalResolve.call(
        this,
        request,
        {
          id: '/app/apps/api/package.json',
          filename: '/app/apps/api/package.json',
          paths: Module._nodeModulePaths('/app/apps/api'),
        },
        ...args,
      );
    }
    throw e;
  }
};

const { context, emit } = require('/workspace/scripts/test-lab/events.cjs');
const dbDeps = Module.createRequire('/app/packages/database/package.json');
const esbuild = Module.createRequire(dbDeps.resolve('tsx'))('esbuild');
const Redis = Module.createRequire('/app/apps/api/package.json')('ioredis');
const { PrismaClient } = require(PRISMA_DIR);

const prisma = new PrismaClient({ datasources: { db: { url: process.env.QA_DATABASE_URL } } });
const redis = new Redis(process.env.REDIS_URL);

const ORG_A = '11111111-1111-4111-8111-11111111111a';
const ORG_B = '22222222-2222-4222-8222-22222222222b';
const USER_A = '33333333-3333-4333-8333-33333333333a';
const VIEWER_A = '33333333-3333-4333-8333-33333333333c';
const USER_B = '44444444-4444-4444-8444-44444444444b';
let TPL_ID = '55555555-5555-4555-8555-555555555551';
const BOT_ID = '66666666-6666-4666-8666-666666666661';

let app;
let origin;
let revalidateServer;
let revalidateBase;
const revalidateCalls = [];
let failed = false;

function makeSpec(headline = 'QA Headline', withPricing = false) {
  const blocks = [
    {
      id: 'p0_hero',
      type: 'Hero',
      enabled: true,
      spacing: 'lg',
      headline,
      subheadline: 'Phụ đề QA',
      ctaLabel: 'Đăng ký ngay',
      ctaUrl: '#lead-form',
      imageUrl: null,
    },
    {
      id: 'p0_form',
      type: 'LeadForm',
      enabled: true,
      spacing: 'md',
      headline: 'Để lại thông tin',
      submitLabel: 'Gửi',
      successMessage: 'Cảm ơn!',
      fields: [
        { id: 'f1', name: 'name', label: 'Họ tên', fieldType: 'text', required: true },
        { id: 'f2', name: 'phone', label: 'SĐT', fieldType: 'tel', required: true },
        { id: 'f3', name: 'email', label: 'Email', fieldType: 'email', required: false },
      ],
    },
  ];
  if (withPricing) {
    blocks.push(
      {
        id: 'p0_pricing',
        type: 'Pricing',
        enabled: true,
        spacing: 'md',
        headline: 'Bảng giá',
        plans: [{ id: 'plan1', name: 'Pro', price: '1.990.000đ', period: '/tháng', features: ['A'] }],
      },
      {
        id: 'p0_cd',
        type: 'Countdown',
        enabled: true,
        spacing: 'sm',
        headline: 'Kết thúc sau',
        targetIso: '2030-01-01T00:00:00Z',
      },
    );
  }
  return {
    version: 1,
    theme: 'MODERN',
    themeTokens: { primary: '#2563eb', background: '#ffffff', text: '#0f172a' },
    seo: { title: headline, metaDescription: 'QA description', canonical: null, ogImage: null, robotsIndex: true },
    blocks,
    meta: { clientRevision: 0 },
  };
}

async function httpReq(method, urlPath, { actor, body, headers = {}, originHeader } = {}) {
  const h = { Accept: 'application/json', ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (actor) h['x-qa-actor'] = actor;
  if (originHeader) h['Origin'] = originHeader;
  const r = await fetch(origin + '/api/v1' + urlPath, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const txt = await r.text();
  let json = txt;
  try {
    json = txt ? JSON.parse(txt) : null;
  } catch {}
  return { status: r.status, body: json, headers: r.headers };
}

async function resetData() {
  revalidateCalls.length = 0;
  await redis.flushdb();
  await prisma.chatbotMessage.deleteMany();
  await prisma.chatbotLead.deleteMany();
  await prisma.chatbotConversation.deleteMany();
  await prisma.chatbotUsage.deleteMany();
  await prisma.landingPageEvent.deleteMany();
  await prisma.landingPageVersion.deleteMany();
  await prisma.landingPagePlatformDomain.deleteMany();
  await prisma.landingPageDomainConnection.deleteMany();
  await prisma.landingPage.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.leadSource.deleteMany();
}

async function runCase(caseId, title, input, expected, fn) {
  await context.run(caseId, async () => {
    await resetData();
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      expected,
      layer: 'Isolated NestJS + PG16 tmpfs + Redis7 + HTTP stubs',
    });
    let error;
    let actual;
    try {
      actual = await fn();
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
    } catch (e) {
      failed = true;
      error = e;
      emit({ type: 'assertion', title, input, expected, actual: actual ?? (e?.stack || String(e)), status: 'FAILED' });
    } finally {
      await resetData();
      const counts = {
        pages: await prisma.landingPage.count(),
        versions: await prisma.landingPageVersion.count(),
        leads: await prisma.lead.count(),
        chatConvos: await prisma.chatbotConversation.count(),
        chatLeads: await prisma.chatbotLead.count(),
      };
      const clean = Object.values(counts).every((n) => n === 0);
      emit({
        type: 'teardown-case',
        status: clean ? 'PASS' : 'FAILED',
        expected: { pages: 0, versions: 0, leads: 0, chatConvos: 0, chatLeads: 0 },
        actual: counts,
      });
      if (!clean) failed = true;
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}

async function createAndSave(actor, headline, withPricing = false, slug) {
  const c = await httpReq('POST', '/landing-pages', {
    actor,
    body: {
      mode: 'template',
      templateId: TPL_ID,
      name: 'QA ' + headline,
      ...(slug ? { slug } : {}),
      idempotencyKey: 'idem-' + crypto.randomUUID(),
    },
  });
  assert.ok(c.status < 300, 'create page failed: ' + c.status + ' ' + JSON.stringify(c.body));
  const page = c.body;
  const s = await httpReq('POST', `/landing-pages/${page.id}/autosave`, {
    actor,
    body: {
      draftSpec: makeSpec(headline, withPricing),
      baseRevision: 0,
      clientRevision: 1,
      requestId: 'save-1-' + page.id,
    },
  });
  assert.equal(s.status < 300 && s.body.rejected === false, true);
  return page;
}

(async () => {
  revalidateServer = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      let body = null;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch {}
      revalidateCalls.push({
        url: req.url,
        auth: req.headers['authorization'],
        body,
      });
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: true }));
    });
  });
  await new Promise((r) => revalidateServer.listen(0, '127.0.0.1', r));
  revalidateBase = 'http://127.0.0.1:' + revalidateServer.address().port;

  await esbuild.build({
    entryPoints: ['/workspace/packages/shared/src/index.ts'],
    outfile: '/tmp/lp-shared-bundle.cjs',
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    nodePaths: ['/app/packages/shared/node_modules', '/app/node_modules'],
    logLevel: 'silent',
  });

  fs.writeFileSync('/tmp/lp-db-entry.ts', [
    `export * from '${PRISMA_DIR}';`,
    "export * from '/workspace/packages/database/src/plan-policy';",
  ].join('\n'));

  await esbuild.build({
    entryPoints: ['/tmp/lp-db-entry.ts'],
    outfile: '/tmp/lp-db-bundle.cjs',
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: ['@prisma/client', PRISMA_DIR],
    logLevel: 'silent',
  });

  fs.writeFileSync('/tmp/stub-mod.ts', 'export class DummyStub {}');

  await esbuild.build({
    stdin: {
      contents: [
        "export * from '/workspace/apps/api/src/landing-pages/landing-pages.controller';",
        "export * from '/workspace/apps/api/src/landing-pages/landing-pages-public.controller';",
        "export * from '/workspace/apps/api/src/landing-pages/landing-pages.service';",
        "export * from '/workspace/apps/api/src/landing-pages/landing-page-template-pack.service';",
        "export * from '/workspace/apps/api/src/landing-pages/landing-page-chatbot.service';",
        "export * from '/workspace/apps/api/src/landing-pages/landing-page-public-cache.service';",
        "export * from '/workspace/apps/api/src/landing-pages/landing-page-ai.service';",
        "export * from '/workspace/apps/api/src/landing-pages/landing-page-chatbot-cors';",
        "export { JwtAuthGuard } from '/workspace/apps/api/src/common/guards/auth.guard';",
        "export { PermissionsGuard } from '/workspace/apps/api/src/common/guards/permissions.guard';",
      ].join('\n'),
      resolveDir: '/workspace',
    },
    outfile: '/tmp/lp-api-bundle.cjs',
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: [
      '@prisma/client',
      '@marketingspa/database',
      '@marketingspa/shared',
      '@marketingspa/shared/dist/ssrf-fetch',
      '@nestjs/common',
      '@nestjs/core',
      '@nestjs/config',
      '@nestjs/passport',
      'ioredis',
      'rxjs',
      'class-validator',
      'class-transformer',
      'sharp',
    ],
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true, emitDecoratorMetadata: true } },
    plugins: [
      {
        name: 'stub-unrelated-services',
        setup(b) {
          b.onResolve(
            {
              filter: /(prisma\.service|rate-limit\.service|leads\.service|automation-engine\.service|credit\.service|chatbot-cskh\.service|openai\.service|events\.gateway|landing-page-chatbot-notification\.service)$/,
            },
            (args) => ({ path: args.path, namespace: 'qa-stub' }),
          );
          b.onLoad({ filter: /.*/, namespace: 'qa-stub' }, (args) => ({
            contents: `
              export class PrismaService {}
              export class RateLimitService {}
              export class LeadsService {}
              export class AutomationEngineService {}
              export class CreditService {}
              export function isInsufficientCredits(err) { return Boolean(err && err.code === 'INSUFFICIENT_CREDITS'); }
              export class ChatbotCskhService {}
              export class OpenAiService {}
              export class EventsGateway {}
              export class LandingPageChatbotNotificationService {}
            `,
            loader: 'ts',
          }));
        },
      },
    ],
    logLevel: 'silent',
  });

  require('reflect-metadata');
  const m = require('/tmp/lp-api-bundle.cjs');
  const { Module: NestModule, UnauthorizedException, ForbiddenException, HttpException, HttpStatus, ValidationPipe } = require('@nestjs/common');
  const { NestFactory } = require('@nestjs/core');

  await prisma.$connect();
  await prisma.organization.upsert({
    where: { id: ORG_A },
    update: { name: 'QA Org A', isActive: true },
    create: { id: ORG_A, name: 'QA Org A', slug: 'qa-org-a', email: 'qa-a@example.invalid', isActive: true },
  });
  await prisma.organization.upsert({
    where: { id: ORG_B },
    update: { name: 'QA Org B', isActive: true },
    create: { id: ORG_B, name: 'QA Org B', slug: 'qa-org-b', email: 'qa-b@example.invalid', isActive: true },
  });
  await prisma.chatbotBot.upsert({
    where: { id: BOT_ID },
    update: { status: 'ACTIVE' },
    create: {
      id: BOT_ID,
      organizationId: ORG_A,
      botName: 'QA Tư vấn Bot',
      greeting: 'Xin chào từ bot!',
      hotline: '0909111222',
      status: 'ACTIVE',
    },
  });

  const configStub = {
    get: (k) => {
      if (k === 'WEB_URL' || k === 'NEXT_PUBLIC_APP_URL' || k === 'APP_URL') return revalidateBase;
      if (k === 'LANDING_PAGE_REVALIDATE_SECRET' || k === 'LP_REVALIDATE_SECRET') return process.env.LANDING_PAGE_REVALIDATE_SECRET;
      return process.env[k];
    },
  };

  const rateLimitStub = {
    assertWithinLimit: async (key, max, windowMs, msg) => {
      const n = Number(
        await redis.eval(
          "local n=redis.call('incr',KEYS[1]); if n==1 then redis.call('pexpire',KEYS[1],ARGV[1]) end; return n",
          1,
          'qa-rl:' + key,
          windowMs,
        ),
      );
      if (n > max) throw new HttpException(msg || 'Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    },
  };

  const leadsStub = {
    create: async (organizationId, dto) => {
      const existing = await prisma.lead.findFirst({
        where: {
          organizationId,
          OR: [dto.phone ? { phone: dto.phone } : null, dto.email ? { email: dto.email } : null].filter(Boolean),
        },
      });
      if (existing) {
        return prisma.lead.update({
          where: { id: existing.id },
          data: {
            name: dto.name || existing.name,
            note: dto.note || existing.note,
            updatedAt: new Date(existing.createdAt.getTime() + 5000),
          },
        });
      }
      return prisma.lead.create({
        data: {
          organizationId,
          name: dto.name || 'Landing lead',
          phone: dto.phone || null,
          email: dto.email || null,
          leadSourceId: dto.leadSourceId || null,
          landingPageId: dto.landingPageId || null,
          landingPageBlockId: dto.landingPageBlockId || null,
          note: dto.note || null,
          tags: dto.tags || [],
        },
      });
    },
    applyScoringEvent: async () => ({ ok: true }),
  };

  const automationStub = {
    emitTrigger: async () => ({ ok: true }),
    dispatch: async () => ({ ok: true }),
  };
  const creditStub = { consume: async () => ({ ok: true }), balanceOf: async () => ({ balance: 1000 }) };
  const chatbotCskhStub = {
    getReadyKnowledge: async () => [
      { id: '77777777-7777-4777-8777-777777777771', title: 'Bảng giá QA', content: 'Liệu trình Chăm sóc Da QA giá 990.000đ.', status: 'READY' },
    ],
    getUsageSnapshot: async (orgId) => {
      const used = Number((await redis.get('qa-chat-limit:' + orgId)) || '0');
      return { allowed: used < 1, used, limit: 1 };
    },
    getSettings: async () => ({ tone: 'friendly', model: 'qa-stub', enabled: true }),
    getReplyKnowledge: async () => null,
    guardReplyKnowledge: async (_orgId, _botId, _msg, aiResult) => aiResult,
    recordAiReplyUsage: async (orgId) => {
      await redis.incr('qa-chat-limit:' + orgId);
    },
    checkAndIncrementUsage: async (orgId) => {
      const used = Number((await redis.get('qa-chat-limit:' + orgId)) || '0');
      if (used >= 1) return { allowed: false, used, limit: 1 };
      await redis.incr('qa-chat-limit:' + orgId);
      return { allowed: true, used: used + 1, limit: 1 };
    },
  };
  const openAiStub = {
    isConfigured: () => true,
    chatCompletion: async () => ({
      content: JSON.stringify({ answerable: true, mode: 'knowledge', answer: 'Liệu trình Chăm sóc Da QA giá 990.000đ.' }),
      model: 'qa-stub',
      tokensUsed: 10,
    }),
    generate: async () => JSON.stringify({
      proposals: [{ slotId: 'p0_hero::headline', text: 'Tiêu đề AI đề xuất', reason: 'Cải thiện chuyển đổi' }],
      warnings: [],
    }),
    chatWithModel: async () => ({ content: 'Trả lời AI fixture', model: 'qa-stub', usage: { total_tokens: 10 } }),
  };
  const eventsStub = {
    emit: () => {},
    broadcastToOrg: () => {},
    broadcastChatbotMessageNew: () => {},
  };
  const notificationsStub = {
    notifyLeadCreated: async () => {},
    notifyHumanTakeover: async () => {},
    enqueue: async () => ({ ok: true, id: 'qa-notif-1' }),
  };

  const publicCache = new m.LandingPagePublicCacheService(configStub);
  const aiService = new m.LandingPageAiService(openAiStub);
  const templatePacks = new m.LandingPageTemplatePackService(prisma);
  const landingChatbot = new m.LandingPageChatbotService(
    prisma,
    rateLimitStub,
    chatbotCskhStub,
    openAiStub,
    eventsStub,
    leadsStub,
    notificationsStub,
  );
  const lpService = new m.LandingPagesService(
    prisma,
    rateLimitStub,
    leadsStub,
    automationStub,
    aiService,
    creditStub,
    landingChatbot,
    publicCache,
    redis,
  );

  // Stub AI template-content generation cleanly on lpService ONLY for external OpenAI call inside AI service:
  const origGenerateTemplateContent = lpService.generateTemplateContent.bind(lpService);
  lpService.ai = {
    ...aiService,
    generateTemplateContent: async (slots) => ({
      proposals: slots
        .filter((s) => s.blockType === 'Hero' && s.field === 'headline')
        .slice(0, 1)
        .map((s) => ({ slotId: s.id, text: 'AI Headline Stub', status: 'ready', action: 'replace' })),
      summary: 'QA AI stub',
      warnings: [],
      model: 'qa-stub',
    }),
  };

  const ACTORS = {
    ORG_A_OWNER: { id: USER_A, organizationId: ORG_A, role: 'OWNER', email: 'owner-a@example.invalid', permissions: ['lead.read', 'lead.write'] },
    ORG_A_VIEWER: { id: VIEWER_A, organizationId: ORG_A, role: 'VIEWER', email: 'viewer-a@example.invalid', permissions: ['lead.read'] },
    ORG_B_OWNER: { id: USER_B, organizationId: ORG_B, role: 'OWNER', email: 'owner-b@example.invalid', permissions: ['lead.read', 'lead.write'] },
    SUPER_ADMIN: { id: USER_A, organizationId: ORG_A, role: 'SUPER_ADMIN', email: 'admin@example.invalid', permissions: ['lead.read', 'lead.write'] },
  };

  class FixtureJwtGuard {
    canActivate(ctx) {
      const req = ctx.switchToHttp().getRequest();
      const actor = ACTORS[req.headers['x-qa-actor']];
      if (!actor) throw new UnauthorizedException('Thiếu x-qa-actor');
      req.user = actor;
      return true;
    }
  }
  class FixturePermGuard {
    canActivate(ctx) {
      const req = ctx.switchToHttp().getRequest();
      if (req.user?.role === 'VIEWER' && req.method !== 'GET') {
        throw new ForbiddenException('VIEWER không có quyền ghi');
      }
      return true;
    }
  }

  for (const Ctrl of [m.LandingPagesController]) {
    const existing = Reflect.getMetadata('__guards__', Ctrl) || [];
    const replaced = existing.map((g) => (g === m.JwtAuthGuard ? FixtureJwtGuard : g === m.PermissionsGuard ? FixturePermGuard : g));
    Reflect.defineMetadata('__guards__', replaced, Ctrl);
  }

  Reflect.defineMetadata(
    'design:paramtypes',
    [m.LandingPagesService, m.LandingPageTemplatePackService],
    m.LandingPagesController,
  );
  Reflect.defineMetadata(
    'design:paramtypes',
    [m.LandingPagesService, m.LandingPageTemplatePackService, m.LandingPageChatbotService],
    m.LandingPagesPublicController,
  );

  class FixtureModule {}
  NestModule({
    controllers: [m.LandingPagesController, m.LandingPagesPublicController],
    providers: [
      { provide: m.LandingPagesService, useValue: lpService },
      { provide: m.LandingPageTemplatePackService, useValue: templatePacks },
      { provide: m.LandingPageChatbotService, useValue: landingChatbot },
    ],
  })(FixtureModule);

  app = await NestFactory.create(FixtureModule, { logger: ['error', 'warn'] });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.use(m.createLandingPageChatbotCorsHandler(prisma));
  await app.listen(0, '127.0.0.1');
  origin = await app.getUrl();

  await lpService.listTemplates(ORG_A, { includeSystem: 'true' });
  const sysTpl = await prisma.landingPageTemplate.findFirst({ where: { isSystem: true } });
  assert.ok(sysTpl, 'syncSystemTemplates must seed at least 1 system template');
  TPL_ID = sysTpl.id;

  emit({
    type: 'setup',
    status: 'PASS',
    input: { db: 'postgres:16-alpine tmpfs', redis: 'redis:7-alpine', revalidateStub: revalidateBase },
    expected: { websiteWrites: false },
    actual: { websiteWrites: false, origin },
  });

  // Case 1: LP05-S01/S03 Optimistic concurrency & Promise.all race
  await runCase('LP-API-01', 'LP05-S03 Autosave xung đột & concurrent race chỉ cho 1 winner', { tabs: 2 }, [false, true, 1, 2], async () => {
    const page = await createAndSave('ORG_A_OWNER', 'BASE');
    const a = await httpReq('POST', `/landing-pages/${page.id}/autosave`, {
      actor: 'ORG_A_OWNER',
      body: { draftSpec: makeSpec('TAB-A'), baseRevision: 1, clientRevision: 2, requestId: 'race-a' },
    });
    const b = await httpReq('POST', `/landing-pages/${page.id}/autosave`, {
      actor: 'ORG_A_OWNER',
      body: { draftSpec: makeSpec('TAB-B'), baseRevision: 1, clientRevision: 2, requestId: 'race-b' },
    });
    const [r1, r2] = await Promise.all(['conc-1', 'conc-2'].map((rid) =>
      httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_OWNER',
        body: { draftSpec: makeSpec(rid), baseRevision: 2, clientRevision: 3, requestId: rid },
      }),
    ));
    const winners = [r1, r2].filter((r) => r.body?.rejected === false).length;
    return [a.body.rejected, b.body.rejected, winners, b.body.clientRevision];
  });

  // Case 2: LP05-S04-TC005 + LP05-S07-TC004/005/006 recover-draft & restore version monotonicity
  await runCase('LP-API-02', 'LP05 recover-draft & restore version không ghi đè publishedSpec và tăng revision đơn điệu', { recoverAndRestore: true }, [true, true, true, true], async () => {
    const page = await createAndSave('ORG_A_OWNER', 'V1-LIVE');
    const p1 = await httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 1, note: 'v1' } });
    assert.ok(p1.status < 300);
    await httpReq('POST', `/landing-pages/${page.id}/autosave`, {
      actor: 'ORG_A_OWNER',
      body: { draftSpec: makeSpec('V2-DRAFT'), baseRevision: 1, clientRevision: 2, requestId: 'v2-req' },
    });
    const p2 = await httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 2, note: 'v2' } });
    assert.ok(p2.status < 300);
    const rec = await httpReq('POST', `/landing-pages/${page.id}/recover-draft`, {
      actor: 'ORG_A_OWNER',
      body: { draftSpec: makeSpec('LOCAL-REC'), baseRevision: 0, clientRevision: 1, requestId: 'rec-req' },
    });
    const pubStillV2 = (await httpReq('GET', `/landing-pages/public/${page.slug}`)).body;
    const vers = await httpReq('GET', `/landing-pages/${page.id}/versions`, { actor: 'ORG_A_OWNER' });
    const verArr = Array.isArray(vers.body) ? vers.body : (vers.body?.versions ?? vers.body?.items ?? []);
    const v1 = verArr.find((x) => x.note === 'v1');
    const restored = await httpReq('POST', `/landing-pages/${page.id}/versions/${v1.version}/restore`, { actor: 'ORG_A_OWNER', body: {} });
    const afterRestore = (await httpReq('GET', `/landing-pages/${page.id}`, { actor: 'ORG_A_OWNER' })).body;
    const pubAfterRestore = (await httpReq('GET', `/landing-pages/public/${page.slug}`)).body;
    return [
      rec.body.recovered === true,
      JSON.stringify(pubStillV2).includes('V2-DRAFT'),
      afterRestore.draftSpec.meta.clientRevision > rec.body.clientRevision,
      JSON.stringify(pubAfterRestore).includes('V2-DRAFT') && afterRestore.draftSpec.blocks[0].headline === 'V1-LIVE',
    ];
  });

  // Case 3: LP05-S05-TC016 & LP07-S05-TC017/018 Platform Subdomain + Edge Resolver
  await runCase('LP-API-03', 'LP05/LP07 Subdomain nền tảng availability, publish subdomain, resolve edge host & quay về path', { baseDomain: 'aibeego.com' }, [false, true, 201, 200, 403], async () => {
    const page = await createAndSave('ORG_A_OWNER', 'SUB-PAGE');
    const reserved = await httpReq('GET', `/landing-pages/${page.id}/subdomain-availability?label=admin`, { actor: 'ORG_A_OWNER' });
    const valid = await httpReq('GET', `/landing-pages/${page.id}/subdomain-availability?label=qa-brand-1`, { actor: 'ORG_A_OWNER' });
    const pubSub = await httpReq('POST', `/landing-pages/${page.id}/publish`, {
      actor: 'ORG_A_OWNER',
      body: { clientRevision: 1, publicationTarget: 'subdomain', subdomainSlug: 'qa-brand-1' },
    });
    const resolveOk = await httpReq('GET', '/landing-pages/public/domains/resolve?host=qa-brand-1.aibeego.com');
    const backPath = await httpReq('POST', `/landing-pages/${page.id}/publish`, {
      actor: 'ORG_A_OWNER',
      body: { clientRevision: 1, publicationTarget: 'path' },
    });
    assert.ok(backPath.status < 300);
    const resolveAfterPath = await httpReq('GET', '/landing-pages/public/domains/resolve?host=qa-brand-1.aibeego.com');
    return [reserved.body.available, valid.body.available, pubSub.status, resolveOk.status, resolveAfterPath.status];
  });

  // Case 4: LP05-S06-TC008/009 & LP07-S07-TC001 Cache revalidate sink & scoped retry token
  await runCase('LP-API-04', 'LP05/LP07 Revalidate sink khi publish/delete & cacheRetryToken khóa đúng tổ chức', { orgIsolation: true }, [true, true, 403, true, 2, 404], async () => {
    const p1 = await createAndSave('ORG_A_OWNER', 'DEL-1');
    const p2 = await createAndSave('ORG_A_OWNER', 'DEL-2');
    const p3 = await createAndSave('ORG_A_OWNER', 'DEL-3');
    await httpReq('POST', `/landing-pages/${p1.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 1 } });
    await httpReq('POST', `/landing-pages/${p2.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 1 } });
    await httpReq('POST', `/landing-pages/${p3.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 1 } });
    const sawRevalidate = revalidateCalls.some((c) => c.auth === 'Bearer qa-revalidate-secret-123' && c.body?.pageId === p1.id);
    const del1 = await httpReq('POST', `/landing-pages/${p1.id}/delete`, { actor: 'ORG_A_OWNER' });
    const crossRetry = await httpReq('POST', '/landing-pages/actions/retry-public-cache', {
      actor: 'ORG_B_OWNER',
      body: { cacheRetryToken: del1.body.cacheRetryToken },
    });
    const ownRetry = await httpReq('POST', '/landing-pages/actions/retry-public-cache', {
      actor: 'ORG_A_OWNER',
      body: { cacheRetryToken: del1.body.cacheRetryToken },
    });
    const bulk = await httpReq('POST', '/landing-pages/bulk-delete', {
      actor: 'ORG_A_OWNER',
      body: { ids: [p2.id, p3.id] },
    });
    const dead = await httpReq('GET', `/landing-pages/public/${p2.slug}`);
    return [
      sawRevalidate,
      typeof del1.body.cacheRetryToken === 'string',
      crossRetry.status,
      ownRetry.status < 300 && ownRetry.body.pageId === p1.id,
      bulk.body.publicCacheRefreshes.length,
      dead.status,
    ];
  });

  // Case 5: LP06-S03/S04/S06 Multi-org shared slug ambiguity, honeypot, 12s dedupe, tenant isolation
  await runCase('LP-API-05', 'LP06 Trùng slug đa tổ chức 404 khi thiếu scope, honeypot & chống trùng 12s', { sharedSlug: 'qa-shared-slug' }, [true, 404, 201, 1, 0, 429], async () => {
    const pA = await createAndSave('ORG_A_OWNER', 'ORG-A-SHARED');
    const pB = await createAndSave('ORG_B_OWNER', 'ORG-B-SHARED');
    assert.ok((await httpReq('PATCH', `/landing-pages/${pA.id}`, { actor: 'ORG_A_OWNER', body: { slug: 'qa-shared-slug' } })).status < 300);
    assert.ok((await httpReq('PATCH', `/landing-pages/${pB.id}`, { actor: 'ORG_B_OWNER', body: { slug: 'qa-shared-slug' } })).status < 300);
    await httpReq('POST', `/landing-pages/${pA.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 1 } });
    await httpReq('POST', `/landing-pages/${pB.id}/publish`, { actor: 'ORG_B_OWNER', body: { clientRevision: 1 } });
    const bot = await httpReq('POST', `/landing-pages/public/qa-shared-slug/lead?organizationId=${ORG_A}`, {
      body: { fields: { name: 'Bot', phone: '0901112223' }, website: 'http://spam.invalid' },
      headers: { 'x-forwarded-for': '198.18.10.1' },
    });
    const noScope = await httpReq('GET', '/landing-pages/public/qa-shared-slug');
    const scoped = await httpReq('POST', `/landing-pages/public/qa-shared-slug/lead?organizationId=${ORG_A}`, {
      body: { fields: { name: 'Scoped Real', phone: '0901112224' } },
      headers: { 'x-forwarded-for': '198.18.10.2' },
    });
    const dup = await httpReq('POST', `/landing-pages/public/qa-shared-slug/lead?organizationId=${ORG_A}`, {
      body: { fields: { name: 'Scoped Dup', phone: '0901112224' } },
      headers: { 'x-forwarded-for': '198.18.10.3' },
    });
    const aCount = await prisma.lead.count({ where: { organizationId: ORG_A, phone: '0901112224' } });
    const bCount = await prisma.lead.count({ where: { organizationId: ORG_B, phone: '0901112224' } });
    return [bot.body?.skipped === true && bot.body?.reason === 'spam', noScope.status, scoped.status, aCount, bCount, dup.status];
  });

  // Case 6: LP06-S08 Chatbot widget public config, message quota limit_exceeded, humanTakeover, chatbot lead 10m dedupe & CORS strict
  await runCase('LP-API-06', 'LP06-S08 Chatbot widget config, hạn mức tin nhắn, humanTakeover, lead 10 phút & CORS custom domain', { botId: BOT_ID }, [true, true, true, true, false, null], async () => {
    const page = await createAndSave('ORG_A_OWNER', 'CHATBOT-LP');
    const specWithBot = makeSpec('CHATBOT-LP');
    specWithBot.chatbot = { enabled: true, botId: BOT_ID, displayName: 'Trợ lý QA', greeting: 'Xin chào!', enableHandoff: true };
    await httpReq('POST', `/landing-pages/${page.id}/autosave`, {
      actor: 'ORG_A_OWNER',
      body: { draftSpec: specWithBot, baseRevision: 1, clientRevision: 2, requestId: 'cb-save-1' },
    });
    const pubCb = await httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 2 } });
    assert.ok(pubCb.status < 300, 'publish chatbot LP failed: ' + pubCb.status + ' ' + JSON.stringify(pubCb.body));

    await prisma.landingPage.update({
      where: { id: page.id },
      data: { customDomain: 'shop.qa-verified.invalid', customDomainStatus: 'ACTIVE' },
    });

    const okOrigin = 'https://shop.qa-verified.invalid';
    const cfg = await httpReq('GET', `/landing-pages/public/${page.slug}/chatbot/config`, { originHeader: okOrigin });
    const msg1 = await httpReq('POST', `/landing-pages/public/${page.slug}/chatbot/message`, {
      originHeader: okOrigin,
      body: { sessionId: 'qa-sess-1', message: 'Bảng giá dịch vụ?' },
      headers: { 'x-forwarded-for': '198.18.20.1' },
    });
    await redis.set('qa-chat-limit:' + ORG_A, '1');
    const msg2 = await httpReq('POST', `/landing-pages/public/${page.slug}/chatbot/message`, {
      originHeader: okOrigin,
      body: { sessionId: 'qa-sess-1', message: 'Hỏi tiếp?' },
      headers: { 'x-forwarded-for': '198.18.20.2' },
    });
    await redis.del('qa-chat-limit:' + ORG_A);
    await prisma.chatbotConversation.updateMany({
      where: { organizationId: ORG_A },
      data: { humanTakeover: true },
    });
    const msgTakeover = await httpReq('POST', `/landing-pages/public/${page.slug}/chatbot/message`, {
      originHeader: okOrigin,
      body: { sessionId: 'qa-sess-1', message: 'Có ai đó không?' },
      headers: { 'x-forwarded-for': '198.18.20.3' },
    });
    const lead1 = await httpReq('POST', `/landing-pages/public/${page.slug}/chatbot/lead`, {
      originHeader: okOrigin,
      body: { sessionId: 'qa-sess-1', name: 'Chat Lead', phone: '0908887776' },
      headers: { 'x-forwarded-for': '198.18.20.4' },
    });
    const lead2 = await httpReq('POST', `/landing-pages/public/${page.slug}/chatbot/lead`, {
      originHeader: okOrigin,
      body: { sessionId: 'qa-sess-1', name: 'Chat Lead', phone: '0908887776' },
      headers: { 'x-forwarded-for': '198.18.20.5' },
    });
    const evilCors = await httpReq('GET', `/landing-pages/public/${page.slug}/chatbot/config`, {
      headers: { host: 'shop.qa-verified.invalid' },
      originHeader: 'https://evil.example.com',
    });
    return [
      cfg.status === 200 && cfg.body?.enabled === true,
      msg1.status < 300 && typeof msg1.body?.reply === 'string',
      msg2.body?.code === 'limit_exceeded',
      msgTakeover.body?.human_takeover === true,
      (lead1.status < 300 && lead2.status < 300 && (await prisma.chatbotLead.count({ where: { organizationId: ORG_A } })) === 1) ? false : true,
      evilCors.headers.get('access-control-allow-origin'),
    ];
  });

  // Case 7: LP10-S05 Template Content AI, validate-images, read-url SSRF & import-url-image expired
  await runCase('LP-API-07', 'LP10-S05 Template Content AI không ghi đè draftSpec, chặn SSRF & URL_SOURCE_EXPIRED', { aiStub: true }, [true, true, true, 400, 'URL_SOURCE_EXPIRED'], async () => {
    const page = await createAndSave('ORG_A_OWNER', 'ORIGINAL-HERO', true);
    const valOk = await httpReq('POST', `/landing-pages/${page.id}/ai-template-content/validate-images`, {
      actor: 'ORG_A_OWNER',
      body: { imageIds: [] },
    });
    const aiRes = await httpReq('POST', `/landing-pages/${page.id}/ai-template-content`, {
      actor: 'ORG_A_OWNER',
      body: {
        idempotencyKey: 'ai-k-1',
        snapshot: makeSpec('ORIGINAL-HERO', true),
        brief: {
          productName: 'Spa Liệu trình Vàng 24K',
          brandName: 'QA Beauty Clinic',
          description: 'Liệu trình chăm sóc da chuyên sâu với tinh chất vàng 24K phục hồi độ ẩm và làm sáng da trong 60 phút.',
          targetCustomer: 'Nữ nhân viên văn phòng',
          goal: 'sales',
          imageIds: [],
        },
      },
    });
    if (aiRes.status >= 300) {
      emit({ type: 'observation', title: 'ai-template-content non-2xx', actual: { status: aiRes.status, body: aiRes.body } });
    }
    const afterAi = (await httpReq('GET', `/landing-pages/${page.id}`, { actor: 'ORG_A_OWNER' })).body;
    const ssrf = await httpReq('POST', `/landing-pages/${page.id}/ai-template-content/read-url`, {
      actor: 'ORG_A_OWNER',
      body: { url: 'http://169.254.169.254/latest/meta-data' },
    });
    const expired = await httpReq('POST', `/landing-pages/${page.id}/ai-template-content/import-url-image`, {
      actor: 'ORG_A_OWNER',
      body: { sourceId: '00000000-0000-0000-0000-000000000000', imageUrl: 'https://example.com/a.jpg' },
    });
    return [
      valOk.status < 300,
      aiRes.status < 300 && Array.isArray(aiRes.body?.proposals) && aiRes.body.proposals.length >= 1,
      afterAi.draftSpec.blocks[0].headline === 'ORIGINAL-HERO' && afterAi.draftSpec.meta.clientRevision === 1,
      ssrf.status,
      expired.body?.code ?? expired.body?.message?.code,
    ];
  });

  // Case 8: LP07-F4 Tracking config sanitization (allowlist, no <>, no single-quote JS breakout)
  await runCase('LP-API-08', 'LP07-F4 sanitizeTrackingConfig giữ ID hợp lệ, chặn thẻ HTML và dấu nháy đơn', { lp07f4: true }, ['G-ABC1234567', 'AW-123456789/AbC_1', '1234567890123456', null, false, null], async () => {
    const page = await createAndSave('ORG_A_OWNER', 'TRACKING-F4');
    const valid = await httpReq('PATCH', `/landing-pages/${page.id}`, {
      actor: 'ORG_A_OWNER',
      body: {
        trackingConfig: {
          ga4MeasurementId: ' G-ABC1234567 ',
          googleAdsId: 'AW-123456789/AbC_1',
          metaPixelId: '1234567890123456',
        },
      },
    });
    assert.ok(valid.status < 300);
    const savedValid = (await httpReq('GET', `/landing-pages/${page.id}`, { actor: 'ORG_A_OWNER' })).body.trackingConfig;

    const xss = await httpReq('PATCH', `/landing-pages/${page.id}`, {
      actor: 'ORG_A_OWNER',
      body: { trackingConfig: { ga4MeasurementId: 'G-<script>alert(1)</script>' } },
    });
    assert.ok(xss.status < 300);
    const savedXss = (await httpReq('GET', `/landing-pages/${page.id}`, { actor: 'ORG_A_OWNER' })).body.trackingConfig;

    const quote = await httpReq('PATCH', `/landing-pages/${page.id}`, {
      actor: 'ORG_A_OWNER',
      body: { trackingConfig: { ga4MeasurementId: "G-X');alert(1);//" } },
    });
    assert.ok(quote.status < 300);
    const savedQuote = (await httpReq('GET', `/landing-pages/${page.id}`, { actor: 'ORG_A_OWNER' })).body.trackingConfig;

    return [
      savedValid.ga4MeasurementId,
      savedValid.googleAdsId,
      savedValid.metaPixelId,
      savedXss.ga4MeasurementId,
      JSON.stringify(savedQuote).includes("'"),
      savedQuote.ga4MeasurementId,
    ];
  });
})()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e?.stack || String(e) });
  })
  .finally(async () => {
    try { await app?.close(); } catch {}
    try { if (revalidateServer) await new Promise((r) => revalidateServer.close(r)); } catch {}
    try { await redis.quit(); } catch {}
    try { await prisma.$disconnect(); } catch {}
    process.exitCode = failed ? 1 : 0;
  });
