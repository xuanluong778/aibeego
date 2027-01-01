/**
 * Bộ cấu hình / template quy trình có phiên bản cho Doanh nghiệp vừa và nhỏ (SME đa ngành):
 * 1. sme-general-marketing-v1: Mặc định đa ngành (Tư vấn, Bán hàng, Chăm sóc tự động)
 * 2. service-appointment-v1: Nhóm Dịch vụ đặt lịch (Phòng khám, Nha khoa, Tư vấn, Salon/Spa, Bảo dưỡng...)
 * 3. retail-ecommerce-v1: Nhóm Bán lẻ, Cửa hàng & Thương mại điện tử
 * (Giữ alias spa-appointment-v1 cho tương thích ngược dữ liệu cũ).
 */

import type { AutopilotCapacityCheck } from './marketing-autopilot-approval';

export const VERTICAL_TEMPLATE_CATALOG_VERSION = '2026.12.16-v2-sme';

export type VerticalTemplateStageKey =
  | 'SCREENING'
  | 'CONSULTATION'
  | 'QUOTATION'
  | 'BOOKING'
  | 'APPOINTMENT_REMINDER'
  | 'POST_PURCHASE_CARE';

export interface VerticalAutomationDraftBlueprint {
  key: string;
  stage: VerticalTemplateStageKey;
  stageLabelVi: string;
  flowNameVi: string;
  triggerType:
    'LEAD_CREATED' | 'APPOINTMENT_CREATED' | 'APPOINTMENT_24H_BEFORE' | 'ORDER_COMPLETED';
  channel: 'ZALO' | 'MESSENGER';
  delayMinutes: number;
  templateNameVi: string;
  templateBody: string;
  variables: string[];
  defaultIsActive: false;
  defaultIsPaused: true;
  defaultApprovalStatus: 'DRAFT';
  stopConditions: string[];
}

export interface VerticalTemplatePackDefinition {
  id:
    | 'sme-general-marketing-v1'
    | 'service-appointment-v1'
    | 'retail-ecommerce-v1'
    | 'spa-appointment-v1';
  version: string;
  verticalCode: 'SME_GENERAL' | 'SERVICE_APPOINTMENT' | 'RETAIL_ECOMMERCE' | 'SPA_APPOINTMENT';
  nameVi: string;
  targetSegmentVi: string;
  stages: Array<{
    key: VerticalTemplateStageKey;
    order: number;
    titleVi: string;
    summaryVi: string;
  }>;
  screeningQuestions: Array<{
    id: string;
    questionVi: string;
    purposeVi: string;
    required: boolean;
  }>;
  consultationGuide: {
    toneVi: string;
    openingLineTemplate: string;
    keyPointsVi: string[];
    complianceNotesVi: string[];
  };
  quotationTemplate: {
    headerTemplate: string;
    lineItemTemplate: string;
    footerNoteVi: string;
    variables: string[];
  };
  automationBlueprints: VerticalAutomationDraftBlueprint[];
}

function makeStandardStages(bookingTitle: string, reminderTitle: string) {
  return [
    {
      key: 'SCREENING' as const,
      order: 1,
      titleVi: 'Câu hỏi sàng lọc nhu cầu',
      summaryVi:
        'Thu thập nhu cầu chính, sản phẩm/dịch vụ quan tâm, ngân sách dự kiến và khung giờ liên hệ.',
    },
    {
      key: 'CONSULTATION' as const,
      order: 2,
      titleVi: 'Tư vấn theo tri thức doanh nghiệp',
      summaryVi:
        'Gợi ý giải pháp dựa trên danh mục sản phẩm/dịch vụ & tài liệu KB riêng của chính doanh nghiệp.',
    },
    {
      key: 'QUOTATION' as const,
      order: 3,
      titleVi: 'Báo giá nháp theo danh mục riêng',
      summaryVi:
        'Điền từ danh mục sản phẩm/dịch vụ nội bộ của doanh nghiệp (hoặc giữ placeholder để bạn tự nhập).',
    },
    {
      key: 'BOOKING' as const,
      order: 4,
      titleVi: bookingTitle,
      summaryVi:
        'Đối chiếu tồn kho sản phẩm, nhân sự hoặc lịch hẹn 7 ngày tới trước khi chốt bước tiếp theo.',
    },
    {
      key: 'APPOINTMENT_REMINDER' as const,
      order: 5,
      titleVi: reminderTitle,
      summaryVi:
        'Nhắc lịch hoặc theo dõi báo giá qua Zalo/Messenger ở trạng thái tắt chờ duyệt thủ công.',
    },
    {
      key: 'POST_PURCHASE_CARE' as const,
      order: 6,
      titleVi: 'Chăm sóc sau mua & giữ chân khách',
      summaryVi:
        'Hướng dẫn sử dụng, hỏi mức độ hài lòng và dừng ngay nếu khách phản hồi, khiếu nại hoặc opt-out.',
    },
  ];
}

