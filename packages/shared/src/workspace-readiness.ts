/**
 * Prompt 12.2 — Contract kiểm tra sẵn sàng không gian làm việc (Workspace Readiness).
 *
 * Nguyên tắc bắt buộc:
 * 1. Phân biệt rõ 3 trạng thái: accountCreated (Đã tạo tài khoản), readyToRun (Sẵn sàng chạy), hasExecuted (Đã thực thi).
 * 2. Không thêm wizard, popup hoặc đổi menu — chỉ trả về bước thiếu kèm đường dẫn tới trang/luồng hiện có.
 * 3. Không mặc định thay người dùng chấp nhận điều khoản, cấp quyền liên hệ (OPTED_IN) hay bật chiến dịch/autopilot.
 * 4. Tự điền chỉ từ dữ liệu doanh nghiệp đã cung cấp (Organization, Branch, Service/SalesProduct, Ads, CRM, EmailSegment)
 *    và luôn cho phép người dùng chỉnh sửa bằng form hiện tại.
 */

export const WORKSPACE_READINESS_VERSION = '2026.12.16-p12.2';

export type WorkspaceReadinessStepKey =
  | 'ACCOUNT_CREATED'
  | 'BUSINESS_PROFILE'
  | 'CHANNEL_CONNECTIONS'
  | 'KNOWLEDGE_BASE'
  | 'CUSTOMER_SYNC'
  | 'WORKFLOW_PREPARED_AND_APPROVED';

export type WorkspaceReadinessStepStatus = 'DONE' | 'PARTIAL' | 'MISSING';

export interface WorkspaceReadinessStep {
  key: WorkspaceReadinessStepKey;
  order: number;
  titleVi: string;
  status: WorkspaceReadinessStepStatus;
  isBlockingForRun: boolean;
  summaryVi: string;
  missingItems: string[];
  actionLabelVi: string;
  actionHref: string;
  secondaryActions?: Array<{ labelVi: string; href: string }>;
}

export interface WorkspaceReadinessFactsInput {
  organizationId: string;
  organizationName?: string | null;
  organizationPhone?: string | null;
  organizationEmail?: string | null;
  organizationAddress?: string | null;
  verifiedOwnerCount: number;
  activeBranchCount: number;
  activeServiceCount: number;
  activeProductCount: number;
  activeEmployeeCount: number;
  topServiceOrProductName?: string | null;
  topServiceOrProductPrice?: number | null;
  branchAddresses?: string[];
  // Channel connections (thật, tách khỏi Integration placeholder)
  connectedFanpageCount: number;
  activeMessengerCount: number;
  activeZaloOaCount: number;
  verifiedEmailDomainCount: number;
  connectedAdsCount: number;
  legacyPlaceholderIntegrationCount?: number;
  // Knowledge base
  ragKnowledgeBaseCount: number;
  ragDocumentCount: number;
  chatbotKnowledgeSourceCount?: number;
  connectedBotCount?: number;
  // Customer & consent sync
  activeCustomerCount: number;
  optedInMessagingContactCount: number;
  subscribedEmailContactCount: number;
  emailSegmentCount?: number;
  // Workflow, guardrail & real execution
  guardrailConfigured: boolean;
  guardrailEmergencyStop?: boolean;
  autopilotProjectCount: number;
  approvedMissionCount: number;
  executedMissionCount: number;
  publishedAutoPostCount?: number;
  activeAutomationFlowCount?: number;
  completedEmailCampaignCount?: number;
  sentAutomationLogCount?: number;
  creditAvailable?: number | null;
}

export interface WorkspaceReadinessReport {
  version: string;
  organizationId: string;
  stages: {
    accountCreated: boolean;
    readyToRun: boolean;
    hasExecuted: boolean;
  };
  lifecycleLabelVi: string;
  policyGuarantees: {
    autoAcceptedTerms: false;
    autoGrantedPermissions: false;
    autoActivatedCampaigns: false;
    noWizardOrPopupRequired: true;
    menuChanged: false;
  };
  summary: {
    totalSteps: number;
    completedSteps: number;
    missingBlockingCount: number;
  };
  steps: WorkspaceReadinessStep[];
  missingSteps: WorkspaceReadinessStep[];
  blockingSteps: WorkspaceReadinessStep[];
  prefillFromEnterpriseData: {
    organizationName: string | null;
    organizationPhone: string | null;
    organizationAddress: string | null;
    targetArea: string | null;
    productName: string | null;
    productPrice: number | null;
  };
  warnings: string[];
}

function cleanStr(v: string | null | undefined): string | null {
  const s = String(v ?? '').trim();
  return s.length ? s : null;
}

