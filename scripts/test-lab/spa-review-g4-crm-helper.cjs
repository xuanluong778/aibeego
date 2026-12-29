const fs = require('node:fs');
const Module = require('node:module');

const PRISMA_DIR = '/app/packages/database/node_modules/@prisma/client';

module.exports = async function createG4CrmHarness(h) {
  const esbuild = Module.createRequire(Module.createRequire('/app/packages/database/package.json').resolve('tsx'))('esbuild');

  fs.writeFileSync(
    '/tmp/g4-db-entry.ts',
    `export * from '${PRISMA_DIR}';\nexport * from '/workspace/packages/database/src/customer-360-ingress';\nexport * from '/workspace/packages/database/src/customer-normalize.util';\nexport * from '/workspace/packages/database/src/customer-source.util';\nexport * from '/workspace/packages/database/src/plan-policy';\nexport { PrismaClient } from '${PRISMA_DIR}';`,
  );
  await esbuild.build({
    entryPoints: ['/tmp/g4-db-entry.ts'],
    outfile: '/tmp/g4-db-bundle.cjs',
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: ['@prisma/client', PRISMA_DIR],
    logLevel: 'silent',
  });

  await esbuild.build({
    stdin: {
      contents: [
        "export { LeadsController } from '/workspace/apps/api/src/leads/leads.controller';",
        "export { LeadsService } from '/workspace/apps/api/src/leads/leads.service';",
        "export { PipelineService } from '/workspace/apps/api/src/crm/pipeline.service';",
        "export { LeadAssignmentService } from '/workspace/apps/api/src/crm/lead-assignment.service';",
        "export { AttributionService } from '/workspace/apps/api/src/attribution/attribution.service';",
        "export { TenantOwnershipService } from '/workspace/apps/api/src/common/services/tenant-ownership.service';",
        "export { JwtAuthGuard } from '/workspace/apps/api/src/common/guards/auth.guard';",
        "export { PermissionsGuard } from '/workspace/apps/api/src/common/guards/permissions.guard';",
        "export { TenantGuard } from '/workspace/apps/api/src/common/guards/tenant.guard';",
      ].join('\n'),
      resolveDir: '/workspace',
    },
    outfile: '/tmp/g4-crm-bundle.cjs',
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: [
      '@prisma/client',
      '@marketingspa/shared',
      '@nestjs/common',
      '@nestjs/core',
      '@nestjs/passport',
      'class-validator',
      'class-transformer',
      'rxjs',
    ],
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true, emitDecoratorMetadata: true } },
    plugins: [
      {
        name: 'g4-crm-deps',
        setup(b) {
          b.onResolve({ filter: /^@marketingspa\/database$/ }, () => ({
            path: '/tmp/g4-db-bundle.cjs',
            external: true,
          }));
          b.onResolve(
            {
              filter:
                /(prisma\.service|events\.gateway|audit\.service|attribution-hooks\.service|automation-engine\.service|lead-scoring\.service|customer-journey\.service|funnel-canvas-runtime\.service|customers\.service|funnel-analytics\.service|tenant-kpi-cache\.service)$/,
            },
            (args) => ({ path: args.path, namespace: 'g4-crm-stub' }),
          );
          b.onLoad({ filter: /.*/, namespace: 'g4-crm-stub' }, () => ({
            contents: `
              export class PrismaService {}
              export class EventsGateway {}
              export class AuditService {}
              export class AttributionHooksService {}
              export class AutomationEngineService {}
              export class LeadScoringService {}
              export class CustomerJourneyService {}
              export class FunnelCanvasRuntimeService {}
              export class CustomersService {}
              export class FunnelAnalyticsService {}
              export class TenantKpiCacheService {}
            `,
            loader: 'ts',
          }));
        },
      },
    ],
    logLevel: 'silent',
  });

  const m = require('/tmp/g4-crm-bundle.cjs');
  const { Module: NestModule, UnauthorizedException, ForbiddenException, ValidationPipe } = require('@nestjs/common');
  const { NestFactory, Reflector } = require('@nestjs/core');

  const providerCalls = [];
  const auditLogs = [];

  const tenant = new m.TenantOwnershipService(h.prisma);
  const pipeline = new m.PipelineService(h.prisma);
  const assignment = new m.LeadAssignmentService(h.prisma);
  const attribution = new m.AttributionService(h.prisma, tenant);
  const eventsStub = { broadcastLeadNew() {}, broadcastLeadUpdated() {} };
  const auditStub = { log: async (entry) => { auditLogs.push(entry); } };
  const attrHooksStub = {
    onLeadCreated: async (orgId, lead, attr) => {
      if (attr) await attribution.upsertLeadAttribution(orgId, lead.id, attr);
    },
  };
  const automationStub = {
    dispatch: async (orgId, trigger, payload) => {
      providerCalls.push({ kind: 'automation', orgId, trigger, payload });
    },
  };
  const scoringStub = { applyEvent: async () => {} };
  const journeyStub = { recordJourneyStep: async () => {} };
  const canvasRuntimeStub = { onLeadCreated: async () => {} };
  const customersStub = {
    create: async (organizationId, dto) => {
      const existing = await h.prisma.customer.findFirst({
        where: {
          organizationId,
          OR: [dto.phone ? { phone: dto.phone } : null, dto.email ? { email: dto.email } : null].filter(Boolean),
        },
      });
      if (existing) return existing;
      return h.prisma.customer.create({
        data: {
          organizationId,
          name: dto.name || 'Khách QA',
          phone: dto.phone || null,
          email: dto.email || null,
          source: dto.source || 'WEBSITE_FORM',
          tags: dto.tags || [],
        },
      });
    },
  };

  const leadsService = new m.LeadsService(
    h.prisma,
    eventsStub,
    auditStub,
    tenant,
    attribution,
    attrHooksStub,
    pipeline,
    assignment,
    automationStub,
    scoringStub,
    journeyStub,
    canvasRuntimeStub,
    customersStub,
    { bump: async () => {}, getJson: async () => null, setJson: async () => {} },
  );

  // Hook into LandingPagesService's injected leadsStub so /public/:slug/lead executes real LeadsService
  h.leadsStub.create = async (orgId, dto, userId) => {
    h.leadsBoundaryCalls.push(structuredClone([orgId, dto]));
    return leadsService.create(orgId, dto, userId);
  };
  h.leadsStub.applyScoringEvent = async () => {};

  const ORG_C = 'cccccccc-3333-4333-8333-33333333333c';

  class CrmJwtGuard {
    canActivate(ctx) {
      const req = ctx.switchToHttp().getRequest();
      const k = req.headers['x-qa-actor'];
      if (!k || !h.ACTORS[k]) throw new UnauthorizedException('QA auth required');
      req.user = h.ACTORS[k];
      return true;
    }
  }
  class CrmTenantGuard {
    canActivate(ctx) {
      const req = ctx.switchToHttp().getRequest();
      if (!req.user?.organizationId) throw new ForbiddenException('Missing org');
      return true;
    }
  }
  class CrmPermGuard {
    canActivate(ctx) {
      return new m.PermissionsGuard(new Reflector()).canActivate(ctx);
    }
  }

  const existingGuards = Reflect.getMetadata('__guards__', m.LeadsController) || [];
  Reflect.defineMetadata(
    '__guards__',
    existingGuards.map((g) =>
      g === m.JwtAuthGuard ? CrmJwtGuard : g === m.TenantGuard ? CrmTenantGuard : g === m.PermissionsGuard ? CrmPermGuard : g,
    ),
    m.LeadsController,
  );
  class FunnelAnalyticsStub {}
  class CustomerJourneyStub {}

  Reflect.defineMetadata(
    'design:paramtypes',
    [m.LeadsService, FunnelAnalyticsStub, CustomerJourneyStub],
    m.LeadsController,
  );

  class RealCrmModule {}
  NestModule({
    controllers: [m.LeadsController],
    providers: [
      { provide: m.LeadsService, useValue: leadsService },
      { provide: FunnelAnalyticsStub, useValue: {} },
      { provide: CustomerJourneyStub, useValue: journeyStub },
    ],
  })(RealCrmModule);

  const crmApp = await NestFactory.create(RealCrmModule, { logger: ['error', 'warn'] });
  crmApp.setGlobalPrefix('api/v1');
  crmApp.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await crmApp.listen(0, '127.0.0.1');
  const crmOrigin = await crmApp.getUrl();

  async function crmReq(method, urlPath, { actor, body } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (actor) headers['x-qa-actor'] = actor;
    const res = await fetch(crmOrigin + '/api/v1' + urlPath, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const txt = await res.text();
    let json = txt;
    try { json = txt ? JSON.parse(txt) : null; } catch {}
    return { status: res.status, body: json };
  }

  async function resetCrm() {
    providerCalls.length = 0;
    auditLogs.length = 0;
    await h.prisma.leadActivity.deleteMany();
    await h.prisma.leadAttribution.deleteMany();
    await h.prisma.appointment.deleteMany();
    await h.prisma.lead.deleteMany();
    await h.prisma.leadSource.deleteMany();
    await h.prisma.leadAssignmentRule.deleteMany();
    await h.prisma.customer.deleteMany();
    await h.prisma.funnelStage.deleteMany();
    await h.prisma.funnelPipeline.deleteMany();
    await h.prisma.employee.deleteMany();
    await h.prisma.organization.deleteMany({ where: { id: ORG_C } });
  }

  return {
    ORG_C,
    leadsService,
    pipeline,
    assignment,
    providerCalls,
    auditLogs,
    crmOrigin,
    crmApp,
    crmReq,
    resetCrm,
    close: async () => { await crmApp.close(); },
  };
};