export const SME_GENERAL_TEMPLATE_PACK: VerticalTemplatePackDefinition = {
  id: 'sme-general-marketing-v1',
  version: '1.0.0',
  verticalCode: 'SME_GENERAL',
  nameVi: 'Gói Marketing Automation SME (Đa ngành)',
  targetSegmentVi:
    'Doanh nghiệp vừa & nhỏ thuộc mọi ngành nghề (Bán hàng, Dịch vụ, B2B, Đào tạo, Gia dụng...)',
  stages: makeStandardStages(
    'Chốt hẹn tư vấn / Giữ đơn & kiểm tra năng lực',
    'Nhắc hẹn / Theo dõi phản hồi báo giá (nháp chờ duyệt)',
  ),
  screeningQuestions: [
    {
      id: 'q-need',
      questionVi: 'Anh/chị đang tìm hiểu sản phẩm hoặc dịch vụ nào của bên em ạ?',
      purposeVi: 'Xác định đúng nhu cầu trong danh mục của doanh nghiệp.',
      required: true,
    },
    {
      id: 'q-scope',
      questionVi:
        'Mục tiêu sử dụng hoặc yêu cầu cụ thể của mình (số lượng, quy mô, thời điểm cần) là gì ạ?',
      purposeVi: 'Phân loại mức độ phù hợp trước khi tư vấn & báo giá.',
      required: true,
    },
    {
      id: 'q-contact-time',
      questionVi:
        'Anh/chị tiện trao đổi hoặc nhận tư vấn vào khung giờ nào để bộ phận chuyên trách hỗ trợ nhanh nhất ạ?',
      purposeVi: 'Chốt khung giờ phản hồi phù hợp năng lực đội ngũ.',
      required: true,
    },
  ],
  consultationGuide: {
    toneVi: 'Chuyên nghiệp, rõ ràng, đúng dữ liệu thật của doanh nghiệp',
    openingLineTemplate:
      'Chào {{customer_name}}, cảm ơn anh/chị đã liên hệ {{organization_name}}. Bên em xin hỏi nhanh vài thông tin để tư vấn đúng nhu cầu nhất ạ.',
    keyPointsVi: [
      'Chỉ giới thiệu sản phẩm, dịch vụ, chính sách bảo hành/giao nhận có trong danh mục & KB của chính doanh nghiệp.',
      'Nếu khách hỏi yêu cầu đặc thù ngoài KB, chuyển nhân viên phụ trách tiếp nhận.',
      'Đề xuất báo giá và lịch hẹn/đơn hàng dựa trên tồn kho hoặc lịch nhân sự thực tế.',
    ],
    complianceNotesVi: [
      'Không đưa ra cam kết quá mức hoặc bịa thông số.',
      'Không tự điền giá hoặc khuyến mãi của doanh nghiệp khác.',
    ],
  },
  quotationTemplate: {
    headerTemplate: 'BÁO GIÁ DỰ KIẾN — {{organization_name}}',
    lineItemTemplate:
      '- Hạng mục: {{service_name}} | Giá niêm yết: {{price_vnd}}đ | Địa điểm: {{branch_address}}',
    footerNoteVi:
      'Báo giá nháp từ danh mục của {{organization_name}}; vui lòng kiểm tra điều kiện áp dụng trước khi gửi khách.',
    variables: ['organization_name', 'service_name', 'price_vnd', 'branch_address'],
  },
  automationBlueprints: [
    {
      key: 'sme-screening',
      stage: 'SCREENING',
      stageLabelVi: 'Tiếp nhận & Sàng lọc nhu cầu',
      flowNameVi: '[SME v1.0.0] Nháp — Chào & sàng lọc khách mới đa kênh',
      triggerType: 'LEAD_CREATED',
      channel: 'ZALO',
      delayMinutes: 5,
      templateNameVi: '[SME v1.0.0] Nháp — Chào & hỏi nhu cầu ban đầu',
      templateBody:
        'Chào {{customer_name}}, {{organization_name}} đã nhận thông tin quan tâm {{service_name}}. Anh/chị cần tư vấn chi tiết phần nào hoặc muốn nhận báo giá vào khung giờ nào ạ?',
      variables: ['customer_name', 'organization_name', 'service_name'],
      defaultIsActive: false,
      defaultIsPaused: true,
      defaultApprovalStatus: 'DRAFT',
      stopConditions: ['CUSTOMER_REPLIED', 'CUSTOMER_OPTED_OUT', 'HUMAN_TAKEOVER'],
    },
    {
      key: 'sme-booking-confirm',
      stage: 'QUOTATION',
      stageLabelVi: 'Xác nhận lịch hẹn / tư vấn',
      flowNameVi: '[SME v1.0.0] Nháp — Xác nhận lịch hẹn & báo giá dự kiến',
      triggerType: 'APPOINTMENT_CREATED',
      channel: 'ZALO',
      delayMinutes: 0,
      templateNameVi: '[SME v1.0.0] Nháp — Xác nhận lịch hẹn & thông tin tư vấn',
      templateBody:
        '{{organization_name}} xác nhận lịch tư vấn/trải nghiệm {{service_name}} (giá tham khảo {{price_vnd}}đ) vào {{appointment_time}} tại {{branch_address}}.',
      variables: [
        'organization_name',
        'service_name',
        'price_vnd',
        'appointment_time',
        'branch_address',
      ],
      defaultIsActive: false,
      defaultIsPaused: true,
      defaultApprovalStatus: 'DRAFT',
      stopConditions: ['CUSTOMER_OPTED_OUT', 'CUSTOMER_COMPLAINT', 'HUMAN_TAKEOVER'],
    },
    {
      key: 'sme-reminder-24h',
      stage: 'APPOINTMENT_REMINDER',
      stageLabelVi: 'Nhắc lịch trước 24h',
      flowNameVi: '[SME v1.0.0] Nháp — Nhắc lịch hẹn / trao đổi trước 24 giờ',
      triggerType: 'APPOINTMENT_24H_BEFORE',
      channel: 'ZALO',
      delayMinutes: 0,
      templateNameVi: '[SME v1.0.0] Nháp — Nhắc lịch trước 24h',
      templateBody:
        'Chào {{customer_name}}, {{organization_name}} nhắc anh/chị lịch {{service_name}} vào {{appointment_time}} tại {{branch_address}}. Nếu cần đổi giờ hãy nhắn lại cho bên em nhé.',
      variables: [
        'customer_name',
        'organization_name',
        'service_name',
        'appointment_time',
        'branch_address',
      ],
      defaultIsActive: false,
      defaultIsPaused: true,
      defaultApprovalStatus: 'DRAFT',
      stopConditions: ['CUSTOMER_REPLIED', 'CUSTOMER_OPTED_OUT', 'CUSTOMER_COMPLAINT'],
    },
    {
      key: 'sme-post-purchase',
      stage: 'POST_PURCHASE_CARE',
      stageLabelVi: 'Chăm sóc sau mua',
      flowNameVi: '[SME v1.0.0] Nháp — Hướng dẫn & chăm sóc sau mua hàng/dịch vụ',
      triggerType: 'ORDER_COMPLETED',
      channel: 'ZALO',
      delayMinutes: 1440,
      templateNameVi: '[SME v1.0.0] Nháp — Hỏi thăm hài lòng sau mua',
      templateBody:
        'Cảm ơn {{customer_name}} đã tin tưởng {{service_name}} của {{organization_name}}. Nếu anh/chị cần hướng dẫn sử dụng hoặc hỗ trợ bảo hành, nhắn ngay cho bên em nhé.',
      variables: ['customer_name', 'service_name', 'organization_name'],
      defaultIsActive: false,
      defaultIsPaused: true,
      defaultApprovalStatus: 'DRAFT',
      stopConditions: [
        'CUSTOMER_REPLIED',
        'CUSTOMER_OPTED_OUT',
        'CUSTOMER_COMPLAINT',
        'HUMAN_TAKEOVER',
      ],
    },
  ],
};

