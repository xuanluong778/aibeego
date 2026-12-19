const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const Module = require('node:module');
const { load } = require('../performance/source.cjs');

const root = path.resolve(__dirname, '../../..');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request === '@marketingspa/shared') {
    return path.join(root, 'packages/shared/dist/index.js');
  }
  return origResolve.call(this, request, parent, ...rest);
};

class HttpEx extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}

function makeNestCommon() {
  return {
    Injectable: () => () => {},
    Inject: () => () => {},
    Optional: () => () => {},
    BadRequestException: class extends HttpEx {
      constructor(m) {
        super(400, m);
      }
    },
    ForbiddenException: class extends HttpEx {
      constructor(m) {
        super(403, m);
      }
    },
    NotFoundException: class extends HttpEx {
      constructor(m) {
        super(404, m);
      }
    },
  };
}

function loadServices(db, generated, opts = {}) {
  const shared = require(path.join(root, 'packages/shared/dist/index.js'));
  const nestCommon = makeNestCommon();
  const vmGlobals = { process: { env: { NODE_ENV: 'test' } }, Error };

  const contextMod = load(
    'apps/api/src/content-marketing/content-context.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': { Prisma: generated.Prisma },
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../common/interfaces/auth-user.interface': {},
    },
    vmGlobals,
  );
  const contextService = new contextMod.ContentContextService(db);

  const demandMod = load(
    'apps/api/src/content-marketing/content-demand.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': { Prisma: generated.Prisma },
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../common/interfaces/auth-user.interface': {},
      './content-context.service': contextMod,
      '../openai/openai.service': { OpenAiService: class {} },
    },
    vmGlobals,
  );
  const demandService = new demandMod.ContentDemandService(
    db,
    contextService,
    opts.openai ?? null,
  );

  const trackingMod = load(
    'apps/api/src/content-marketing/content-publish-tracking.service.ts',
    {
      '@nestjs/common': nestCommon,
      '@marketingspa/database': { Prisma: generated.Prisma },
      '@marketingspa/shared': shared,
      '../prisma/prisma.service': { PrismaService: class {} },
      '../common/interfaces/auth-user.interface': {},
      './content-context.service': contextMod,
      '../auto-post/auto-post.service': { AutoPostService: class {} },
      '../email-marketing/email-marketing.service': { EmailMarketingService: class {} },
    },
    vmGlobals,
  );
  const trackingService = new trackingMod.ContentPublishTrackingService(
    db,
    contextService,
    opts.autoPostService ?? null,
    opts.emailMarketingService ?? null,
  );

  return { contextService, demandService, trackingService, shared };
}

async function seedTenantPair(db, tag) {
  const orgA = crypto.randomUUID();
  const orgB = crypto.randomUUID();
  const roleA = crypto.randomUUID();
  const roleB = crypto.randomUUID();
  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();
  await db.organization.createMany({
    data: [
      { id: orgA, name: `Org A ${tag}`, slug: `org-a-${tag}-${crypto.randomBytes(2).toString('hex')}` },
      { id: orgB, name: `Org B ${tag}`, slug: `org-b-${tag}-${crypto.randomBytes(2).toString('hex')}` },
    ],
  });
  await db.role.createMany({
    data: [
      { id: roleA, organizationId: orgA, code: 'OWNER', name: 'Owner' },
      { id: roleB, organizationId: orgB, code: 'OWNER', name: 'Owner' },
    ],
  });
  await db.user.createMany({
    data: [
      { id: userA, organizationId: orgA, roleId: roleA, email: `a-${tag}@t.invalid`, name: 'User A' },
      { id: userB, organizationId: orgB, roleId: roleB, email: `b-${tag}@t.invalid`, name: 'User B' },
    ],
  });
  return {
    orgA,
    orgB,
    userA,
    userB,
    uA: { id: userA, organizationId: orgA, email: `a-${tag}@t.invalid`, name: 'User A', role: 'OWNER' },
    uB: { id: userB, organizationId: orgB, email: `b-${tag}@t.invalid`, name: 'User B', role: 'OWNER' },
  };
}

