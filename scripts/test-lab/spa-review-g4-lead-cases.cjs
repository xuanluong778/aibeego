const assert = require('node:assert/strict');
const createG4CrmHarness = require('./spa-review-g4-crm-helper.cjs');

module.exports = async (h) => {
  h.layer =
    'Actual LandingPagesController/PublicController/Service + LeadsController/Service + LeadAssignmentService + PipelineService + PG16 tmpfs + Redis7; G4 SP1-LEAD01..06.';
  const { step, run: rawRun } = await require('./landing-page-phase2-http-utils.cjs')(h);
  const crm = await createG4CrmHarness(h);

  const ORG_A = h.ORG_A;
  const ORG_C = crm.ORG_C;
  const RUN_TAG = `SP1_${process.env.LPB2_RUN_ID || 'qa'}`;

  const IDS = {
    PIPE_A: 'aaaa1111-1111-4111-8111-11111111111a',
    STAGE_A: 'aaaa2222-2222-4222-8222-22222222222a',
    EMP_A1: 'aaaa3333-3333-4333-8333-33333333331a',
    EMP_A2: 'aaaa3333-3333-4333-8333-33333333332a',
    USER_A1_ID: '33333333-3333-4333-8333-3333333333a1',
    USER_A2_ID: '33333333-3333-4333-8333-3333333333a2',
    PIPE_C: 'cccc1111-1111-4111-8111-11111111111c',
    STAGE_C: 'cccc2222-2222-4222-8222-22222222222c',
    EMP_C1: 'cccc3333-3333-4333-8333-33333333331c',
    USER_C1_ID: 'cccccccc-4444-4444-8444-4444444444c1',
  };

  h.ACTORS.USER_A1 = {
    id: IDS.USER_A1_ID,
    organizationId: ORG_A,
    role: 'STAFF',
    email: 'user-a1@example.invalid',
    permissions: ['lead.read', 'lead.write'],
  };
  h.ACTORS.ORG_C_OWNER = {
    id: IDS.USER_C1_ID,
    organizationId: ORG_C,
    role: 'OWNER',
    email: 'user-c1@example.invalid',
    permissions: ['lead.read', 'lead.write'],
  };

  async function seedCrmFixtures({ a1Active = true, a2Active = true, autoRule = false } = {}) {
    await h.prisma.organization.upsert({
      where: { id: ORG_C },
      update: { name: 'Mộc QA Spa (Org C)', isActive: true, lpSpaExperienceEnabled: true },
      create: {
        id: ORG_C,
        name: 'Mộc QA Spa (Org C)',
        slug: 'moc-qa-spa-c',
        email: 'org-c@example.invalid',
        isActive: true,
        lpSpaExperienceEnabled: true,
      },
    });
    await h.prisma.funnelPipeline.create({
      data: { id: IDS.PIPE_A, organizationId: ORG_A, name: 'PIPE-A Spa', isDefault: true },
    });
    await h.prisma.funnelStage.create({
      data: {
        id: IDS.STAGE_A,
        organizationId: ORG_A,
        pipelineId: IDS.PIPE_A,
        name: 'STAGE-A Cần tư vấn',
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
        isActive: a1Active,
      },
    });
    await h.prisma.employee.create({
      data: {
        id: IDS.EMP_A2,
        organizationId: ORG_A,
        name: 'USER-A2',
        email: 'user-a2@example.invalid',
        isActive: a2Active,
      },
    });

    await h.prisma.funnelPipeline.create({
      data: { id: IDS.PIPE_C, organizationId: ORG_C, name: 'PIPE-C Foreign', isDefault: true },
    });
    await h.prisma.funnelStage.create({
      data: {
        id: IDS.STAGE_C,
        organizationId: ORG_C,
        pipelineId: IDS.PIPE_C,
        name: 'STAGE-C Foreign',
        code: 'NEW',
        category: 'OPEN',
        position: 0,
        legacyStatus: 'NEW',
      },
    });
    await h.prisma.employee.create({
      data: {
        id: IDS.EMP_C1,
        organizationId: ORG_C,
        name: 'USER-C1',
        email: 'user-c1@example.invalid',
        isActive: true,
      },
    });
    if (autoRule) {
      await h.prisma.leadAssignmentRule.create({
        data: {
          organizationId: ORG_A,
          name: 'QA Eligible A2 Policy',
          mode: 'EMPLOYEE',
          employeeIds: [IDS.EMP_A2],
          isActive: true,
        },
      });
    }
  }

  async function run(id, title, input, fn) {
    return rawRun(id, title, input, async () => {
      try {
        return await fn();
      } finally {
        await crm.resetCrm();
      }
    });
  }

  try {
    await run('SP1-LEAD01', 'Published Form routing manual PIPE-A/STAGE-A/USER-A1 + UTM + permission CRM read; 0 Org C / 0 confirmed appt', { pageSlug: 'spa-lead-01' }, async () => {
      await seedCrmFixtures();
      const page = await h.createAndSave('ORG_A_EDITOR', 'Lead01 Page', false, 'spa-lead-01');
      const pubSpec = structuredClone(page.draftSpec);
      const f1 = pubSpec.blocks.find((b) => b.type === 'LeadForm');
      f1.crm = {
        pipelineId: IDS.PIPE_A,
        stageId: IDS.STAGE_A,
        assignedToId: IDS.EMP_A1,
        autoAssign: false,
        tags: ['spa-lead-01'],
      };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: pubSpec, baseRevision: 1, clientRevision: 2, requestId: 'l01-pub' },
      });
      const pub = await h.httpReq('POST', `/landing-pages/${page.id}/publish`, {
        actor: 'ORG_A_EDITOR',
        body: { clientRevision: 2 },
      });
      assert.equal(pub.status, 201);

      // Mutate draft AFTER publish to prove public submit uses published revision, NOT draft!
      const draftLater = structuredClone(pubSpec);
      draftLater.blocks.find((b) => b.type === 'LeadForm').crm = {
        pipelineId: IDS.PIPE_A,
        stageId: IDS.STAGE_A,
        assignedToId: IDS.EMP_A2,
        tags: ['draft-should-not-apply'],
      };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: draftLater, baseRevision: 2, clientRevision: 3, requestId: 'l01-draft' },
      });

      const pubGet = await h.httpReq('GET', `/landing-pages/public/spa-lead-01?organizationId=${ORG_A}`);
      assert.equal(pubGet.status, 200);
      const formVersion = pubGet.body.formVersions[f1.id];
      assert.match(formVersion, /^[a-f0-9]{64}$/);

      // Client also attempts to pass forged crm field in body (ValidationPipe whitelist strips/ignores it)
      const sub = await h.httpReq('POST', `/landing-pages/public/spa-lead-01/lead?organizationId=${ORG_A}`, {
        body: {
          blockId: f1.id,
          formVersion,
          fields: { name: 'Khách QA01', phone: '0900000001', email: 'qa01@example.test', need: 'Chăm sóc da QA' },
          attribution: { utmSource: 'qa_spa', utmMedium: 'test', utmCampaign: RUN_TAG },
          crm: { pipelineId: IDS.PIPE_C, assignedToId: IDS.EMP_C1 },
        },
      });
      assert.equal(sub.status, 201, JSON.stringify(sub.body));

      const leadA = await h.prisma.lead.findUnique({
        where: { id: sub.body.leadId },
        include: { attribution: true },
      });
      const crmListA1 = await crm.crmReq('GET', '/leads', { actor: 'USER_A1' });
      const crmListC = await crm.crmReq('GET', '/leads', { actor: 'ORG_C_OWNER' });
      const appts = await h.prisma.appointment.count();

      await step(
        'Public Form dùng cấu hình CRM published, gán A1/PIPE-A/STAGE-A/UTM đúng, CRM A1 đọc được, 0 Org C & 0 confirmed appt',
        { slug: 'spa-lead-01', blockId: f1.id, utmCampaign: RUN_TAG },
        {
          orgId: ORG_A,
          pageId: page.id,
          blockId: f1.id,
          pipelineId: IDS.PIPE_A,
          stageId: IDS.STAGE_A,
          assignedToId: IDS.EMP_A1,
          draftTagIgnored: true,
          utmSource: 'qa_spa',
          utmMedium: 'test',
          utmCampaign: RUN_TAG,
          crmA1Http: 200,
          crmA1ContainsLead: true,
          crmCCount: 0,
          confirmedAppts: 0,
        },
        async () => ({
          orgId: leadA.organizationId,
          pageId: leadA.landingPageId,
          blockId: leadA.landingPageBlockId,
          pipelineId: leadA.pipelineId,
          stageId: leadA.stageId,
          assignedToId: leadA.assignedToId,
          draftTagIgnored: !leadA.tags.includes('draft-should-not-apply'),
          utmSource: leadA.attribution?.utmSource,
          utmMedium: leadA.attribution?.utmMedium,
          utmCampaign: leadA.attribution?.utmCampaign,
          crmA1Http: crmListA1.status,
          crmA1ContainsLead: Boolean(crmListA1.body?.items?.some((x) => x.id === leadA.id)),
          crmCCount: crmListC.body?.items?.length ?? -1,
          confirmedAppts: appts,
        }),
      );
    });

    await run('SP1-LEAD02', 'Chặn lưu/publish cấu hình CRM cross-tenant PIPE-C/STAGE-C/USER-C1 với 400; routing cũ của A giữ nguyên', { orgC: ORG_C }, async () => {
      await seedCrmFixtures();
      const page = await h.createAndSave('ORG_A_EDITOR', 'Lead02 Page', false, 'spa-lead-02');
      const goodSpec = structuredClone(page.draftSpec);
      const f1 = goodSpec.blocks.find((b) => b.type === 'LeadForm');
      f1.crm = { pipelineId: IDS.PIPE_A, stageId: IDS.STAGE_A, assignedToId: IDS.EMP_A1, autoAssign: false };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: goodSpec, baseRevision: 1, clientRevision: 2, requestId: 'l02-good' },
      });
      const pubGood = await h.httpReq('POST', `/landing-pages/${page.id}/publish`, {
        actor: 'ORG_A_EDITOR',
        body: { clientRevision: 2 },
      });
      assert.equal(pubGood.status, 201);

      const patchStatuses = [];
      const saveStatuses = [];
      for (const badCrm of [
        { pipelineId: IDS.PIPE_C, stageId: IDS.STAGE_A },
        { pipelineId: IDS.PIPE_A, stageId: IDS.STAGE_C },
        { pipelineId: IDS.PIPE_A, stageId: IDS.STAGE_A, assignedToId: IDS.EMP_C1 },
      ]) {
        const badSpec = structuredClone(goodSpec);
        badSpec.blocks.find((b) => b.type === 'LeadForm').crm = badCrm;
        patchStatuses.push(
          (await h.httpReq('PATCH', `/landing-pages/${page.id}`, { actor: 'ORG_A_EDITOR', body: { draftSpec: badSpec } })).status,
        );
        saveStatuses.push(
          (
            await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
              actor: 'ORG_A_EDITOR',
              body: { draftSpec: badSpec, baseRevision: 2, clientRevision: 3, requestId: 'bad-' + Math.random() },
            })
          ).status,
        );
      }

      let directPipelineRejected = false;
      try {
        await crm.leadsService.create(ORG_A, { name: 'Bad', phone: '0900000099', pipelineId: IDS.PIPE_C });
      } catch (e) {
        directPipelineRejected = /(Pipeline|not found)/i.test(String(e.message));
      }
      let directEmpRejected = false;
      try {
        await crm.leadsService.create(ORG_A, { name: 'Bad2', phone: '0900000098', assignedToId: IDS.EMP_C1 });
      } catch (e) {
        directEmpRejected = /(Nhân viên|employee not found)/i.test(String(e.message));
      }

      const pubGet = await h.httpReq('GET', `/landing-pages/public/spa-lead-02?organizationId=${ORG_A}`);
      const sub = await h.httpReq('POST', `/landing-pages/public/spa-lead-02/lead?organizationId=${ORG_A}`, {
        body: {
          blockId: f1.id,
          formVersion: pubGet.body.formVersions[f1.id],
          fields: { name: 'Khách QA02', phone: '0900000002', email: 'qa02@example.test' },
        },
      });
      const lead = sub.status === 201 ? await h.prisma.lead.findUnique({ where: { id: sub.body.leadId } }) : null;

      await step(
        'Mọi cấu hình cross-tenant đều trả 400 và routing A cũ vẫn nguyên vẹn',
        { orgC: ORG_C },
        {
          patchStatuses: [400, 400, 400],
          saveStatuses: [400, 400, 400],
          directPipelineRejected: true,
          directEmpRejected: true,
          fallbackLeadStatus: 201,
          routedOrgId: ORG_A,
          routedPipelineId: IDS.PIPE_A,
          routedAssignedToId: IDS.EMP_A1,
        },
        async () => ({
          patchStatuses,
          saveStatuses,
          directPipelineRejected,
          directEmpRejected,
          fallbackLeadStatus: sub.status,
          routedOrgId: lead?.organizationId,
          routedPipelineId: lead?.pipelineId,
          routedAssignedToId: lead?.assignedToId,
        }),
      );
    });

    await run('SP1-LEAD03', 'AutoAssign chọn đúng USER-A2 eligible trong ORG-A, bỏ qua A1 không eligible & C1 khác tenant; 0 provider ngoài', { policy: 'EMPLOYEE:[A2]' }, async () => {
      await seedCrmFixtures({ a1Active: false, a2Active: true, autoRule: true });
      const page = await h.createAndSave('ORG_A_EDITOR', 'Lead03 AutoAssign', false, 'spa-lead-03');
      const spec = structuredClone(page.draftSpec);
      const f1 = spec.blocks.find((b) => b.type === 'LeadForm');
      f1.crm = { pipelineId: IDS.PIPE_A, stageId: IDS.STAGE_A, autoAssign: true };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: spec, baseRevision: 1, clientRevision: 2, requestId: 'l03-save' },
      });
      assert.equal((await h.httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_EDITOR', body: { clientRevision: 2 } })).status, 201);

      const pubGet = await h.httpReq('GET', `/landing-pages/public/spa-lead-03?organizationId=${ORG_A}`);
      const sub = await h.httpReq('POST', `/landing-pages/public/spa-lead-03/lead?organizationId=${ORG_A}`, {
        body: {
          blockId: f1.id,
          formVersion: pubGet.body.formVersions[f1.id],
          fields: { name: 'Khách QA02', phone: '0900000002', email: 'qa02@example.test' },
        },
      });
      const lead = sub.status === 201 ? await h.prisma.lead.findUnique({ where: { id: sub.body.leadId } }) : null;

      await step(
        'AutoAssign gán đúng USER-A2 theo policy đã khóa',
        { eligibleSet: [IDS.EMP_A2] },
        { submitHttp: 201, assignedToId: IDS.EMP_A2, notA1: true, notC1: true },
        async () => ({
          submitHttp: sub.status,
          assignedToId: lead?.assignedToId,
          notA1: lead?.assignedToId !== IDS.EMP_A1,
          notC1: lead?.assignedToId !== IDS.EMP_C1,
        }),
      );
    });

    await run('SP1-LEAD04', 'Form stale 409 LANDING_PAGE_FORM_CHANGED khi F1 đổi CRM; đổi text ngoài F1 giữ Form submit thành công', { slug: 'spa-lead-04' }, async () => {
      await seedCrmFixtures();
      const page = await h.createAndSave('ORG_A_EDITOR', 'Lead04 Initial', false, 'spa-lead-04');
      const spec1 = structuredClone(page.draftSpec);
      const f1 = spec1.blocks.find((b) => b.type === 'LeadForm');
      f1.crm = { pipelineId: IDS.PIPE_A, stageId: IDS.STAGE_A, assignedToId: IDS.EMP_A1 };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: spec1, baseRevision: 1, clientRevision: 2, requestId: 'l04-1' },
      });
      assert.equal((await h.httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_EDITOR', body: { clientRevision: 2 } })).status, 201);

      // Step 1: visitor holds initial formVersion while Tab2 changes F1 CRM & republishes
      const verBefore = (await h.httpReq('GET', `/landing-pages/public/spa-lead-04?organizationId=${ORG_A}`)).body.formVersions[f1.id];
      const spec2 = structuredClone(spec1);
      spec2.blocks.find((b) => b.type === 'LeadForm').crm = {
        pipelineId: IDS.PIPE_A,
        stageId: IDS.STAGE_A,
        assignedToId: IDS.EMP_A2,
      };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: spec2, baseRevision: 2, clientRevision: 3, requestId: 'l04-2' },
      });
      assert.equal((await h.httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_EDITOR', body: { clientRevision: 3 } })).status, 201);

      const staleSubmit = await h.httpReq('POST', `/landing-pages/public/spa-lead-04/lead?organizationId=${ORG_A}`, {
        body: { blockId: f1.id, formVersion: verBefore, fields: { name: 'Khách QA01', phone: '0900000001' } },
      });
      const leadsAfterStale = await h.prisma.lead.count();
      const apptsAfterStale = await h.prisma.appointment.count();

      // Step 2: hold current formVersion while Tab2 edits ONLY Hero headline outside Form F1 & republishes
      const verF1Stable = (await h.httpReq('GET', `/landing-pages/public/spa-lead-04?organizationId=${ORG_A}`)).body.formVersions[f1.id];
      const spec3 = structuredClone(spec2);
      spec3.blocks.find((b) => b.type === 'Hero').headline = 'Tiêu đề mới ngoài Form';
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: spec3, baseRevision: 3, clientRevision: 4, requestId: 'l04-3' },
      });
      assert.equal((await h.httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_EDITOR', body: { clientRevision: 4 } })).status, 201);

      const okSubmit = await h.httpReq('POST', `/landing-pages/public/spa-lead-04/lead?organizationId=${ORG_A}`, {
        body: {
          blockId: f1.id,
          formVersion: verF1Stable,
          fields: { name: 'Khách QA01', phone: '0900000001', email: 'qa01@example.test' },
        },
      });
      const lead = okSubmit.status === 201 ? await h.prisma.lead.findUnique({ where: { id: okSubmit.body.leadId } }) : null;

      await step(
        'Stale form bị 409 LANDING_PAGE_FORM_CHANGED; sửa text ngoài Form giữ receipt Form gửi thành công',
        { slug: 'spa-lead-04' },
        {
          staleStatus: 409,
          staleCode: 'LANDING_PAGE_FORM_CHANGED',
          leadsAfterStale: 0,
          apptsAfterStale: 0,
          unrelatedEditStatus: 201,
          assignedToId: IDS.EMP_A2,
        },
        async () => ({
          staleStatus: staleSubmit.status,
          staleCode: staleSubmit.body?.code,
          leadsAfterStale,
          apptsAfterStale,
          unrelatedEditStatus: okSubmit.status,
          assignedToId: lead?.assignedToId,
        }),
      );
    });

    await run('SP1-LEAD05-API', 'Double-submit trong 12s bị chặn rate-limit 429 & chỉ có 1 lead, 0 appointment trùng', { slug: 'spa-lead-05' }, async () => {
      await seedCrmFixtures();
      const page = await h.createAndSave('ORG_A_EDITOR', 'Lead05 Dedupe', false, 'spa-lead-05');
      const spec = structuredClone(page.draftSpec);
      const f1 = spec.blocks.find((b) => b.type === 'LeadForm');
      f1.crm = { pipelineId: IDS.PIPE_A, stageId: IDS.STAGE_A, assignedToId: IDS.EMP_A1 };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: spec, baseRevision: 1, clientRevision: 2, requestId: 'l05-save' },
      });
      await h.httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_EDITOR', body: { clientRevision: 2 } });

      const formVersion = (await h.httpReq('GET', `/landing-pages/public/spa-lead-05?organizationId=${ORG_A}`)).body.formVersions[f1.id];
      const payload = {
        blockId: f1.id,
        formVersion,
        fields: { name: 'Khách QA01', phone: '0900000001', email: 'qa01@example.test', need: 'Chăm sóc da QA' },
      };

      const first = await h.httpReq('POST', `/landing-pages/public/spa-lead-05/lead?organizationId=${ORG_A}`, { body: payload });
      const second = await h.httpReq('POST', `/landing-pages/public/spa-lead-05/lead?organizationId=${ORG_A}`, { body: payload });
      const leadCount = await h.prisma.lead.count();
      const apptCount = await h.prisma.appointment.count();

      await step(
        'Double-submit nhận 201 lần 1, 429 lần 2, DB chỉ có đúng 1 lead',
        { phone: '0900000001' },
        { firstStatus: 201, secondStatus: 429, leadCount: 1, apptCount: 0 },
        async () => ({ firstStatus: first.status, secondStatus: second.status, leadCount, apptCount }),
      );
    });

    await run('SP1-LEAD06-API', 'Public submit có nhu cầu hẹn 15:00 chỉ ghi nhận Lead/need, không tạo lịch CONFIRMED', { slug: 'spa-lead-06' }, async () => {
      await seedCrmFixtures();
      const page = await h.createAndSave('ORG_A_EDITOR', 'Lead06 Appt Note', false, 'spa-lead-06');
      const spec = structuredClone(page.draftSpec);
      const f1 = spec.blocks.find((b) => b.type === 'LeadForm');
      f1.crm = { pipelineId: IDS.PIPE_A, stageId: IDS.STAGE_A, assignedToId: IDS.EMP_A1 };
      await h.httpReq('POST', `/landing-pages/${page.id}/autosave`, {
        actor: 'ORG_A_EDITOR',
        body: { draftSpec: spec, baseRevision: 1, clientRevision: 2, requestId: 'l06-save' },
      });
      await h.httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_EDITOR', body: { clientRevision: 2 } });

      const formVersion = (await h.httpReq('GET', `/landing-pages/public/spa-lead-06?organizationId=${ORG_A}`)).body.formVersions[f1.id];
      const sub = await h.httpReq('POST', `/landing-pages/public/spa-lead-06/lead?organizationId=${ORG_A}`, {
        body: {
          blockId: f1.id,
          formVersion,
          fields: { name: 'Khách QA02', phone: '0900000002', email: 'qa02@example.test', need: '15:00 ngày fixture' },
        },
      });
      const lead = sub.status === 201 ? await h.prisma.lead.findUnique({ where: { id: sub.body.leadId } }) : null;
      const apptCount = await h.prisma.appointment.count();

      await step(
        'Lead ghi nhận lịch mong muốn 15:00 vào need/note, 0 appointment tự tạo',
        { need: '15:00 ngày fixture' },
        { submitStatus: 201, noteContainsNeed: true, apptCount: 0 },
        async () => ({
          submitStatus: sub.status,
          noteContainsNeed: /15:00 ngày fixture/.test(lead?.note || ''),
          apptCount,
        }),
      );
    });
  } finally {
    await crm.resetCrm();
    await crm.close();
  }
};