export const SERVICE_APPOINTMENT_TEMPLATE_PACK: VerticalTemplatePackDefinition = {
  ...SME_GENERAL_TEMPLATE_PACK,
  id: 'service-appointment-v1',
  version: '1.0.0',
  verticalCode: 'SERVICE_APPOINTMENT',
  nameVi: 'Gói quy trình Dịch vụ đặt lịch (Phòng khám, Nha khoa, Tư vấn, Salon, Bảo dưỡng...)',
  targetSegmentVi: 'Doanh nghiệp cung cấp dịch vụ theo lịch hẹn / chi nhánh / chuyên viên phục vụ',
  stages: makeStandardStages(
    'Đặt lịch & kiểm tra năng lực phục vụ',
    'Nhắc lịch hẹn tự động trước 24h (nháp chờ duyệt)',
  ),
};

export const RETAIL_ECOMMERCE_TEMPLATE_PACK: VerticalTemplatePackDefinition = {
  ...SME_GENERAL_TEMPLATE_PACK,
  id: 'retail-ecommerce-v1',
  version: '1.0.0',
  verticalCode: 'RETAIL_ECOMMERCE',
  nameVi: 'Gói quy trình Bán lẻ, Cửa hàng & Thương mại điện tử',
  targetSegmentVi: 'Cửa hàng, chuỗi bán lẻ, thương hiệu D2C / TMĐT quản lý sản phẩm & đơn hàng',
  stages: makeStandardStages(
    'Giữ đơn & kiểm tra tồn kho thực tế',
    'Nhắc hoàn tất đơn / theo dõi báo giá (nháp chờ duyệt)',
  ),
  screeningQuestions: [
    {
      id: 'q-product',
      questionVi: 'Anh/chị đang quan tâm dòng sản phẩm hoặc phiên bản nào ạ?',
      purposeVi: 'Khớp đúng SKU trong bảng SalesProduct & kiểm tra tồn kho.',
      required: true,
    },
    {
      id: 'q-qty-area',
      questionVi:
        'Mình cần số lượng bao nhiêu và khu vực nhận hàng ở đâu để bên em báo phí & thời gian giao ạ?',
      purposeVi: 'Kiểm tra tồn kho và ước tính giao nhận chính xác.',
      required: true,
    },
    {
      id: 'q-support',
      questionVi:
        'Anh/chị cần bên em tư vấn thêm về thông số, bảo hành hay ưu đãi theo số lượng không ạ?',
      purposeVi: 'Tối ưu chuyển đổi chốt đơn.',
      required: false,
    },
  ],
};

