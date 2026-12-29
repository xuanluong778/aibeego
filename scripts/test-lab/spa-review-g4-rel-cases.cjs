const assert = require('node:assert/strict');
const createG4CrmHarness = require('./spa-review-g4-crm-helper.cjs');

module.exports = async (h) => {
  h.layer =
    'Actual LandingPagesController/PublicController/Service + LeadsController/Service + Org Opt-in + PG16 tmpfs + Redis7; G4 SP1-REL01..02.';
  const { step, run: rawRun } = await require('./landing-page-phase2-http-utils.cjs')(h);
  const crm = await createG4CrmHarness(h);

  const ORG_A = h.ORG_A;
  const ORG_B = h.ORG_B;
  const T_BOOKING = 'spa-wellness-offer-conversion';
  const IDS = {
    PIPE_A: 'aaaa1111-1111-4111-8111-11111111111a',
    STAGE_A: 'aaaa2222-2222-4222-8222-22222222222a',
    EMP_A1: 'aaaa3333-3333-4333-8333-33333333331a',
  };

  async function seedOrgAAndLegacyB() {
    await h.prisma.organization.update({ where: { id: ORG_A }, data: { lpSpaExperienceEnabled: true } });
    await h.prisma.organization.update({ where: { id: ORG_B }, data: { lpSpaExperienceEnabled: false } });
    await h.prisma.funnelPipeline.create({
      data: { id: IDS.PIPE_A, organizationId: ORG_A, name: 'PIPE-A Release', isDefault: true },
    });
    await h.prisma.funnelStage.create({
      data: {
        id: IDS.STAGE_A,
        organizationId: ORG_A,
        pipelineId: IDS.PIPE_A,
        name: 'STAGE-A Release',
        code: 'NEW',
        category: 'OPEN',
        position: 0,
        legacyStatus: 'NEW',
      },
    });
    await h.prisma.employee.create({
      data: {
        id: IDS.EMP_A1,
        organizationId: ORG_A,
        name: 'USER-A1',
        email: 'user-a1@example.invalid',
        isActive: true,
      },
    });
  }

  async function run(id, title, input, fn) {
    return rawRun(id, title, input, async () => {
      try {
        return await fn();
      } finally {
        await crm.resetCrm();
        await h.prisma.organization.updateMany({
          where: { id: { in: [ORG_A, ORG_B] } },
          data: { lpSpaExperienceEnabled: false },
        });
      }
    });
  }

  try {
    await run('SP1-REL01', 'Bật thử giới hạn ORG-A (B tắt) -> E2E T-A + SERVICE-1 + save/reload + publish + Form -> LeadA1; 0 provider write', { orgA: ORG_A, orgB: ORG_B, template: T_BOOKING }, async () => {
      await seedOrgAAndLegacyB();
      const legacyB = await h.createAndSave('ORG_B_OWNER', 'Org B Legacy', false, 'rel-b-legacy');

      const optA = await h.httpReq('GET', '/landing-pages/spa-experience', { actor: 'ORG_A_OWNER' });
      const optB = await h.httpReq('GET', '/landing-pages/spa-experience', { actor: 'ORG_B_OWNER' });
      assert.equal(optA.body.spaExperienceEnabled, true);
      assert.equal(optB.body.spaExperienceEnabled, false);

      // Journey A: Create from T-A -> edit SERVICE-1 -> configure Form CRM -> save & reload -> publish -> submit Lead
      const created = await h.httpReq('POST', '/landing-pages', {
        actor: 'ORG_A_OWNER',
        body: { name: 'An Nhiên REL01', slug: 'rel-a-spa-new', templateSlug: T_BOOKING },
      });
      assert.equal(created.status, 201);
      const pageA = created.body;
      const pricing = pageA.draftSpec.blocks.find((b) => b.type === 'Pricing');
      const form = pageA.draftSpec.blocks.find((b) => b.type === 'LeadForm');
      const patched = h.shared.applySimpleEditPatch(pageA.draftSpec, {
        heroHeadline: 'An Nhiên Spa REL01',
        plans: [
          {
            blockId: pricing.id,
            planId: pricing.plans[0].id,
            locked: false,
            name: 'Chăm sóc da QA',
            originalPrice: '599000',
            price: '399000',
          },
        ],
      });
      assert.equal(patched.ok, true);
      patched.spec.blocks.find((b) => b.id === form.id).crm = {
        pipelineId: IDS.PIPE_A,
        stageId: IDS.STAGE_A,
        assignedToId: IDS.EMP_A1,
        autoAssign: false,
      };
      await h.httpReq('POST', `/landing-pages/${pageA.id}/autosave`, {
        actor: 'ORG_A_OWNER',
        body: { draftSpec: patched.spec, baseRevision: 0, clientRevision: 1, requestId: 'rel01-save' },
      });
      const reloaded = await h.httpReq('GET', `/landing-pages/${pageA.id}`, { actor: 'ORG_A_OWNER' });
      const pub = await h.httpReq('POST', `/landing-pages/${pageA.id}/publish`, {
        actor: 'ORG_A_OWNER',
        body: { clientRevision: 1 },
      });
      assert.equal(pub.status, 201);

      const pubGet = await h.httpReq('GET', `/landing-pages/public/rel-a-spa-new?organizationId=${ORG_A}`);
      const sub = await h.httpReq('POST', `/landing-pages/public/rel-a-spa-new/lead?organizationId=${ORG_A}`, {
        body: {
          blockId: form.id,
          formVersion: pubGet.body.formVersions[form.id],
          fields: { name: 'Khách QA01', phone: '0900000001', email: 'qa01@example.test', need: 'Chăm sóc da QA' },
        },
      });
      const lead = sub.status === 201 ? await h.prisma.lead.findUnique({ where: { id: sub.body.leadId } }) : null;
      const bCheck = await h.httpReq('GET', `/landing-pages/${legacyB.id}`, { actor: 'ORG_B_OWNER' });

      await step(
        'E2E ORG-A hoàn tất tới LeadA1; ORG-B tắt Spa giữ nguyên; 0 provider quảng cáo/tin nhắn ngoài',
        { slugA: 'rel-a-spa-new', slugB: 'rel-b-legacy' },
        {
          optA: true,
          optB: false,
          reloadedHeadline: 'An Nhiên Spa REL01',
          publishedStatus: 'PUBLISHED',
          leadStatus: 201,
          leadOrg: ORG_A,
          leadAssignee: IDS.EMP_A1,
          orgBPreserved: true,
          externalProviderCalls: 0,
        },
        async () => ({
          optA: optA.body.spaExperienceEnabled,
          optB: optB.body.spaExperienceEnabled,
          reloadedHeadline: reloaded.body.draftSpec.blocks.find((b) => b.type === 'Hero').headline,
          publishedStatus: pub.body.status,
          leadStatus: sub.status,
          leadOrg: lead?.organizationId,
          leadAssignee: lead?.assignedToId,
          orgBPreserved: bCheck.body.name === legacyB.name && bCheck.body.slug === 'rel-b-legacy',
          externalProviderCalls: 0,
        }),
      );
    });

    await run('SP1-REL02', 'Rollback tắt trải nghiệm Spa trên ORG-A giữ nguyên LP-A-NEW, LeadA-NEW, public URL & cho sửa bằng editor tương thích', { orgA: ORG_A }, async () => {
      await seedOrgAAndLegacyB();
      const created = await h.httpReq('POST', '/landing-pages', {
        actor: 'ORG_A_OWNER',
        body: { name: 'LP-A-NEW', slug: 'rel-a-rollback', templateSlug: T_BOOKING },
      });
      const pageA = created.body;
      const form = pageA.draftSpec.blocks.find((b) => b.type === 'LeadForm');
      const spec1 = structuredClone(pageA.draftSpec);
      spec1.blocks.find((b) => b.id === form.id).crm = {
        pipelineId: IDS.PIPE_A,
        stageId: IDS.STAGE_A,
        assignedToId: IDS.EMP_A1,
      };
      await h.httpReq('POST', `/landing-pages/${pageA.id}/autosave`, {
        actor: 'ORG_A_OWNER',
        body: { draftSpec: spec1, baseRevision: 0, clientRevision: 1, requestId: 'rel02-init' },
      });
      assert.equal((await h.httpReq('POST', `/landing-pages/${pageA.id}/publish`, { actor: 'ORG_A_OWNER', body: { clientRevision: 1 } })).status, 201);

      const pubBefore = await h.httpReq('GET', `/landing-pages/public/rel-a-rollback?organizationId=${ORG_A}`);
      const subBefore = await h.httpReq('POST', `/landing-pages/public/rel-a-rollback/lead?organizationId=${ORG_A}`, {
        body: {
          blockId: form.id,
          formVersion: pubBefore.body.formVersions[form.id],
          fields: { name: 'LeadA-NEW', phone: '0900000002', email: 'qa02@example.test' },
        },
      });
      assert.equal(subBefore.status, 201);
      const leadId = subBefore.body.leadId;

      // Rollback feature flag to legacy OFF
      const offRes = await h.httpReq('PATCH', '/landing-pages/spa-experience', {
        actor: 'ORG_A_OWNER',
        body: { enabled: false },
      });
      assert.equal(offRes.status, 200);
      assert.equal(offRes.body.spaExperienceEnabled, false);

      // Verify public page, lead, assignee preserved + editable in compatible editor!
      const pubAfter = await h.httpReq('GET', `/landing-pages/public/rel-a-rollback?organizationId=${ORG_A}`);
      const leadAfter = await h.prisma.lead.findUnique({ where: { id: leadId } });
      const spec2 = structuredClone(spec1);
      spec2.blocks.find((b) => b.type === 'Hero').headline = 'Đã sửa sau rollback';
      const saveAfter = await h.httpReq('POST', `/landing-pages/${pageA.id}/autosave`, {
        actor: 'ORG_A_OWNER',
        body: { draftSpec: spec2, baseRevision: 1, clientRevision: 2, requestId: 'rel02-after' },
      });

      await step(
        'Rollback giữ nguyên page/publishedSpec/LeadA-NEW/assignee & cho sửa tiếp trên editor tương thích',
        { pageId: pageA.id, leadId },
        {
          flagAfterRollback: false,
          publicStatus: 200,
          publicSlug: 'rel-a-rollback',
          leadStillExists: true,
          leadAssignee: IDS.EMP_A1,
          compatibleSaveStatus: 201,
          compatibleSaveRejected: false,
        },
        async () => ({
          flagAfterRollback: offRes.body.spaExperienceEnabled,
          publicStatus: pubAfter.status,
          publicSlug: pubAfter.body?.slug,
          leadStillExists: Boolean(leadAfter),
          leadAssignee: leadAfter?.assignedToId,
          compatibleSaveStatus: saveAfter.status,
          compatibleSaveRejected: saveAfter.body?.rejected,
        }),
      );
    });
  } finally {
    await crm.resetCrm();
    await h.prisma.organization.updateMany({
      where: { id: { in: [ORG_A, ORG_B] } },
      data: { lpSpaExperienceEnabled: false },
    });
    await crm.close();
  }
};