module.exports = [
  {
    title: '9.1 Tương thích ngược tài nguyên cũ chưa gắn metadata ngữ cảnh',
    input: { resourceType: 'ARTICLE', legacyNoMetadata: true },
    expected: { backwardCompatible: true, hasExplicitContext: false, version: 1, productName: 'Trị nám legacy' },
    async run(resources) {
      const { uA, userA } = await seedTenantPair(resources.db, 'c1');
      const artId = crypto.randomUUID();
      await resources.db.contentAiProject.create({
        data: {
          id: artId,
          userId: userA,
          title: 'Bài viết cũ',
          primaryKeyword: 'trị nám',
          brandName: 'Trị nám legacy',
          status: 'draft',
          payloadJson: { title: 'Bài viết cũ' },
        },
      });
      const { contextService } = loadServices(resources.db, resources.generated);
      const res = await contextService.getResourceContext(uA, 'ARTICLE', artId);
      return {
        backwardCompatible: res.backwardCompatible,
        hasExplicitContext: res.hasExplicitContext,
        version: res.context.version,
        productName: res.context.productName,
      };
    },
  },
  {
    title: '9.1 Liên kết đủ 5 loại tài nguyên (Bài viết, AutoPost, Video, Email, Landing) cùng chiến dịch',
    input: { campaignKey: 'camp-91-full', resourceCount: 5 },
    expected: { linkedCount: 5, skippedCount: 0, totalLinked: 5 },
    async run(resources) {
      const { orgA, userA, uA } = await seedTenantPair(resources.db, 'c2');
      const artId = crypto.randomUUID();
      const postId = crypto.randomUUID();
      const vidId = crypto.randomUUID();
      const emailId = crypto.randomUUID();
      const lpId = crypto.randomUUID();
      await resources.db.contentAiProject.create({
        data: { id: artId, userId: userA, title: 'A1', primaryKeyword: 'k1', status: 'draft', payloadJson: {} },
      });
      await resources.db.autoPost.create({
        data: { id: postId, userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'P1', caption: 'C1', status: 'DRAFT' },
      });
      await resources.db.contentTeleprompterSource.create({
        data: {
          id: vidId,
          organizationId: orgA,
          userId: userA,
          sourceType: 'manual',
          sourceTitle: 'V1',
          originalScript: 'S1',
          editedScript: 'S1',
          estimatedDuration: 30,
        },
      });
      await resources.db.emailCampaign.create({
        data: { id: emailId, organizationId: orgA, name: 'E1', status: 'DRAFT' },
      });
      await resources.db.landingPage.create({
        data: { id: lpId, organizationId: orgA, createdById: userA, name: 'LP1', slug: `lp1-${lpId.slice(0, 6)}`, status: 'DRAFT', draftSpec: {} },
      });
      const { contextService } = loadServices(resources.db, resources.generated);
      const linked = await contextService.linkCampaignAssets(uA, {
        campaignKey: 'camp-91-full',
        campaignName: 'Campaign 9.1 Full',
        productName: 'Laser',
        buyingStage: 'CONSIDERATION',
        resources: [
          { resourceType: 'ARTICLE', resourceId: artId },
          { resourceType: 'AUTO_POST', resourceId: postId },
          { resourceType: 'VIDEO_SCRIPT', resourceId: vidId },
          { resourceType: 'EMAIL', resourceId: emailId },
          { resourceType: 'LANDING_PAGE', resourceId: lpId },
        ],
      });
      return {
        linkedCount: linked.linkedCount,
        skippedCount: linked.skippedLocked.length,
        totalLinked: linked.totalLinked,
      };
    },
  },
  {
    title: '9.1 Tăng phiên bản khi sửa nháp và khóa 403 đối với tài nguyên đã duyệt/xuất bản',
    input: { draftVersionUpdates: 2, blockApprovedStatus: 403 },
    expected: { draftV1: 1, draftV2: 2, approvedEditStatus: 403, autoRepublishStatus: 403 },
    async run(resources) {
      const { orgA, userA, uA } = await seedTenantPair(resources.db, 'c3');
      const draftId = crypto.randomUUID();
      const approvedId = crypto.randomUUID();
      await resources.db.contentAiProject.createMany({
        data: [
          { id: draftId, userId: userA, title: 'D1', primaryKeyword: 'kd', status: 'draft', payloadJson: {} },
          { id: approvedId, userId: userA, title: 'App1', primaryKeyword: 'ka', status: 'approved', payloadJson: {} },
        ],
      });
      const { contextService } = loadServices(resources.db, resources.generated);
      const v1 = await contextService.upsertResourceContext(uA, {
        resourceType: 'ARTICLE',
        resourceId: draftId,
        productName: 'Dịch vụ 1',
      });
      const v2 = await contextService.upsertResourceContext(uA, {
        resourceType: 'ARTICLE',
        resourceId: draftId,
        buyingStage: 'DECISION',
      });
      let approvedEditStatus = 0;
      try {
        await contextService.upsertResourceContext(uA, {
          resourceType: 'ARTICLE',
          resourceId: approvedId,
          productName: 'Sửa lén',
        });
      } catch (e) {
        approvedEditStatus = e.status || 500;
      }
      let autoRepublishStatus = 0;
      try {
        await contextService.upsertResourceContext(uA, {
          resourceType: 'ARTICLE',
          resourceId: draftId,
          autoRepublish: true,
        });
      } catch (e) {
        autoRepublishStatus = e.status || 500;
      }
      await resources.db.autoPost.create({
        data: { id: crypto.randomUUID(), userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'T', caption: 'C', status: 'DRAFT' },
      });
      return {
        draftV1: v1.context.version,
        draftV2: v2.context.version,
        approvedEditStatus,
        autoRepublishStatus,
      };
    },
  },
  {
    title: '9.1 Cô lập ngữ cảnh giữa các tổ chức khác nhau',
    input: { actorOrg: 'Org B', targetOrg: 'Org A' },
    expected: { getStatus: 404, putStatus: 404 },
    async run(resources) {
      const { orgA, userA, uB } = await seedTenantPair(resources.db, 'c4');
      const postId = crypto.randomUUID();
      await resources.db.autoPost.create({
        data: { id: postId, userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'A', caption: 'CA', status: 'DRAFT' },
      });
      const { contextService } = loadServices(resources.db, resources.generated);
      let getStatus = 0;
      let putStatus = 0;
      try {
        await contextService.getResourceContext(uB, 'AUTO_POST', postId);
      } catch (e) {
        getStatus = e.status || 500;
      }
      try {
        await contextService.upsertResourceContext(uB, { resourceType: 'AUTO_POST', resourceId: postId, campaignKey: 'hijack' });
      } catch (e) {
        putStatus = e.status || 500;
      }
      return { getStatus, putStatus };
    },
  },
  {
    title: '9.2 Phân tích nhu cầu cùng tổ chức, ẩn PII và chặn rò rỉ Org B',
    input: { orgAMessages: 2, orgBMessages: 1, containsPII: true },
    expected: { piiMinimized: true, analyzedMessagesCount: 2, leakedPiiCount: 0, leakedOrgBCount: 0 },
    async run(resources) {
      const { orgA, orgB, uA } = await seedTenantPair(resources.db, 'c5');
      const botA = crypto.randomUUID();
      const botB = crypto.randomUUID();
      await resources.db.chatbotBot.createMany({
        data: [
          { id: botA, organizationId: orgA, botName: 'Bot A' },
          { id: botB, organizationId: orgB, botName: 'Bot B' },
        ],
      });
      const convA = crypto.randomUUID();
      const convB = crypto.randomUUID();
      await resources.db.chatbotConversation.createMany({
        data: [
          { id: convA, organizationId: orgA, botId: botA, sessionId: 'sa', visitorName: 'Secret Name', visitorPhone: '0988111222' },
          { id: convB, organizationId: orgB, botId: botB, sessionId: 'sb', visitorName: 'Org B Secret' },
        ],
      });
      await resources.db.chatbotMessage.createMany({
        data: [
          { id: crypto.randomUUID(), conversationId: convA, role: 'user', direction: 'INBOUND', senderType: 'CUSTOMER', message: 'SĐT 0912345678 email test@gmail.com CCCD 079095001234 hỏi giá Laser?' },
          { id: crypto.randomUUID(), conversationId: convA, role: 'user', direction: 'INBOUND', senderType: 'CUSTOMER', message: 'Địa chỉ 12 Nguyễn Trãi muốn hỏi ưu đãi' },
          { id: crypto.randomUUID(), conversationId: convB, role: 'user', direction: 'INBOUND', senderType: 'CUSTOMER', message: 'Bí mật Org B' },
        ],
      });
      const { demandService } = loadServices(resources.db, resources.generated);
      const res = await demandService.suggestFromDemand(uA, { days: 30 });
      const blob = JSON.stringify(res);
      const pii = ['0912345678', '0988111222', 'test@gmail.com', '079095001234', 'Secret Name', '12 Nguyễn Trãi'];
      const leakedPiiCount = pii.filter((x) => blob.includes(x)).length;
      const leakedOrgBCount = ['Bí mật Org B', 'Org B Secret'].filter((x) => blob.includes(x)).length;
      return {
        piiMinimized: res.piiMinimized,
        analyzedMessagesCount: res.analyzedMessagesCount,
        leakedPiiCount,
        leakedOrgBCount,
      };
    },
  },
  {
    title: '9.2 Giá/ưu đãi/bằng chứng có nguồn vs thiếu nguồn phải đánh dấu cần bổ sung',
    input: { seededServicePriceVnd: 3500000, hasPromoDoc: false, hasEvidenceDoc: false },
    expected: { hasGroundedPrice: true, missingPriceOnPriceCluster: false, promoMarkedMissing: true, evidenceMarkedMissing: true },
    async run(resources) {
      const { orgA, uA } = await seedTenantPair(resources.db, 'c6');
      const botA = crypto.randomUUID();
      await resources.db.chatbotBot.create({ data: { id: botA, organizationId: orgA, botName: 'Bot A' } });
      const convA = crypto.randomUUID();
      await resources.db.chatbotConversation.create({ data: { id: convA, organizationId: orgA, botId: botA, sessionId: 'sa6' } });
      await resources.db.chatbotMessage.createMany({
        data: [
          { id: crypto.randomUUID(), conversationId: convA, role: 'user', direction: 'INBOUND', senderType: 'CUSTOMER', message: 'Trị nám Laser giá bao nhiêu?' },
          { id: crypto.randomUUID(), conversationId: convA, role: 'user', direction: 'INBOUND', senderType: 'CUSTOMER', message: 'Có ưu đãi giảm giá hay bằng chứng hiệu quả không?' },
        ],
      });
      await resources.db.service.create({
        data: { id: crypto.randomUUID(), organizationId: orgA, name: 'Trị nám Laser', price: 3500000, durationMinutes: 60, isActive: true },
      });
      const { demandService } = loadServices(resources.db, resources.generated);
      const res = await demandService.suggestFromDemand(uA, { days: 30, productName: 'Trị nám Laser' });
      const priceCluster = res.suggestions.find((c) => c.category === 'PRICE_VALUE');
      const promoCluster = res.suggestions.find((c) => c.category === 'PROMOTION_OFFER');
      return {
        hasGroundedPrice: Boolean(priceCluster && priceCluster.matchedSources.some((s) => s.priceVnd === 3500000)),
        missingPriceOnPriceCluster: Boolean(priceCluster && priceCluster.missingSupplements.some((g) => g.kind === 'PRICE')),
        promoMarkedMissing: Boolean(promoCluster && promoCluster.missingSupplements.some((g) => g.kind === 'PROMOTION' && g.marker.includes('CẦN BỔ SUNG'))),
        evidenceMarkedMissing: Boolean(promoCluster && promoCluster.missingSupplements.some((g) => g.kind === 'EVIDENCE' && g.marker.includes('CẦN BỔ SUNG'))),
      };
    },
  },
  {
    title: '9.2 Lưu nháp vào AutoPost + luồng duyệt Mission và chặn ghi vào Mission đã duyệt',
    input: { targetType: 'AUTO_POST', draftMission: 'READY_FOR_APPROVAL', approvedMission: 'APPROVED' },
    expected: { draftStatus: 'DRAFT', approvalRequired: true, assetStatus: 'DRAFT', approvedMissionRejectStatus: 403 },
    async run(resources) {
      const { orgA, userA, uA } = await seedTenantPair(resources.db, 'c7');
      const projId = crypto.randomUUID();
      const draftMissionId = crypto.randomUUID();
      const approvedMissionId = crypto.randomUUID();
      await resources.db.marketingAutopilotProject.create({
        data: { id: projId, organizationId: orgA, createdById: userA, name: 'P7', productName: 'Laser', productPrice: 3500000, customerProfile: 'Nữ', targetArea: 'HCM', monthlyBudget: 5000000, primaryGoal: 'Booking' },
      });
      await resources.db.marketingMission.createMany({
        data: [
          { id: draftMissionId, organizationId: orgA, createdById: userA, projectId: projId, idempotencyKey: 'm7d', status: 'READY_FOR_APPROVAL' },
          { id: approvedMissionId, organizationId: orgA, createdById: userA, projectId: projId, idempotencyKey: 'm7a', status: 'APPROVED' },
        ],
      });
      const { demandService } = loadServices(resources.db, resources.generated);
      const gen = await demandService.generateAndSaveDraft(uA, {
        targetType: 'AUTO_POST',
        category: 'PROMOTION_OFFER',
        productName: 'Laser',
        missionId: draftMissionId,
      });
      const savedAsset = await resources.db.marketingMissionAsset.findUnique({ where: { id: gen.missionAssetId } });
      let approvedMissionRejectStatus = 0;
      try {
        await demandService.generateAndSaveDraft(uA, {
          targetType: 'AUTO_POST',
          category: 'PRICE_VALUE',
          missionId: approvedMissionId,
        });
      } catch (e) {
        approvedMissionRejectStatus = e.status || 500;
      }
      return {
        draftStatus: gen.draftStatus,
        approvalRequired: gen.approvalRequired,
        assetStatus: savedAsset.status,
        approvedMissionRejectStatus,
      };
    },
  },
  {
    title: '9.2 Hậu kiểm chặn giá/ưu đãi/bằng chứng AI tự bịa (kể cả 999000đ) & ẩn SĐT',
    input: { aiHallucinatedText: 'giảm 50% chỉ còn 999000đ, cam kết 100%, gọi 0912345678' },
    expected: { hasPriceWarning: true, hasPromoWarning: true, hasEvidenceWarning: true, piiHidden: true },
    async run(resources) {
      const { uA } = await seedTenantPair(resources.db, 'c8');
      const fakeOpenAi = {
        isConfigured: () => true,
        async chatCompletion() {
          return 'Ưu đãi giảm 50% chỉ còn 999000đ và cam kết 100% khỏi vĩnh viễn! Gọi 0912345678';
        },
      };
      const { demandService } = loadServices(resources.db, resources.generated, { openai: fakeOpenAi });
      const res = await demandService.generateAndSaveDraft(uA, {
        targetType: 'ARTICLE',
        customQuestion: 'Giá và ưu đãi trị nám?',
        useAiPolish: true,
      });
      return {
        hasPriceWarning: res.missingSupplements.some((s) => s.kind === 'PRICE'),
        hasPromoWarning: res.missingSupplements.some((s) => s.kind === 'PROMOTION'),
        hasEvidenceWarning: res.missingSupplements.some((s) => s.kind === 'EVIDENCE'),
        piiHidden: !res.preview.bodyText.includes('0912345678'),
      };
    },
  },
  {
    title: '9.3 Chặn bản nháp chưa duyệt (403), URL không hợp lệ (400) và khác tổ chức (404)',
    input: { unapprovedDraft: true, badUrl: 'javascript:alert(1)', otherOrg: true },
    expected: { draftStatus: 403, badUrlStatus: 400, otherOrgStatus: 404 },
    async run(resources) {
      const { orgA, orgB, userA, userB, uA } = await seedTenantPair(resources.db, 'c9');
      const draftId = crypto.randomUUID();
      const approvedId = crypto.randomUUID();
      const orgBId = crypto.randomUUID();
      await resources.db.autoPost.createMany({
        data: [
          { id: draftId, userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'Draft', caption: 'C', status: 'DRAFT' },
          { id: approvedId, userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'App', caption: 'C', status: 'DRAFT', approvedAt: new Date() },
          { id: orgBId, userId: userB, organizationId: orgB, postType: 'SPA_SALES', topic: 'B', caption: 'B', status: 'PUBLISHED', approvedAt: new Date() },
        ],
      });
      const { trackingService } = loadServices(resources.db, resources.generated);
      let draftStatus = 0;
      let badUrlStatus = 0;
      let otherOrgStatus = 0;
      try {
        await trackingService.linkApprovedResource(uA, { channel: 'FACEBOOK', resourceType: 'AUTO_POST', resourceId: draftId });
      } catch (e) {
        draftStatus = e.status || 500;
      }
      try {
        await trackingService.linkApprovedResource(uA, { channel: 'FACEBOOK', resourceType: 'AUTO_POST', resourceId: approvedId, destinationUrl: 'javascript:alert(1)' });
      } catch (e) {
        badUrlStatus = e.status || 500;
      }
      try {
        await trackingService.linkApprovedResource(uA, { channel: 'FACEBOOK', resourceType: 'AUTO_POST', resourceId: orgBId });
      } catch (e) {
        otherOrgStatus = e.status || 500;
      }
      return { draftStatus, badUrlStatus, otherOrgStatus };
    },
  },
  {
    title: '9.3 Gắn mã chiến dịch nhất quán, giữ nguyên nội dung & chặn nếu nội dung đã duyệt bị sửa (403)',
    input: { campaignKey: 'camp-cons-93', channels: ['FACEBOOK', 'VIDEO', 'EMAIL'] },
    expected: { sameCampaignCode: true, keepsQueryAndHash: true, approvedContentMutated: false, tamperRejectStatus: 403 },
    async run(resources) {
      const { orgA, userA, uA } = await seedTenantPair(resources.db, 'c10');
      const projId = crypto.randomUUID();
      const missionId = crypto.randomUUID();
      await resources.db.marketingAutopilotProject.create({
        data: { id: projId, organizationId: orgA, createdById: userA, name: 'P10', productName: 'Laser', productPrice: 3500000, customerProfile: 'Nữ', targetArea: 'HCM', monthlyBudget: 5000000, primaryGoal: 'Booking' },
      });
      await resources.db.marketingMission.create({
        data: { id: missionId, organizationId: orgA, createdById: userA, projectId: projId, idempotencyKey: 'm10', status: 'APPROVED' },
      });
      const fbId = crypto.randomUUID();
      const vidId = crypto.randomUUID();
      const tplId = crypto.randomUUID();
      const emailId = crypto.randomUUID();
      await resources.db.autoPost.create({
        data: { id: fbId, userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'T', caption: 'Bản gốc chuẩn 100%', linkUrl: 'https://aibeego.com/lp?s=1#cta', status: 'DRAFT' },
      });
      await resources.db.contentTeleprompterSource.create({
        data: { id: vidId, organizationId: orgA, userId: userA, sourceType: 'manual', sourceTitle: 'V', originalScript: 'SV', editedScript: 'SV', estimatedDuration: 30 },
      });
      await resources.db.emailTemplate.create({
        data: { id: tplId, organizationId: orgA, name: 'T', subject: 'S', htmlBody: '<a href="https://aibeego.com/e?p=2">Go</a>' },
      });
      await resources.db.emailCampaign.create({
        data: { id: emailId, organizationId: orgA, name: 'E', templateId: tplId, status: 'DRAFT' },
      });
      const { contextService, trackingService } = loadServices(resources.db, resources.generated);
      await contextService.linkCampaignAssets(uA, {
        campaignKey: 'camp-cons-93',
        resources: [
          { resourceType: 'AUTO_POST', resourceId: fbId },
          { resourceType: 'VIDEO_SCRIPT', resourceId: vidId },
          { resourceType: 'EMAIL', resourceId: emailId },
        ],
      });
      await resources.db.autoPost.update({ where: { id: fbId }, data: { approvedAt: new Date() } });
      await resources.db.emailCampaign.update({ where: { id: emailId }, data: { status: 'SCHEDULED' } });
      await resources.db.marketingMissionAsset.create({
        data: { organizationId: orgA, missionId, module: 'CONTENT', entityType: 'content_teleprompter_source', entityId: vidId, status: 'APPROVED' },
      });
      const lFb = await trackingService.linkApprovedResource(uA, { channel: 'FACEBOOK', resourceType: 'AUTO_POST', resourceId: fbId });
      const lVid = await trackingService.linkApprovedResource(uA, { channel: 'VIDEO', resourceType: 'VIDEO_SCRIPT', resourceId: vidId, destinationUrl: 'https://aibeego.com/v' });
      const lEm = await trackingService.linkApprovedResource(uA, { channel: 'EMAIL', resourceType: 'EMAIL', resourceId: emailId });

      await resources.db.autoPost.update({ where: { id: fbId }, data: { caption: 'Bị sửa trái phép' } });
      let tamperRejectStatus = 0;
      try {
        await trackingService.executeLinkedPublish(uA, { trackingId: lFb.id, executePublish: false });
      } catch (e) {
        tamperRejectStatus = e.status || 500;
      }
      return {
        sameCampaignCode: lFb.campaignCode === 'camp-cons-93' && lVid.campaignCode === 'camp-cons-93' && lEm.campaignCode === 'camp-cons-93',
        keepsQueryAndHash: lFb.trackedUrl.includes('s=1') && lFb.trackedUrl.includes(`utm_content=${lFb.trackingCode}`) && lFb.trackedUrl.endsWith('#cta'),
        approvedContentMutated: lFb.approvedContentMutated || lVid.approvedContentMutated || lEm.approvedContentMutated,
        tamperRejectStatus,
      };
    },
  },
  {
    title: '9.3 Thực thi & lưu mã xuất bản thực tế qua Facebook, Video, Email (nội dung không đổi)',
    input: { fbPostId: 'fb_real_123', vidPostId: 'vid_real_456' },
    expected: { fbPublishedId: 'fb_real_123', vidPublishedId: 'vid_real_456', emailStatus: 'RUNNING', copyIntact: true },
    async run(resources) {
      const { orgA, userA, uA } = await seedTenantPair(resources.db, 'c11');
      const projId = crypto.randomUUID();
      const missionId = crypto.randomUUID();
      await resources.db.marketingAutopilotProject.create({
        data: { id: projId, organizationId: orgA, createdById: userA, name: 'P11', productName: 'Laser', productPrice: 3500000, customerProfile: 'Nữ', targetArea: 'HCM', monthlyBudget: 5000000, primaryGoal: 'Booking' },
      });
      await resources.db.marketingMission.create({
        data: { id: missionId, organizationId: orgA, createdById: userA, projectId: projId, idempotencyKey: 'm11', status: 'APPROVED' },
      });
      const fbId = crypto.randomUUID();
      const vidId = crypto.randomUUID();
      const emailId = crypto.randomUUID();
      await resources.db.autoPost.create({
        data: { id: fbId, userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'T', caption: 'Caption chuẩn', status: 'DRAFT', approvedAt: new Date() },
      });
      await resources.db.contentTeleprompterSource.create({
        data: { id: vidId, organizationId: orgA, userId: userA, sourceType: 'manual', sourceTitle: 'V', originalScript: 'SV', editedScript: 'SV', estimatedDuration: 30 },
      });
      await resources.db.emailCampaign.create({
        data: { id: emailId, organizationId: orgA, name: 'E', status: 'SCHEDULED' },
      });
      await resources.db.marketingMissionAsset.create({
        data: { organizationId: orgA, missionId, module: 'CONTENT', entityType: 'content_teleprompter_source', entityId: vidId, status: 'APPROVED' },
      });
      const fakeAutoPostSvc = {
        async publishNow(_uid, _oid, dto) {
          const id = typeof dto === 'string' ? dto : dto.postId;
          return resources.db.autoPost.update({
            where: { id },
            data: { status: 'PUBLISHED', facebookPostId: 'fb_real_123', facebookPermalink: 'https://facebook.com/fb_real_123', publishedAt: new Date() },
          });
        },
        async schedule() {},
      };
      const fakeEmailSvc = {
        async sendCampaign(_oid, id) {
          return resources.db.emailCampaign.update({ where: { id }, data: { status: 'RUNNING', startedAt: new Date() } });
        },
        async scheduleCampaign() {},
      };
      const { trackingService } = loadServices(resources.db, resources.generated, {
        autoPostService: fakeAutoPostSvc,
        emailMarketingService: fakeEmailSvc,
      });
      const lFb = await trackingService.linkApprovedResource(uA, { channel: 'FACEBOOK', resourceType: 'AUTO_POST', resourceId: fbId, campaignCode: 'camp-11' });
      const lVid = await trackingService.linkApprovedResource(uA, { channel: 'VIDEO', resourceType: 'VIDEO_SCRIPT', resourceId: vidId, campaignCode: 'camp-11' });
      const lEm = await trackingService.linkApprovedResource(uA, { channel: 'EMAIL', resourceType: 'EMAIL', resourceId: emailId, campaignCode: 'camp-11' });
      const exFb = await trackingService.executeLinkedPublish(uA, { trackingId: lFb.id, executePublish: true });
      const exVid = await trackingService.recordPublicationReceipt(uA, { trackingId: lVid.id, actualPublishedId: 'vid_real_456', publishedUrl: 'https://facebook.com/watch/?v=456' });
      const exEm = await trackingService.executeLinkedPublish(uA, { trackingId: lEm.id, executePublish: true });
      return {
        fbPublishedId: exFb.actualPublishedId,
        vidPublishedId: exVid.actualPublishedId,
        emailStatus: exEm.publicationStatus,
        copyIntact: exFb.contentIntegrityVerified && exVid.contentIntegrityVerified && exEm.contentIntegrityVerified,
      };
    },
  },
  {
    title: '9.3 Đối chiếu hội thoại/lead/giao dịch, loại hoàn tiền & không quy doanh thu sau đăng bài',
    input: { paidFb: 3500000, refundedFb: 500000, paidEmail: 2000000, unattributedAfterPublish: 10000000, orgBRevenue: 50000000 },
    expected: {
      fbLeads: 1,
      fbConvs: 1,
      fbPaidRevenue: 3500000,
      fbRefundExcluded: 500000,
      fbUnattrExcluded: 12000000,
      campLeads: 2,
      campPaidRevenue: 5500000,
      excludesUnattributed: true,
    },
    async run(resources) {
      const { orgA, orgB, userA, uA } = await seedTenantPair(resources.db, 'c12');
      const botA = crypto.randomUUID();
      await resources.db.chatbotBot.create({ data: { id: botA, organizationId: orgA, botName: 'B12' } });
      const fbId = crypto.randomUUID();
      const emId = crypto.randomUUID();
      await resources.db.autoPost.create({
        data: { id: fbId, userId: userA, organizationId: orgA, postType: 'SPA_SALES', topic: 'T', caption: 'C', status: 'PUBLISHED', approvedAt: new Date('2026-12-16T01:00:00Z'), facebookPostId: 'fb_12', publishedAt: new Date('2026-12-16T02:00:00Z') },
      });
      await resources.db.emailCampaign.create({
        data: { id: emId, organizationId: orgA, name: 'E12', status: 'RUNNING', startedAt: new Date('2026-12-16T02:05:00Z') },
      });
      const { trackingService } = loadServices(resources.db, resources.generated);
      const lFb = await trackingService.linkApprovedResource(uA, { channel: 'FACEBOOK', resourceType: 'AUTO_POST', resourceId: fbId, campaignCode: 'camp-12' });
      const lEm = await trackingService.linkApprovedResource(uA, { channel: 'EMAIL', resourceType: 'EMAIL', resourceId: emId, campaignCode: 'camp-12' });

      const c1 = crypto.randomUUID();
      const c2 = crypto.randomUUID();
      const cUn = crypto.randomUUID();
      const cB = crypto.randomUUID();
      await resources.db.customer.createMany({
        data: [
          { id: c1, organizationId: orgA, name: 'C1' },
          { id: c2, organizationId: orgA, name: 'C2', email: 'c2@t.invalid' },
          { id: cUn, organizationId: orgA, name: 'CUn' },
          { id: cB, organizationId: orgB, name: 'CB' },
        ],
      });
      const lead1 = crypto.randomUUID();
      const lead2 = crypto.randomUUID();
      const leadUn = crypto.randomUUID();
      await resources.db.lead.createMany({
        data: [
          { id: lead1, organizationId: orgA, customerId: c1, name: 'L1', createdAt: new Date('2026-12-16T02:10:00Z') },
          { id: lead2, organizationId: orgA, customerId: c2, name: 'L2', email: 'c2@t.invalid', createdAt: new Date('2026-12-16T02:15:00Z') },
          { id: leadUn, organizationId: orgA, customerId: cUn, name: 'LUn', createdAt: new Date('2026-12-16T03:00:00Z') },
        ],
      });
      await resources.db.leadAttribution.create({
        data: { organizationId: orgA, leadId: lead1, utmSource: 'facebook', utmCampaign: 'camp-12', utmContent: lFb.trackingCode },
      });
      const ecId = crypto.randomUUID();
      await resources.db.emailContact.create({ data: { id: ecId, organizationId: orgA, email: 'c2@t.invalid' } });
      await resources.db.emailEvent.create({ data: { organizationId: orgA, campaignId: emId, contactId: ecId, type: 'CLICK' } });
      await resources.db.chatbotConversation.create({
        data: { id: crypto.randomUUID(), organizationId: orgA, botId: botA, sessionId: 's1', linkedLeadId: lead1, channel: 'messenger' },
      });
      const o1 = crypto.randomUUID();
      const oUn = crypto.randomUUID();
      const oB = crypto.randomUUID();
      await resources.db.order.createMany({
        data: [
          { id: o1, organizationId: orgA, customerId: c1, leadId: lead1, orderNumber: 'O-12-1', total: 4000000, orderedAt: new Date('2026-12-16T02:20:00Z') },
          { id: oUn, organizationId: orgA, customerId: cUn, leadId: leadUn, orderNumber: 'O-12-UN', total: 10000000, orderedAt: new Date('2026-12-16T03:10:00Z') },
          { id: oB, organizationId: orgB, customerId: cB, orderNumber: 'O-12-B', total: 50000000, orderedAt: new Date('2026-12-16T02:30:00Z') },
        ],
      });
      await resources.db.payment.createMany({
        data: [
          { organizationId: orgA, orderId: o1, amount: 3500000, status: 'COMPLETED', paidAt: new Date('2026-12-16T02:21:00Z') },
          { organizationId: orgA, orderId: o1, amount: 500000, status: 'REFUNDED', paidAt: new Date('2026-12-16T02:22:00Z') },
          { organizationId: orgA, orderId: oUn, amount: 10000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T03:11:00Z') },
          { organizationId: orgB, orderId: oB, amount: 50000000, status: 'COMPLETED', paidAt: new Date('2026-12-16T02:31:00Z') },
        ],
      });
      const so2 = crypto.randomUUID();
      await resources.db.salesOrder.create({
        data: { id: so2, organizationId: orgA, customerId: c2, code: 'SO-12-2', customerName: 'C2', status: 'COMPLETED', paymentStatus: 'PAID', total: 2000000, amountPaid: 2000000, createdAt: new Date('2026-12-16T02:25:00Z') },
      });
      await resources.db.salesPayment.create({
        data: { organizationId: orgA, orderId: so2, kind: 'PAYMENT', amount: 2000000 },
      });

      const recFb = await trackingService.reconcileTrackingLink(uA, lFb.id);
      const recCamp = await trackingService.reconcileCampaignTracking(uA, 'camp-12');
      return {
        fbLeads: recFb.reconciliation.leadsCount,
        fbConvs: recFb.reconciliation.conversationsCount,
        fbPaidRevenue: recFb.reconciliation.reconciledPaidRevenue,
        fbRefundExcluded: recFb.reconciliation.refundedExcludedRevenue,
        fbUnattrExcluded: recFb.reconciliation.postPublishBaselineContext.unattributedRevenueExcluded,
        campLeads: recCamp.deduplicatedSummary.leadsCount,
        campPaidRevenue: recCamp.deduplicatedSummary.reconciledPaidRevenue,
        excludesUnattributed: recCamp.attributionPolicy.excludesUnattributedPostPublishRevenue,
      };
    },
  },
];