/** Compat alias để dữ liệu/AuditLog/test gắn nhãn spa-appointment-v1 không gãy. */
export const SPA_APPOINTMENT_TEMPLATE_PACK: VerticalTemplatePackDefinition = {
  ...SERVICE_APPOINTMENT_TEMPLATE_PACK,
  id: 'spa-appointment-v1',
  verticalCode: 'SPA_APPOINTMENT',
  nameVi: 'Gói quy trình Spa & Dịch vụ có lịch hẹn',
  targetSegmentVi: 'Spa chăm sóc da / Thẩm mỹ quy mô 1–3 cơ sở (luồng đặt lịch lặp lại)',
};

export const PUBLIC_VERTICAL_TEMPLATE_PACKS: VerticalTemplatePackDefinition[] = [
  SME_GENERAL_TEMPLATE_PACK,
  SERVICE_APPOINTMENT_TEMPLATE_PACK,
  RETAIL_ECOMMERCE_TEMPLATE_PACK,
];

export const VERTICAL_TEMPLATE_PACKS: VerticalTemplatePackDefinition[] = [
  ...PUBLIC_VERTICAL_TEMPLATE_PACKS,
  SPA_APPOINTMENT_TEMPLATE_PACK,
];

export interface VerticalTemplateTenantFacts {
  organizationId: string;
  organizationName: string;
  branchAddress?: string | null;
  branchCount: number;
  services: Array<{
    id: string;
    name: string;
    price: number;
    durationMinutes: number;
  }>;
  employeeCount: number;
  ragDocumentCount: number;
  capacityCheck: AutopilotCapacityCheck;
  appliedRecords: Array<{
    packId?: string;
    version: string;
    appliedAt: string;
  }>;
}