export function buildWorkspaceReadinessReport(
  facts: WorkspaceReadinessFactsInput,
): WorkspaceReadinessReport {
  const warnings: string[] = [];

  // 1. Account created
  const accountCreated =
    Boolean(cleanStr(facts.organizationName)) && facts.verifiedOwnerCount > 0;
  const stepAccount: WorkspaceReadinessStep = {
    key: 'ACCOUNT_CREATED',
    order: 1,
    titleVi: 'Tài khoản & Không gian làm việc',
    status: accountCreated ? 'DONE' : 'MISSING',
    isBlockingForRun: !accountCreated,
    summaryVi: accountCreated
      ? `Đã tạo tổ chức "${cleanStr(facts.organizationName)}" và xác thực email quản trị.`
      : 'Chưa xác thực tài khoản quản trị hoặc thiếu tên tổ chức.',
    missingItems: accountCreated ? [] : ['Xác thực email tài khoản / tên doanh nghiệp'],
    actionLabelVi: 'Kiểm tra cài đặt',
    actionHref: '/settings',
  };

  // 2. Business profile, catalog & branch
  const hasCatalog = facts.activeServiceCount > 0 || facts.activeProductCount > 0;
  const profileMissing: string[] = [];
  if (!cleanStr(facts.organizationAddress) && facts.activeBranchCount === 0) {
    profileMissing.push('Địa chỉ hoặc chi nhánh hoạt động');
  }
  if (!hasCatalog) {
    profileMissing.push('Ít nhất 1 Dịch vụ hoặc Sản phẩm đang kinh doanh');
  }
  if (facts.activeEmployeeCount === 0) {
    profileMissing.push('Nhân sự tiếp nhận lịch hẹn / tư vấn');
  }
  const profileStatus: WorkspaceReadinessStepStatus =
    profileMissing.length === 0 ? 'DONE' : hasCatalog ? 'PARTIAL' : 'MISSING';
  const stepProfile: WorkspaceReadinessStep = {
    key: 'BUSINESS_PROFILE',
    order: 2,
    titleVi: 'Hồ sơ doanh nghiệp, chi nhánh & dịch vụ/sản phẩm',
    status: profileStatus,
    isBlockingForRun: !hasCatalog,
    summaryVi:
      profileStatus === 'DONE'
        ? `${facts.activeBranchCount} chi nhánh, ${facts.activeServiceCount} dịch vụ, ${facts.activeProductCount} sản phẩm, ${facts.activeEmployeeCount} nhân sự.`
        : `Thiếu: ${profileMissing.join(', ')}.`,
    missingItems: profileMissing,
    actionLabelVi: !hasCatalog ? 'Thêm dịch vụ / sản phẩm' : 'Bổ sung cài đặt doanh nghiệp',
    actionHref: !hasCatalog ? '/appointments' : '/settings',
    secondaryActions: [
      { labelVi: 'Sản phẩm bán hàng', href: '/sales/products' },
      { labelVi: 'Cài đặt doanh nghiệp', href: '/settings' },
    ],
  };

  // 3. Real channel connections
  const realChannelCount =
    facts.connectedFanpageCount +
    facts.activeMessengerCount +
    facts.activeZaloOaCount +
    facts.verifiedEmailDomainCount +
    facts.connectedAdsCount;
  const missingChannels: string[] = [];
  if (facts.connectedFanpageCount === 0 && facts.activeMessengerCount === 0) {
    missingChannels.push('Fanpage / Messenger');
  }
  if (facts.activeZaloOaCount === 0) missingChannels.push('Zalo OA');
  if (facts.verifiedEmailDomainCount === 0) missingChannels.push('Email Domain đã xác thực');
  if (facts.connectedAdsCount === 0) missingChannels.push('Tài khoản Quảng cáo (Meta/Google)');

  if ((facts.legacyPlaceholderIntegrationCount ?? 0) > 0 && realChannelCount === 0) {
    warnings.push(
      'Bạn mới nhập thông tin ở mục Integrations cũ (placeholder); hãy kết nối kênh thật tại Tự động hóa / Đăng bài / Email / Quảng cáo.',
    );
  }

  const channelStatus: WorkspaceReadinessStepStatus =
    realChannelCount === 0
      ? 'MISSING'
      : missingChannels.length === 0
        ? 'DONE'
        : 'PARTIAL';
  const stepChannels: WorkspaceReadinessStep = {
    key: 'CHANNEL_CONNECTIONS',
    order: 3,
    titleVi: 'Kết nối kênh vận hành thật',
    status: channelStatus,
    isBlockingForRun: realChannelCount === 0,
    summaryVi:
      realChannelCount === 0
        ? 'Chưa có kênh nào ở trạng thái CONNECTED / VERIFIED.'
        : `Đã kết nối thật: Fanpage (${facts.connectedFanpageCount}), Messenger (${facts.activeMessengerCount}), Zalo OA (${facts.activeZaloOaCount}), Email Domain (${facts.verifiedEmailDomainCount}), Ads (${facts.connectedAdsCount}).`,
    missingItems: missingChannels,
    actionLabelVi: 'Kết nối kênh tin nhắn',
    actionHref: '/automation?tab=channels',
    secondaryActions: [
      { labelVi: 'Kết nối Fanpage đăng bài', href: '/auto-post?tab=channels' },
      { labelVi: 'Kết nối Quảng cáo', href: '/ads' },
      { labelVi: 'Xác thực Email Domain', href: '/email-marketing' },
    ],
  };

  // 4. Knowledge base
  const hasKbDocs = facts.ragDocumentCount > 0 || (facts.chatbotKnowledgeSourceCount ?? 0) > 0;
  const kbMissing: string[] = [];
  if (facts.ragKnowledgeBaseCount === 0 && !hasKbDocs) {
    kbMissing.push('Tạo Kho kiến thức doanh nghiệp');
  }
  if (!hasKbDocs) {
    kbMissing.push('Nạp ít nhất 1 tài liệu (bảng giá, dịch vụ, FAQ)');
  }
  const kbStatus: WorkspaceReadinessStepStatus = hasKbDocs
    ? 'DONE'
    : facts.ragKnowledgeBaseCount > 0
      ? 'PARTIAL'
      : 'MISSING';
  const stepKb: WorkspaceReadinessStep = {
    key: 'KNOWLEDGE_BASE',
    order: 4,
    titleVi: 'Nạp tri thức tư vấn & nội dung',
    status: kbStatus,
    isBlockingForRun: !hasKbDocs,
    summaryVi: hasKbDocs
      ? `${facts.ragKnowledgeBaseCount} kho tri thức · ${facts.ragDocumentCount} tài liệu RAG (${facts.chatbotKnowledgeSourceCount ?? 0} nguồn Chatbot).`
      : 'Chưa có tài liệu tri thức — AI chưa có căn cứ trả lời/viết bài.',
    missingItems: kbMissing,
    actionLabelVi: 'Nạp tri thức ngay',
    actionHref: '/settings?tab=knowledge-base',
  };

  // 5. Customer sync & explicit opt-in consent (NEVER auto-grant!)
  const hasCustomers = facts.activeCustomerCount > 0 || facts.subscribedEmailContactCount > 0;
  const hasConsentedContact =
    facts.optedInMessagingContactCount > 0 || facts.subscribedEmailContactCount > 0;
  const custMissing: string[] = [];
  if (!hasCustomers) custMissing.push('Khách hàng trong CRM hoặc Danh bạ Email');
  if (!hasConsentedContact) {
    custMissing.push('Khách có quyền liên hệ hợp lệ (OPTED_IN / SUBSCRIBED)');
  }
  if (facts.activeCustomerCount > 0 && facts.optedInMessagingContactCount === 0) {
    warnings.push(
      `CRM có ${facts.activeCustomerCount} khách nhưng chưa có danh tính nhắn tin OPTED_IN (hệ thống không tự bật quyền thay khách).`,
    );
  }
  const custStatus: WorkspaceReadinessStepStatus =
    hasCustomers && hasConsentedContact ? 'DONE' : hasCustomers ? 'PARTIAL' : 'MISSING';
  const stepCustomer: WorkspaceReadinessStep = {
    key: 'CUSTOMER_SYNC',
    order: 5,
    titleVi: 'Dữ liệu khách hàng & quyền liên hệ',
    status: custStatus,
    isBlockingForRun: !hasCustomers,
    summaryVi: hasCustomers
      ? `${facts.activeCustomerCount} khách CRM · ${facts.optedInMessagingContactCount} OPTED_IN nhắn tin · ${facts.subscribedEmailContactCount} Email SUBSCRIBED.`
      : 'Chưa có dữ liệu khách hàng để đồng bộ và chăm sóc.',
    missingItems: custMissing,
    actionLabelVi: 'Quản lý / thêm khách hàng',
    actionHref: '/customers',
    secondaryActions: [
      { labelVi: 'Danh bạ Email Marketing', href: '/email-marketing' },
      { labelVi: 'Khách tiềm năng (Leads)', href: '/leads' },
    ],
  };

  // 6. Workflow preparation, user-configured guardrail & explicit approval
  const hasWorkflowDraft = facts.autopilotProjectCount > 0 || (facts.activeAutomationFlowCount ?? 0) > 0;
  const hasApproved = facts.approvedMissionCount > 0 || (facts.activeAutomationFlowCount ?? 0) > 0;
  const hasExecuted =
    facts.executedMissionCount > 0 ||
    (facts.publishedAutoPostCount ?? 0) > 0 ||
    (facts.completedEmailCampaignCount ?? 0) > 0 ||
    (facts.sentAutomationLogCount ?? 0) > 0;

  const wfMissing: string[] = [];
  if (!facts.guardrailConfigured) wfMissing.push('Chưa thiết lập giới hạn an toàn (Guardrail) do bạn tự xác nhận');
  if (facts.guardrailEmergencyStop) wfMissing.push('Emergency Stop đang bật — cần tắt thủ công khi sẵn sàng');
  if (!hasWorkflowDraft) wfMissing.push('Chưa chuẩn bị gói nháp / quy trình đầu tiên');
  if (hasWorkflowDraft && !hasApproved) wfMissing.push('Gói nháp đang chờ bạn duyệt phiên bản/phạm vi');

  const wfStatus: WorkspaceReadinessStepStatus = hasApproved
    ? 'DONE'
    : hasWorkflowDraft || facts.guardrailConfigured
      ? 'PARTIAL'
      : 'MISSING';
  const stepWorkflow: WorkspaceReadinessStep = {
    key: 'WORKFLOW_PREPARED_AND_APPROVED',
    order: 6,
    titleVi: 'Chuẩn bị & duyệt quy trình',
    status: wfStatus,
    isBlockingForRun: !facts.guardrailConfigured || Boolean(facts.guardrailEmergencyStop),
    summaryVi: hasExecuted
      ? `Đã duyệt ${facts.approvedMissionCount} gói và thực thi ${facts.executedMissionCount} mission (${facts.publishedAutoPostCount ?? 0} bài đã đăng, ${facts.sentAutomationLogCount ?? 0} lượt automation).`
      : hasApproved
        ? `Đã duyệt ${facts.approvedMissionCount} gói/quy trình — sẵn sàng thực thi khi bạn kích hoạt.`
        : hasWorkflowDraft
          ? `Đã có ${facts.autopilotProjectCount} dự án nháp chờ bạn rà soát & duyệt.`
          : 'Chưa tạo gói nháp quy trình đầu tiên.',
    missingItems: wfMissing,
    actionLabelVi: 'Mở Marketing Autopilot',
    actionHref: '/marketing-autopilot',
  };

  if (facts.creditAvailable != null && facts.creditAvailable <= 0) {
    warnings.push('AI Credit hiện bằng 0 — các bước sinh nội dung AI sẽ không chạy cho tới khi nạp thêm.');
  }

  const steps = [
    stepAccount,
    stepProfile,
    stepChannels,
    stepKb,
    stepCustomer,
    stepWorkflow,
  ];
  const missingSteps = steps.filter((s) => s.status !== 'DONE');
  const blockingSteps = steps.filter((s) => s.isBlockingForRun);

  // Ready to run requires real profile catalog, >=1 real channel, >=1 KB doc, >=1 customer, user-set guardrail (not emergencyStop), and verified account!
  const readyToRun =
    accountCreated &&
    hasCatalog &&
    realChannelCount > 0 &&
    hasKbDocs &&
    hasCustomers &&
    !facts.guardrailEmergencyStop;

  let lifecycleLabelVi = 'Đã tạo tài khoản (chưa đủ điều kiện chạy)';
  if (hasExecuted) lifecycleLabelVi = 'Đã thực thi quy trình thật';
  else if (readyToRun) lifecycleLabelVi = 'Sẵn sàng chạy (đủ kênh, tri thức, khách & dữ liệu nền)';

  const targetArea =
    cleanStr(facts.organizationAddress) ??
    facts.branchAddresses?.map(cleanStr).find(Boolean) ??
    null;

  return {
    version: WORKSPACE_READINESS_VERSION,
    organizationId: facts.organizationId,
    stages: {
      accountCreated,
      readyToRun,
      hasExecuted,
    },
    lifecycleLabelVi,
    policyGuarantees: {
      autoAcceptedTerms: false,
      autoGrantedPermissions: false,
      autoActivatedCampaigns: false,
      noWizardOrPopupRequired: true,
      menuChanged: false,
    },
    summary: {
      totalSteps: steps.length,
      completedSteps: steps.filter((s) => s.status === 'DONE').length,
      missingBlockingCount: blockingSteps.length,
    },
    steps,
    missingSteps,
    blockingSteps,
    prefillFromEnterpriseData: {
      organizationName: cleanStr(facts.organizationName),
      organizationPhone: cleanStr(facts.organizationPhone),
      organizationAddress: cleanStr(facts.organizationAddress),
      targetArea,
      productName: cleanStr(facts.topServiceOrProductName),
      productPrice:
        facts.topServiceOrProductPrice != null && facts.topServiceOrProductPrice > 0
          ? facts.topServiceOrProductPrice
          : null,
    },
    warnings,
  };
}
