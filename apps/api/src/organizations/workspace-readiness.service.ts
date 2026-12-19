import { Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkspaceReadinessReport, type WorkspaceReadinessReport } from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkspaceReadinessService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Prompt 12.2 — Kiểm tra readiness chỉ-đọc toàn bộ luồng:
   * Đăng ký -> Kết nối kênh -> Nạp tri thức -> Đồng bộ khách -> Chuẩn bị & duyệt quy trình.
   * Tuyệt đối không tự chấp nhận điều khoản, không tự cấp OPTED_IN và không tự bật chiến dịch.
   */
  async evaluateWorkspaceReadiness(organizationId: string): Promise<WorkspaceReadinessReport> {
    const org = await this.prisma.organization.findFirst({
      where: { id: organizationId },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        address: true,
        branches: { where: { isActive: true }, select: { id: true, address: true }, take: 20 },
      },
    });
    if (!org) throw new NotFoundException('Organization không tồn tại');

    const [
      verifiedOwnerCount,
      activeServiceRows,
      activeProductRows,
      activeEmployeeCount,
      connectedFanpageCount,
      messagingConns,
      verifiedEmailDomainCount,
      connectedAdsCount,
      legacyPlaceholderIntegrationCount,
      ragKnowledgeBaseCount,
      ragDocumentCount,
      chatbotKnowledgeSourceCount,
      connectedBotCount,
      activeCustomerCount,
      optedInMessagingContactCount,
      subscribedEmailContactCount,
      emailSegmentCount,
      guardrail,
      autopilotProjectCount,
      approvedMissionCount,
      executedMissionCount,
      publishedAutoPostCount,
      activeAutomationFlowCount,
      completedEmailCampaignCount,
      sentAutomationLogCount,
      wallet,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { organizationId, isActive: true, emailVerifiedAt: { not: null } },
      }),
      this.prisma.service.findMany({
        where: { organizationId, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, price: true },
      }),
      this.prisma.salesProduct.findMany({
        where: { organizationId, isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, price: true },
      }),
      this.prisma.employee.count({ where: { organizationId, isActive: true } }),
      this.prisma.autoPostFacebookPage.count({
        where: { connection: { organizationId, status: 'CONNECTED' } },
      }),
      this.prisma.messagingChannelConnection.findMany({
        where: {
          organizationId,
          status: 'ACTIVE',
          isPaused: false,
        },
        select: { providerKind: true },
      }),
      this.prisma.emailSenderDomain.count({
        where: { organizationId, status: 'VERIFIED' },
      }),
      this.prisma.adConnection.count({
        where: { organizationId, status: 'CONNECTED', provider: { in: ['META', 'GOOGLE'] } },
      }),
      this.prisma.integration.count({
        where: { organizationId, status: 'ACTIVE' },
      }),
      this.prisma.ragKnowledgeBase.count({ where: { organizationId } }),
      this.prisma.ragKbDocument.count({ where: { organizationId } }),
      this.prisma.chatbotKnowledgeSource.count({ where: { organizationId } }),
      this.prisma.chatbotBot.count({ where: { organizationId, status: 'ACTIVE' } }),
      this.prisma.customer.count({
        where: { organizationId, isActive: true, mergedIntoId: null },
      }),
      this.prisma.messagingContactIdentity.count({
        where: {
          organizationId,
          mergedIntoId: null,
          optedOut: false,
          isBlocked: false,
          consentStatus: 'OPTED_IN',
        },
      }),
      this.prisma.emailContact.count({
        where: { organizationId, status: 'SUBSCRIBED' },
      }),
      this.prisma.emailSegment.count({ where: { organizationId } }),
      this.prisma.marketingAutopilotGuardrail.findUnique({
        where: { organizationId },
        select: { id: true, emergencyStop: true },
      }),
      this.prisma.marketingAutopilotProject.count({ where: { organizationId } }),
      this.prisma.marketingMissionApproval.count({
        where: { organizationId },
      }),
      this.prisma.marketingMissionApproval.count({
        where: { organizationId, runStatus: 'COMPLETED' },
      }),
      this.prisma.autoPost.count({
        where: { organizationId, status: 'PUBLISHED' },
      }),
      this.prisma.automationFlow.count({
        where: { organizationId, isActive: true, isPaused: false },
      }),
      this.prisma.emailCampaign.count({
        where: { organizationId, status: 'COMPLETED' },
      }),
      this.prisma.automationLog.count({
        where: { organizationId, status: 'SENT' },
      }),
      this.prisma.creditWallet.findUnique({
        where: { organizationId },
        select: { balance: true, reservedBalance: true },
      }),
    ]);

    const activeMessengerCount = messagingConns.filter(
      (c) => c.providerKind === 'MESSENGER',
    ).length;
    const activeZaloOaCount = messagingConns.filter(
      (c) => c.providerKind === 'ZALO_OA' || c.providerKind === 'ZBS_TEMPLATE',
    ).length;

    const topItem = activeServiceRows[0] ?? activeProductRows[0] ?? null;
    const creditAvailable = wallet
      ? Math.max(0, Number(wallet.balance) - Number(wallet.reservedBalance))
      : null;

    return buildWorkspaceReadinessReport({
      organizationId: org.id,
      organizationName: org.name,
      organizationPhone: org.phone,
      organizationEmail: org.email,
      organizationAddress: org.address,
      verifiedOwnerCount,
      activeBranchCount: org.branches.length,
      activeServiceCount: activeServiceRows.length,
      activeProductCount: activeProductRows.length,
      activeEmployeeCount,
      topServiceOrProductName: topItem?.name ?? null,
      topServiceOrProductPrice: topItem ? Number(topItem.price) : null,
      branchAddresses: org.branches.map((b) => b.address).filter((a): a is string => Boolean(a)),
      connectedFanpageCount,
      activeMessengerCount,
      activeZaloOaCount,
      verifiedEmailDomainCount,
      connectedAdsCount,
      legacyPlaceholderIntegrationCount,
      ragKnowledgeBaseCount,
      ragDocumentCount,
      chatbotKnowledgeSourceCount,
      connectedBotCount,
      activeCustomerCount,
      optedInMessagingContactCount,
      subscribedEmailContactCount,
      emailSegmentCount,
      guardrailConfigured: Boolean(guardrail),
      guardrailEmergencyStop: Boolean(guardrail?.emergencyStop),
      autopilotProjectCount,
      approvedMissionCount,
      executedMissionCount,
      publishedAutoPostCount,
      activeAutomationFlowCount,
      completedEmailCampaignCount,
      sentAutomationLogCount,
      creditAvailable,
    });
  }
}