export interface VerticalTemplatePreviewResult {
  catalogVersion: string;
  pack: VerticalTemplatePackDefinition;
  organizationId: string;
  policyGuarantees: {
    outboundDraftOnly: true;
    autoActivatedFlows: false;
    autoApprovedTemplates: false;
    crossTenantDataCopied: false;
  };
  capacityCheck: AutopilotCapacityCheck;
  capacityAssessmentVi: string;
  quotationPreview: {
    sourceOrganizationId: string;
    requiresPriceConfirmation: boolean;
    sourceNoteVi: string;
    items: Array<{
      serviceId: string;
      serviceName: string;
      priceVnd: number;
      durationMinutes: number;
      renderedLine: string;
    }>;
  };
  alreadyAppliedCurrentVersion: boolean;
  appliedVersions: string[];
}

export function getVerticalTemplatePack(
  packId: string = SME_GENERAL_TEMPLATE_PACK.id,
): VerticalTemplatePackDefinition | null {
  return VERTICAL_TEMPLATE_PACKS.find((p) => p.id === packId) ?? null;
}

export function buildVerticalTemplatePreview(input: {
  pack: VerticalTemplatePackDefinition;
  tenantFacts: VerticalTemplateTenantFacts;
}): VerticalTemplatePreviewResult {
  const { pack, tenantFacts } = input;
  const branchText =
    (tenantFacts.branchAddress || '').trim() ||
    (tenantFacts.branchCount > 0
      ? `${tenantFacts.branchCount} chi nhánh của doanh nghiệp`
      : '{{branch_address}}');

  const items = tenantFacts.services.map((s) => ({
    serviceId: s.id,
    serviceName: s.name,
    priceVnd: s.price,
    durationMinutes: s.durationMinutes,
    renderedLine:
      s.durationMinutes > 0
        ? `- ${s.name} (${s.durationMinutes} phút) | Giá tham khảo: ${s.price.toLocaleString('vi-VN')}đ | Địa điểm: ${branchText}`
        : `- ${s.name} | Giá tham khảo: ${s.price.toLocaleString('vi-VN')}đ | Địa điểm: ${branchText}`,
  }));

  const requiresPriceConfirmation = items.length === 0;
  const sourceNoteVi = requiresPriceConfirmation
    ? 'Doanh nghiệp chưa khai báo dịch vụ/sản phẩm nội bộ — giữ nguyên placeholder để bạn tự nhập giá, không sao chép dữ liệu từ doanh nghiệp khác.'
    : `Báo giá tạo từ ${items.length} dịch vụ/sản phẩm riêng của tổ chức hiện tại (${tenantFacts.organizationName}).`;

  const sched = tenantFacts.capacityCheck.scheduleAvailability;
  const inv = tenantFacts.capacityCheck.inventory;
  let capacityAssessmentVi = sched.message;
  if (pack.verticalCode === 'RETAIL_ECOMMERCE' && inv.checked && inv.status !== 'NO_DATA') {
    capacityAssessmentVi = inv.message;
  } else if (sched.status === 'NO_DATA') {
    capacityAssessmentVi =
      inv.status !== 'NO_DATA'
        ? inv.message
        : 'Chưa có dữ liệu dịch vụ, sản phẩm hoặc nhân sự để kiểm tra năng lực phục vụ; vẫn cho phép tạo bản nháp nhưng cần bổ sung trước khi bật chạy.';
  } else if (sched.status === 'CONFLICT_OR_FULL') {
    capacityAssessmentVi = `Cảnh báo quá tải/thiếu nhân sự: ${sched.message}`;
  } else if (sched.status === 'LIMITED') {
    capacityAssessmentVi = `Năng lực phục vụ hạn chế: ${sched.message}`;
  }

  const appliedForPack = tenantFacts.appliedRecords.filter(
    (r) => !r.packId || r.packId === pack.id,
  );
  const appliedVersions = Array.from(new Set(appliedForPack.map((r) => r.version)));

  return {
    catalogVersion: VERTICAL_TEMPLATE_CATALOG_VERSION,
    pack,
    organizationId: tenantFacts.organizationId,
    policyGuarantees: {
      outboundDraftOnly: true,
      autoActivatedFlows: false,
      autoApprovedTemplates: false,
      crossTenantDataCopied: false,
    },
    capacityCheck: tenantFacts.capacityCheck,
    capacityAssessmentVi,
    quotationPreview: {
      sourceOrganizationId: tenantFacts.organizationId,
      requiresPriceConfirmation,
      sourceNoteVi,
      items,
    },
    alreadyAppliedCurrentVersion: appliedVersions.includes(pack.version),
    appliedVersions,
  };
}
