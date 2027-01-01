import { DEFAULT_SALES_REPORT_TIMEZONE, resolveSalesReportRange } from './sales-report-time';
import type { TransactionSourceModel } from './transaction-events';

/**
 * Prompt 11.1 — Chốt định nghĩa (Contract) các chỉ số báo cáo hiện có.
 *
 * Nguyên tắc bắt buộc:
 * 1. Tách bạch tuyệt đối 3 khái niệm tài chính: Dòng tiền (CASH_FLOW), Doanh thu ghi nhận (RECOGNIZED_REVENUE), Giá trị đơn (ORDER_VALUE).
 * 2. Không dùng danh sách phân trang (take/pageSize/slice) để tính tổng hoặc tỷ lệ toàn tổ chức.
 * 3. Loại trừ hoàn toàn PLATFORM_BILLING (PaymentOrder / CreditTransaction của Aibeego) khỏi mọi chỉ số bán hàng/khách hàng.
 * 4. Mọi kỳ đo phải quy chiếu theo IANA timezone tổ chức (Organization.salesReportTimezone, mặc định Asia/Ho_Chi_Minh), truy vấn [fromUtc, toUtc].
 * 5. Dữ liệu thiếu/trùng phải được chống trùng theo khóa định danh gốc và tách nhóm UNKNOWN/thiếu nguồn, không tự chế số 0 hay xóa mẫu số.
 */

export const REPORTING_CONTRACT_VERSION = '2026.12.16-p11.1';

export type ReportingKpiKey =
  | 'QUOTE_TO_PURCHASE_RATE'
  | 'BOOKING_TO_ARRIVAL_RATE'
  | 'REPURCHASE_RATE'
  | 'NET_REVENUE_AFTER_RETURNS'
  | 'RELATED_COSTS';

export type FinancialConceptKey = 'CASH_FLOW' | 'RECOGNIZED_REVENUE' | 'ORDER_VALUE';

export type PaginationAuditStatus = 'UNPAGINATED_OK' | 'FORBIDDEN_PAGINATED_TOTAL';

export interface FinancialConceptSpec {
  key: FinancialConceptKey;
  titleVi: string;
  meaningVi: string;
  sources: string[];
  timeAnchor: string;
  includesUnpaidOrCod: boolean;
  includesRefunds: string;
  excludes: string[];
  mustNotConfuseWith: string;
}

export interface KpiContractSpec {
  key: ReportingKpiKey;
  titleVi: string;
  category: 'CONVERSION' | 'RETENTION' | 'REVENUE' | 'COST';
  primaryConcept: FinancialConceptKey | 'FUNNEL_RATE' | 'COST_ACCRUAL';
  sources: {
    primaryModels: string[];
    excludedModels: string[];
    existingServices: string[];
  };
  numerator: {
    formulaVi: string;
    dedupeKey: string;
    inclusionRules: string[];
    exclusionRules: string[];
  };
  denominator: {
    formulaVi: string;
    dedupeKey: string;
    inclusionRules: string[];
    exclusionRules: string[];
    zeroDenominatorResult: null;
  };
  periodAndTimezone: {
    anchorTimestamp: string;
    fallbackTimestamp: string;
    defaultTimeZone: string;
    rangeResolver: string;
  };
  missingAndDuplicateHandling: {
    duplicateRule: string;
    missingIdentityRule: string;
    missingTimestampRule: string;
    partialOrRefundRule: string;
  };
  paginationProhibition: {
    allowed: false;
    ruleVi: string;
    disallowedFields: string[];
  };
}

export const FINANCIAL_TRIO_CONTRACT: Record<FinancialConceptKey, FinancialConceptSpec> = {
  CASH_FLOW: {
    key: 'CASH_FLOW',
    titleVi: 'Dòng tiền thực thu / thực chi (Cash Flow)',
    meaningVi:
      'Tiền khách hàng đã thực sự thanh toán hoặc spa đã thực sự chi hoàn trả trong kỳ đo, phản ánh biến động tiền mặt/ngân hàng.',
    sources: [
      'Payment (status COMPLETED / REFUNDED thực chi, nối Order của khách hàng)',
      'SalesPayment (kind PAYMENT / REFUND, nối SalesOrder của khách hàng)',
    ],
    timeAnchor: 'paidAt (UTC instant thuộc [fromUtc, toUtc] theo timezone tổ chức)',
    includesUnpaidOrCod: false,
    includesRefunds:
      'Trừ trực tiếp khoản thực hoàn (SalesPayment.REFUND hoặc Payment hoàn tiền đã chi) theo ngày chi hoàn paidAt; dòng ròng netCashCollected = collected - refunded.',
    excludes: [
      'Đơn COD chưa thu hộ (paymentMethod=COD, amountPaid=0, paymentStatus=UNPAID)',
      'Payment PENDING hoặc FAILED',
      'refundObligationSuggested trên SalesReturn khi chưa phát sinh bút toán chi hoàn thực tế',
      'PaymentOrder / CreditTransaction (billing nền tảng Aibeego)',
    ],
    mustNotConfuseWith:
      'Không đồng nhất với Giá trị đơn (chưa thu vẫn có giá trị đơn) hoặc Doanh thu ghi nhận theo ngày xuất kho/xác nhận trả hàng.',
  },
  RECOGNIZED_REVENUE: {
    key: 'RECOGNIZED_REVENUE',
    titleVi: 'Doanh thu ghi nhận sau hoàn trả (Net Recognized Revenue)',
    meaningVi:
      'Giá trị hàng hóa/dịch vụ đã cung ứng hoặc xuất giao hợp lệ trong kỳ đo sau khi đã trừ giảm giá, giá trị hàng trả lại và các khoản hoàn tiền tương ứng.',
    sources: [
      'SalesOrder (exportedAt, status not DRAFT/CANCELLED, items.quantity - items.returnedQty)',
      'SalesReturn (status CONFIRMED, confirmedAt, allocationSnapshot.totals.revenueReversal)',
      'Order + Payment (dịch vụ/đơn tài chính đã thanh toán hợp lệ, loại CANCELLED & REFUNDED)',
    ],
    timeAnchor:
      'Bán hàng: SalesOrder.exportedAt trừ SalesReturn.confirmedAt; Dịch vụ/Tài chính: Order.orderedAt / Payment.paidAt hợp lệ theo timezone tổ chức.',
    includesUnpaidOrCod: false,
    includesRefunds:
      'Trừ tỷ lệ returnedQty/returnRevenueReversal trên SalesReturn và trừ khoản hoàn trên Order/Payment (chống trừ hai lần khi Payment đổi trạng thái sang REFUNDED).',
    excludes: [
      'Đơn DRAFT, đơn CANCELLED trước khi cung ứng/thu tiền',
      'PaymentOrder / CreditTransaction (billing nền tảng Aibeego)',
      'Đơn COD bị hủy/chưa đối soát hoàn thành nếu chưa phát sinh giao dịch thu thực tế hoặc xuất giao hợp lệ',
    ],
    mustNotConfuseWith:
      'Có thể lệch kỳ với Dòng tiền khi khách đặt cọc kỳ trước nhưng xuất hàng/sử dụng kỳ này, hoặc trả góp nhiều lần.',
  },
  ORDER_VALUE: {
    key: 'ORDER_VALUE',
    titleVi: 'Giá trị đơn hàng tạo trong kỳ (Order Value / GMV đặt)',
    meaningVi:
      'Tổng giá trị ghi nhận trên chứng từ đơn hàng được tạo trong kỳ đo (đã trừ chiết khấu trên đơn, cộng phí vận chuyển nếu có), bất kể đã thu hết tiền hay chưa.',
    sources: [
      'Order (total, orderedAt, status)',
      'SalesOrder (total, createdAt, status not DRAFT)',
    ],
    timeAnchor: 'Order.orderedAt / SalesOrder.createdAt (theo timezone tổ chức)',
    includesUnpaidOrCod: true,
    includesRefunds:
      'Tách riêng cancelledOrderValue và returnedOrderValue thành chỉ số phụ; không tự sửa total gốc của chứng từ đặt ban đầu.',
    excludes: [
      'SalesOrder.DRAFT (đơn nháp chưa chốt)',
      'PaymentOrder / CreditTransaction (billing nền tảng Aibeego)',
    ],
    mustNotConfuseWith:
      'Giá trị đơn bao gồm cả đơn COD chưa thu tiền và đơn chưa thanh toán đủ; tuyệt đối không gọi là doanh thu đã thu hay tiền mặt.',
  },
};

export const REPORTING_KPI_CONTRACTS: Record<ReportingKpiKey, KpiContractSpec> = {
  QUOTE_TO_PURCHASE_RATE: {
    key: 'QUOTE_TO_PURCHASE_RATE',
    titleVi: 'Tỷ lệ Hỏi giá → Mua (Quote-to-Purchase Conversion)',
    category: 'CONVERSION',
    primaryConcept: 'FUNNEL_RATE',
    sources: {
      primaryModels: [
        'AutomationLog (stepName quote_followup_draft / quoteEvent)',
        'CustomerClassification / ChatbotConversation quote intent events',
        'Order + Payment (FINANCE_ORDER)',
        'SalesOrder + SalesPayment (SALES_ORDER)',
      ],
      excludedModels: [
        'PaymentOrder (PLATFORM_PAYMENT_ORDER)',
        'CreditTransaction (PLATFORM_CREDIT_TX)',
      ],
      existingServices: [
        'QuoteFollowUpService',
        'CustomerClassificationService',
        'TransactionEventsService',
      ],
    },
    numerator: {
      formulaVi:
        'Số phiên báo giá (quote) duy nhất trong kỳ dẫn tới ít nhất 1 giao dịch mua hợp lệ của khách hàng (netPaid > 0, không phải COD chưa thu hộ, không bị CANCELLED hoặc hoàn toàn bộ 100%) có paidAt >= quotedAt.',
      dedupeKey:
        'quoteId (fallback: customerId|leadId + normalizedProductRef + quotedCalendarDate)',
      inclusionRules: [
        'Khớp customerId hoặc leadId giữa báo giá và đơn hàng (nếu có productRef thì ưu tiên khớp sản phẩm/dịch vụ trước khi fallback cùng khách).',
        'paidAt >= quotedAt và nằm trong kỳ đo (hoặc cửa sổ quy đổi tối đa 30 ngày tính từ quotedAt nếu quy định kỳ cohort).',
        'Đơn thanh toán cọc một phần hợp lệ (PAYMENT_PARTIAL, netPaid > 0, chưa hủy) được tính khi có tiền thực thu > 0.',
      ],
      exclusionRules: [
        'Giao dịch phát sinh TRƯỚC quotedAt (pre-quote purchase).',
        'SalesOrder COD chưa thu hộ (UNPAID, amountPaid = 0).',
        'Đơn CANCELLED hoặc bị hoàn tiền 100% (netPaid <= 0).',
        'Giao dịch billing nền tảng Aibeego (PLATFORM_BILLING).',
      ],
    },
    denominator: {
      formulaVi:
        'Tổng số phiên báo giá hợp lệ (đã xác định định danh khách/lead hoặc hội thoại) phát sinh trong kỳ đo.',
      dedupeKey:
        'quoteId (hoặc customerId|leadId + normalizedProductRef + quotedCalendarDate trong cùng ngày)',
      inclusionRules: [
        'Bao gồm mọi báo giá gửi cho khách hàng hoặc được ghi nhận bởi chatbot/tư vấn viên trong [fromUtc, toUtc].',
      ],
      exclusionRules: [
        'Báo giá trùng idempotency / hỏi lại cùng sản phẩm trong cùng ngày bởi cùng 1 khách.',
        'Báo giá test/nội bộ hoặc thiếu hoàn toàn định danh (tách vào missingIdentityQuotesCount để cảnh báo độ đầy đủ).',
      ],
      zeroDenominatorResult: null,
    },
    periodAndTimezone: {
      anchorTimestamp: 'quotedAt (ISO timestamp trên quoteEvent)',
      fallbackTimestamp: 'AutomationLog.createdAt hoặc message.createdAt',
      defaultTimeZone: DEFAULT_SALES_REPORT_TIMEZONE,
      rangeResolver: 'resolveSalesReportRange (Organization.salesReportTimezone)',
    },
    missingAndDuplicateHandling: {
      duplicateRule:
        'Chống trùng theo quoteId; nếu quoteId rỗng thì gộp theo khóa (customerId|leadId, normalizedProductRef, calendarDay theo timezone tổ chức).',
      missingIdentityRule:
        'Báo giá không có cả customerId, leadId lẫn externalUserId không được tự gán vào khách khác; đẩy vào missingIdentityCount và giữ nguyên mẫu số có cảnh báo.',
      missingTimestampRule:
        'Thiếu quotedAt dùng createdAt của bản ghi và ghi nhận missingTimestampCount.',
      partialOrRefundRule:
        'Đơn chỉ mới thu cọc một phần vẫn đạt Hỏi giá → Mua khi netPaid > 0; nếu sau đó hoàn toàn bộ 100% hoặc hủy đơn thì rút khỏi tử số.',
    },
    paginationProhibition: {
      allowed: false,
      ruleVi:
        'Nghiêm cấm đếm trên AutomationLog/Orders đã phân trang (take/pageSize); phải truy vấn toàn bộ bản ghi trong kỳ đo của organizationId.',
      disallowedFields: ['take', 'skip', 'page', 'pageSize', 'limit', 'slice'],
    },
  },

  BOOKING_TO_ARRIVAL_RATE: {
    key: 'BOOKING_TO_ARRIVAL_RATE',
    titleVi: 'Tỷ lệ Đặt lịch → Đến (Booking-to-Arrival Rate)',
    category: 'CONVERSION',
    primaryConcept: 'FUNNEL_RATE',
    sources: {
      primaryModels: [
        'Appointment (canonical: id, status, scheduledAt, checkedInAt, rescheduledFromId)',
        'MarketingFunnelEvent (APPOINTMENT_BOOKED, CUSTOMER_ARRIVED — chỉ dùng đối soát)',
      ],
      excludedModels: [
        'Lead.pipelineStatus snapshot đơn lẻ (không đại diện khi 1 lead đặt nhiều lịch hoặc đổi lịch)',
      ],
      existingServices: ['AppointmentsService', 'AttributionDashboardService', 'LeadsService'],
    },
    numerator: {
      formulaVi:
        'Số lịch hẹn duy nhất đạt trạng thái đã đến thực tế (Appointment.status IN [ARRIVED, COMPLETED] hoặc checkedInAt != null).',
      dedupeKey: 'appointment.id',
      inclusionRules: [
        'Lịch hẹn có appointment.status thuộc ARRIVED, COMPLETED hoặc có timestamp checkedInAt hợp lệ.',
      ],
      exclusionRules: [
        'Lịch SCHEDULED, CONFIRMED chưa check-in đến.',
        'Lịch CANCELLED hoặc NO_SHOW.',
      ],
    },
    denominator: {
      formulaVi:
        'Tổng số lịch hẹn đã đặt có lịch hẹn hiệu lực (scheduledAt trong kỳ đo), sau khi loại bản ghi cha đã được dời lịch sang lịch mới (rescheduled duplicate).',
      dedupeKey:
        'appointment.id (loại các appointment bị bản ghi khác trỏ rescheduledFromId tới để tránh nhân đôi 1 ca đổi giờ)',
      inclusionRules: [
        'Bao gồm SCHEDULED, CONFIRMED, ARRIVED, COMPLETED, NO_SHOW và CANCELLED (nhưng thống kê riêng cancelledCount & noShowCount).',
      ],
      exclusionRules: [
        'Bản ghi cha đã bị thay thế trực tiếp qua rescheduledFromId bởi một lịch con đang hiệu lực.',
        'Bản ghi rác test hoặc thiếu organizationId.',
      ],
      zeroDenominatorResult: null,
    },
    periodAndTimezone: {
      anchorTimestamp: 'Appointment.scheduledAt',
      fallbackTimestamp: 'Appointment.createdAt (tăng missingTimestampCount nếu scheduledAt thiếu)',
      defaultTimeZone: DEFAULT_SALES_REPORT_TIMEZONE,
      rangeResolver: 'resolveSalesReportRange (Organization.salesReportTimezone)',
    },
    missingAndDuplicateHandling: {
      duplicateRule:
        'Dedupe theo appointment.id; nếu MarketingFunnelEvent bắn nhiều lần cho cùng appointmentId thì vẫn chỉ tính 1 lịch. Nếu một lịch cũ được dời lịch qua rescheduledFromId, chỉ giữ lịch cuối trong chuỗi.',
      missingIdentityRule:
        'Lịch hẹn thiếu customerId/leadId vẫn tính vào tổng Đặt lịch→Đến của chi nhánh nhưng ghi nhận missingIdentityCount để báo cáo chất lượng CRM.',
      missingTimestampRule:
        'Thiếu scheduledAt dùng createdAt và cộng missingTimestampCount; khách đã đến nhưng thiếu checkedInAt dùng updatedAt và vẫn công nhận status ARRIVED/COMPLETED.',
      partialOrRefundRule:
        'Không áp dụng thanh toán; căn cứ trạng thái check-in/hoàn tất dịch vụ thực tế.',
    },
    paginationProhibition: {
      allowed: false,
      ruleVi:
        'Không dùng danh sách phân trang AppointmentsService.findAll() hoặc take để tính tỷ lệ đặt lịch→đến.',
      disallowedFields: ['take', 'skip', 'page', 'pageSize', 'limit', 'slice'],
    },
  },

  REPURCHASE_RATE: {
    key: 'REPURCHASE_RATE',
    titleVi: 'Tỷ lệ Mua lại (Repurchase / Repeat Buyer Rate)',
    category: 'RETENTION',
    primaryConcept: 'FUNNEL_RATE',
    sources: {
      primaryModels: [
        'Order + Payment (FINANCE_ORDER hợp lệ của khách hàng)',
        'SalesOrder + SalesPayment (SALES_ORDER hợp lệ của khách hàng)',
        'Customer (định danh khách hàng gốc)',
      ],
      excludedModels: [
        'PaymentOrder (PLATFORM_PAYMENT_ORDER)',
        'CreditTransaction (PLATFORM_CREDIT_TX)',
      ],
      existingServices: [
        'CustomerClassificationService',
        'AttributionDashboardService',
        'SalesReportsService',
      ],
    },
    numerator: {
      formulaVi:
        'Số khách hàng duy nhất có giao dịch mua hợp lệ trong kỳ đo đồng thời có từ 2 đơn hàng hợp lệ trở lên (tính trên toàn lịch sử đến cuối kỳ toUtc, tức đã mua trước đó hoặc mua >= 2 lần cách nhau).',
      dedupeKey:
        'customerId (fallback chỉ hợp lệ khi có phone chuẩn hóa của Customer; tách riêng đơn không có customerId)',
      inclusionRules: [
        'Đơn được tính là hợp lệ khi status != CANCELLED/DRAFT và có thực thu ròng > 0 (không phải COD chưa thu hộ, không bị hoàn tiền 100%).',
        'Phân biệt rõ 2 chế độ theo dõi: returningBuyerInPeriod (mua trong kỳ & từng có đơn trước kỳ) vs multiOrderBuyerByEndOfPeriod (>= 2 đơn tính tới toUtc). Mặc định contract báo cáo tổng số khách mua lại trong kỳ = khách có >= 1 đơn hợp lệ trong [fromUtc, toUtc] và tổng đơn hợp lệ tới toUtc >= 2.',
      ],
      exclusionRules: [
        'Nhiều lần trả góp/cọc (partial payments) cho CÙNG MỘT Order/SalesOrder tuyệt đối không được đếm thành mua lại.',
        'Đơn thiếu customerId không được gộp chung vào một mã UNKNOWN để tạo tỷ lệ mua lại ảo.',
        'Giao dịch PLATFORM_BILLING của Aibeego.',
      ],
    },
    denominator: {
      formulaVi:
        'Tổng số khách hàng duy nhất (có customerId hợp lệ) phát sinh ít nhất 1 đơn hàng hợp lệ trong kỳ đo [fromUtc, toUtc].',
      dedupeKey: 'customerId',
      inclusionRules: [
        'Mọi Customer có >= 1 đơn hàng hợp lệ trong kỳ đo (dù là khách mới hay khách quay lại).',
      ],
      exclusionRules: [
        'Đơn thiếu customerId (đưa vào unlinkedCustomerOrdersCount để cảnh báo không quy về một khách).',
        'Đơn chỉ hủy / hoàn toàn bộ 100% / COD chưa thu tiền.',
      ],
      zeroDenominatorResult: null,
    },
    periodAndTimezone: {
      anchorTimestamp:
        'Ngày phát sinh giao dịch hợp lệ đầu tiên của đơn (firstQualifyingPaidAt hoặc orderedAt/createdAt)',
      fallbackTimestamp: 'Order.createdAt / SalesOrder.createdAt',
      defaultTimeZone: DEFAULT_SALES_REPORT_TIMEZONE,
      rangeResolver: 'resolveSalesReportRange (Organization.salesReportTimezone)',
    },
    missingAndDuplicateHandling: {
      duplicateRule:
        'Dedupe theo (sourceModel, entityId); nhiều Payment/SalesPayment trên cùng 1 đơn chỉ tính 1 đơn mua hàng duy nhất.',
      missingIdentityRule:
        'Đơn không gắn customerId không bao giờ được tính vào mẫu số/tử số khách hàng mua lại mà phải liệt kê riêng ở unlinkedCustomerOrdersCount.',
      missingTimestampRule:
        'Dùng createdAt nếu thiếu orderedAt/paidAt và cộng missingTimestampCount.',
      partialOrRefundRule:
        'Nếu khách chỉ có 2 đơn nhưng 1 đơn bị hoàn 100% hoặc hủy -> chỉ còn 1 đơn hợp lệ -> KHÔNG được tính là mua lại.',
    },
    paginationProhibition: {
      allowed: false,
      ruleVi:
        'Nghiêm cấm dùng topCustomers (.slice(0, 10)) hoặc danh sách đơn/khách phân trang làm mẫu số hoặc tử số mua lại.',
      disallowedFields: ['take', 'skip', 'page', 'pageSize', 'limit', 'slice'],
    },
  },

  NET_REVENUE_AFTER_RETURNS: {
    key: 'NET_REVENUE_AFTER_RETURNS',
    titleVi: 'Doanh thu sau hoàn trả (Net Revenue After Returns & Refunds)',
    category: 'REVENUE',
    primaryConcept: 'RECOGNIZED_REVENUE',
    sources: {
      primaryModels: [
        'SalesOrder + SalesReturn (SalesReportsService: netRecognizedRevenue)',
        'Order + Payment (FinanceService: COMPLETED trừ REFUNDED không trừ trùng)',
      ],
      excludedModels: [
        'PaymentOrder (PLATFORM_PAYMENT_ORDER)',
        'CreditTransaction (PLATFORM_CREDIT_TX)',
      ],
      existingServices: ['SalesReportsService', 'FinanceService', 'AttributionDashboardService'],
    },
    numerator: {
      formulaVi:
        'Tổng doanh thu ghi nhận hợp lệ (SalesOrder exportedAt sau trừ returnedQty + Order/Payment dịch vụ hợp lệ) trừ tổng doanh thu đảo trả hàng (SalesReturn.confirmedAt) và khoản hoàn tiền thực tế (chống trừ 2 lần).',
      dedupeKey: '(sourceModel, entityId, paymentId|returnId)',
      inclusionRules: [
        'Bán hàng: bám sát quy ước SalesReportsService (exportedAt trong kỳ, tính trên quantity - returnedQty) trừ allocationSnapshot.totals.revenueReversal (confirmedAt trong kỳ).',
        'Dịch vụ/Tài chính: Order không CANCELLED có Payment COMPLETED trong kỳ trừ khoản hoàn thực (nếu Payment chỉ đổi trạng thái từ COMPLETED sang REFUNDED thì loại khỏi COMPLETED hoặc tính dương-trừ-âm trên ledger duy nhất, KHÔNG trừ hai lần).',
      ],
      exclusionRules: [
        'Đơn DRAFT, đơn CANCELLED.',
        'Đơn COD chưa thu hộ / chưa xuất giao.',
        'Billing nền tảng Aibeego (PaymentOrder / CreditTransaction).',
      ],
    },
    denominator: {
      formulaVi:
        'Không áp dụng mẫu số tỷ lệ (chỉ số tuyệt đối VND); với biên lợi nhuận/tỷ lệ hoàn dùng grossRecognizedRevenue > 0.',
      dedupeKey: '(sourceModel, entityId)',
      inclusionRules: [
        'Chỉ dùng khi tính % hoàn trả = returnAndRefundAmount / grossRecognizedRevenue.',
      ],
      exclusionRules: ['Không chia cho 0; trả null nếu grossRecognizedRevenue <= 0.'],
      zeroDenominatorResult: null,
    },
    periodAndTimezone: {
      anchorTimestamp:
        'SalesOrder.exportedAt & SalesReturn.confirmedAt; Order/Payment theo paidAt/orderedAt',
      fallbackTimestamp: 'Order.createdAt / SalesOrder.createdAt',
      defaultTimeZone: DEFAULT_SALES_REPORT_TIMEZONE,
      rangeResolver: 'resolveSalesReportRange (Organization.salesReportTimezone)',
    },
    missingAndDuplicateHandling: {
      duplicateRule:
        'Chống trùng theo paymentId và returnId; đảm bảo cơ chế chống trừ 2 lần giữa Payment.status=REFUNDED và SalesPayment(kind=REFUND).',
      missingIdentityRule:
        'Đơn khách lẻ thiếu customerId vẫn cộng vào doanh thu ghi nhận toàn tổ chức (chỉ đánh dấu thiếu khách hàng, không loại tiền thật).',
      missingTimestampRule:
        'SalesOrder chưa có exportedAt không tự ghi nhận doanh thu xuất kho; Order dịch vụ thiếu paidAt không cộng vào dòng tiền.',
      partialOrRefundRule:
        'Tách 3 số rõ ràng cạnh nhau: Doanh thu trước hoàn (gross), Đảo trả hàng / Hoàn tiền (reversals & refunds), và Doanh thu ròng sau hoàn (net).',
    },
    paginationProhibition: {
      allowed: false,
      ruleVi:
        'Không tính từ listOrders / topProducts (.slice(0, 10)) / batch take=50; phải dùng aggregate toàn tổ chức hoặc truy vấn đầy đủ theo kỳ.',
      disallowedFields: ['take', 'skip', 'page', 'pageSize', 'limit', 'slice'],
    },
  },

  RELATED_COSTS: {
    key: 'RELATED_COSTS',
    titleVi: 'Chi phí liên quan (Ads Spend + Operating Expenses + COGS)',
    category: 'COST',
    primaryConcept: 'COST_ACCRUAL',
    sources: {
      primaryModels: [
        'AdDailyStat (spend theo ngày & adCampaignId)',
        'Expense (ADVERTISING, SALARY, SUPPLIES, RENT, UTILITIES, MAINTENANCE, OTHER)',
        'SalesStockMovement (OUTBOUND - RETURN_IN COGS)',
      ],
      excludedModels: [
        'Chi phí mua gói / nạp credit nền tảng Aibeego nếu xét P&L chiến dịch marketing (tách riêng platformSubscriptionCost nếu cần đối chiếu)',
      ],
      existingServices: ['FinanceService', 'AttributionDashboardService', 'SalesReportsService'],
    },
    numerator: {
      formulaVi:
        'Tổng chi phí kỳ đo = Chi phí quảng cáo chống trùng (AdDailyStat.spend + Expense[ADVERTISING] không gắn campaign đã đồng bộ hoặc phần chênh) + Chi phí vận hành khác (Expense trừ ADVERTISING) + Giá vốn hàng bán ròng (COGS OUTBOUND - RETURN_IN).',
      dedupeKey: 'AdDailyStat:(adCampaignId, adId, date) | Expense:id | StockMovement:id',
      inclusionRules: [
        'AdDailyStat.spend trong [from, to] nhóm theo chiến dịch/tài khoản.',
        'Expense với expenseDate trong [fromUtc, toUtc].',
        'SalesStockMovement OUTBOUND trừ RETURN_IN theo cost snapshot (cogsConfirmed + cogsEstimated).',
      ],
      exclusionRules: [
        'KHÔNG cộng trùng Expense(category=ADVERTISING) với AdDailyStat.spend nếu Expense trỏ tới adCampaignId đã có AdDailyStat trong cùng kỳ.',
        'Hàng chưa có giá vốn (cogsUnknownQty) không được giả định giá vốn = 0 mà phải bật cảnh báo incompleteCostWarning.',
      ],
    },
    denominator: {
      formulaVi:
        'Không áp dụng mẫu số mặc định (chỉ số tuyệt đối VND); khi tính ROAS/CPA/biên chi phí chia cho spend > 0 hoặc netRecognizedRevenue > 0.',
      dedupeKey: 'N/A',
      inclusionRules: ['Chỉ tính tỷ lệ chi phí khi mẫu số > 0.'],
      exclusionRules: ['Trả null khi spend = 0 hoặc revenue = 0.'],
      zeroDenominatorResult: null,
    },
    periodAndTimezone: {
      anchorTimestamp: 'AdDailyStat.date / Expense.expenseDate / SalesStockMovement.createdAt',
      fallbackTimestamp: 'Expense.createdAt',
      defaultTimeZone: DEFAULT_SALES_REPORT_TIMEZONE,
      rangeResolver: 'resolveSalesReportRange (Organization.salesReportTimezone)',
    },
    missingAndDuplicateHandling: {
      duplicateRule:
        'Chống trùng theo cặp (adCampaignId, date) ở AdDailyStat và chống tính hai lần giữa AdDailyStat với Expense(category=ADVERTISING, adCampaignId != null).',
      missingIdentityRule:
        'Chi phí quảng cáo/vận hành không gắn adCampaignId hoặc branchId phải giữ ở nhóm Unallocated / Chi phí chung để phân bổ ở Prompt 11.2, không bỏ sót khỏi tổng chi phí.',
      missingTimestampRule: 'Thiếu expenseDate dùng createdAt và cộng missingTimestampCount.',
      partialOrRefundRule:
        'Khách trả hàng nhập lại kho (RETURN_IN) được trừ khỏi COGS gộp (OUTBOUND - RETURN_IN) đúng theo SalesReportsService.',
    },
    paginationProhibition: {
      allowed: false,
      ruleVi: 'Không tổng hợp chi phí từ listExpenses phân trang hoặc các bảng lấy top/take.',
      disallowedFields: ['take', 'skip', 'page', 'pageSize', 'limit', 'slice'],
    },
  },
};

export interface ExistingReportGapItem {
  location: string;
  currentBehavior: string;
  contractViolation: string;
  plannedResolutionPrompt: '11.2' | '11.3';
}

export const EXISTING_REPORT_GAPS_AUDIT: ExistingReportGapItem[] = [
  {
    location: 'apps/api/src/finance/finance.service.ts (resolveDashboardRange, getDashboard)',
    currentBehavior:
      'Dùng Date.setHours(0,0,0,0) theo múi giờ máy chủ thay vì Organization.salesReportTimezone; mới cộng Payment.COMPLETED của Order mà chưa đối chiếu hoàn/đơn SalesOrder.',
    contractViolation:
      'Lệch múi giờ nếu server chạy UTC; chưa hiện tách biệt Dòng tiền vs Doanh thu sau hoàn vs Giá trị đơn.',
    plannedResolutionPrompt: '11.3',
  },
  {
    location: 'apps/api/src/sales/reports.service.ts (summary L321, L330, L392)',
    currentBehavior:
      'expiredBatches & expiringBatches dùng findMany({ take: 50 }) rồi đếm .length làm KPI expiredBatches / expiring30Batches.',
    contractViolation:
      'Vi phạm quy tắc không dùng danh sách giới hạn/phân trang làm tổng toàn tổ chức khi vượt quá 50 lô.',
    plannedResolutionPrompt: '11.3',
  },
  {
    location: 'apps/api/src/leads/funnel-analytics.service.ts & leads.service.ts (getFunnelStats)',
    currentBehavior:
      'Dùng .setHours(0,0,0,0) theo giờ máy chủ và tính bookingToVisit theo snapshot Lead.pipelineStatus.',
    contractViolation:
      'Snapshot pipelineStatus không dedupe đúng nhiều lịch hẹn/lịch dời/NO_SHOW trên 1 khách.',
    plannedResolutionPrompt: '11.3',
  },
  {
    location: 'apps/api/src/attribution/attribution-dashboard.service.ts',
    currentBehavior:
      'Chỉ tính Payment.status = COMPLETED qua Order nối LeadAttribution; chưa hợp nhất SalesOrder hay các nguồn content/landing page không có LeadAttribution.',
    contractViolation: 'Chưa nối đủ nguồn đa kênh và thiếu bucket tách nguồn không xác định.',
    plannedResolutionPrompt: '11.2',
  },
];

export function assertUnpaginatedMetricQuery(
  queryOptions: Record<string, unknown> | null | undefined,
): {
  status: PaginationAuditStatus;
  disallowedKeysFound: string[];
} {
  if (!queryOptions || typeof queryOptions !== 'object') {
    return { status: 'UNPAGINATED_OK', disallowedKeysFound: [] };
  }
  const forbidden = ['take', 'skip', 'page', 'pageSize', 'limit', 'slice'];
  const found = forbidden.filter((k) => queryOptions[k] !== undefined && queryOptions[k] !== null);
  return {
    status: found.length ? 'FORBIDDEN_PAGINATED_TOTAL' : 'UNPAGINATED_OK',
    disallowedKeysFound: found,
  };
}

export interface MetricCompletenessInput {
  totalRecords: number;
  missingTimestampCount?: number;
  missingIdentityCount?: number;
  missingSourceCount?: number;
  duplicateRecordsSkipped?: number;
  cogsUnknownQty?: number;
  paginatedQueryDetected?: boolean;
}

export function buildMetricCompletenessReport(input: MetricCompletenessInput) {
  const missingTimestampCount = Math.max(0, input.missingTimestampCount ?? 0);
  const missingIdentityCount = Math.max(0, input.missingIdentityCount ?? 0);
  const missingSourceCount = Math.max(0, input.missingSourceCount ?? 0);
  const duplicateRecordsSkipped = Math.max(0, input.duplicateRecordsSkipped ?? 0);
  const cogsUnknownQty = Math.max(0, input.cogsUnknownQty ?? 0);
  const paginatedQueryDetected = Boolean(input.paginatedQueryDetected);

  const warnings: string[] = [];
  if (paginatedQueryDetected) {
    warnings.push(
      'VI PHẠM CONTRACT 11.1: Phát hiện truy vấn phân trang/giới hạn (take/pageSize) dùng cho tổng chỉ số.',
    );
  }
  if (missingTimestampCount > 0) {
    warnings.push(
      `Có ${missingTimestampCount} bản ghi thiếu mốc thời gian gốc (đã fallback createdAt).`,
    );
  }
  if (missingIdentityCount > 0) {
    warnings.push(
      `Có ${missingIdentityCount} bản ghi thiếu định danh khách/lead (không tự gán hoặc gộp thành 1 khách).`,
    );
  }
  if (missingSourceCount > 0) {
    warnings.push(
      `Có ${missingSourceCount} bản ghi thiếu nguồn chiến dịch/kênh (giữ ở nhóm UNKNOWN).`,
    );
  }
  if (duplicateRecordsSkipped > 0) {
    warnings.push(`Đã lọc bỏ ${duplicateRecordsSkipped} bản ghi trùng khóa định danh.`);
  }
  if (cogsUnknownQty > 0) {
    warnings.push(
      `Có ${cogsUnknownQty} đơn vị hàng xuất chưa rõ giá vốn (UNKNOWN — không tự coi lợi nhuận bằng 100%).`,
    );
  }

  let status: 'COMPLETE' | 'PARTIAL_WITH_GAPS' | 'INVALID_PAGINATED_SOURCE' = 'COMPLETE';
  if (paginatedQueryDetected) status = 'INVALID_PAGINATED_SOURCE';
  else if (warnings.length > 0) status = 'PARTIAL_WITH_GAPS';

  return {
    status,
    isTrustworthyForTotals: !paginatedQueryDetected,
    totalRecords: input.totalRecords,
    missingTimestampCount,
    missingIdentityCount,
    missingSourceCount,
    duplicateRecordsSkipped,
    cogsUnknownQty,
    warnings,
  };
}

// =====================================================================
// Reference Canonical Evaluator (Strict Prompt 11.1 Contract Execution)
// =====================================================================

export interface ContractQuoteFact {
  quoteId?: string | null;
  customerId?: string | null;
  leadId?: string | null;
  externalUserId?: string | null;
  productRef?: string | null;
  quotedAt?: Date | string | null;
  createdAt?: Date | string | null;
}

export interface ContractAppointmentFact {
  id: string;
  customerId?: string | null;
  leadId?: string | null;
  status: string;
  scheduledAt?: Date | string | null;
  checkedInAt?: Date | string | null;
  arrivedAt?: Date | string | null;
  createdAt?: Date | string | null;
  rescheduledFromId?: string | null;
}

export interface ContractOrderPaymentFact {
  id?: string | null;
  kind?: 'PAYMENT' | 'REFUND' | string;
  status?: 'COMPLETED' | 'REFUNDED' | 'PENDING' | 'FAILED' | string;
  amount: number;
  method?: string | null;
  paidAt?: Date | string | null;
}

export interface ContractOrderFact {
  id: string;
  sourceModel: TransactionSourceModel;
  customerId?: string | null;
  leadId?: string | null;
  status: string;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  total: number;
  amountPaid?: number | null;
  orderedAt?: Date | string | null;
  createdAt?: Date | string | null;
  exportedAt?: Date | string | null;
  productRefs?: string[];
  payments?: ContractOrderPaymentFact[];
  recognizedGrossAmount?: number | null;
}

export interface ContractReturnFact {
  id: string;
  orderId: string;
  confirmedAt?: Date | string | null;
  revenueReversal: number;
  refundObligationSuggested?: number;
}

export interface ContractAdSpendFact {
  id?: string | null;
  adCampaignId?: string | null;
  adId?: string | null;
  date: Date | string;
  spend: number;
}

export interface ContractExpenseFact {
  id: string;
  category: string;
  amount: number;
  expenseDate?: Date | string | null;
  createdAt?: Date | string | null;
  adCampaignId?: string | null;
}

export interface ContractCogsFact {
  id: string;
  type: 'OUTBOUND' | 'RETURN_IN' | string;
  costAmount: number;
  unknownQty?: number;
  createdAt: Date | string;
}

function toDate(v: Date | string | null | undefined): Date | null {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeProductText(v: string | null | undefined): string {
  return String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

function calendarYmdInTz(d: Date, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || DEFAULT_SALES_REPORT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(d);
}

export function evaluateKpiSnapshotFromCanonicalRecords(input: {
  preset?: string;
  from?: string;
  to?: string;
  timeZone?: string;
  now?: Date;
  quotes?: ContractQuoteFact[];
  appointments?: ContractAppointmentFact[];
  orders?: ContractOrderFact[];
  returns?: ContractReturnFact[];
  adSpends?: ContractAdSpendFact[];
  expenses?: ContractExpenseFact[];
  cogsMovements?: ContractCogsFact[];
  paginationMetaPassed?: Record<string, unknown>;
}) {
  const pagCheck = assertUnpaginatedMetricQuery(input.paginationMetaPassed);
  const range = resolveSalesReportRange({
    preset: input.preset ?? (input.from && input.to ? 'custom' : '30d'),
    from: input.from,
    to: input.to,
    timeZone: input.timeZone,
    now: input.now,
  });
  const fromMs = range.fromUtc.getTime();
  const toMs = range.toUtc.getTime();
  const inPeriod = (d: Date | null) => d !== null && d.getTime() >= fromMs && d.getTime() <= toMs;

  let missingTimestampCount = 0;
  let missingIdentityCount = 0;
  let duplicateRecordsSkipped = 0;
  let platformBillingExcludedCount = 0;
  let unlinkedCustomerOrdersCount = 0;
  let codUncollectedOrdersCount = 0;

  // 1. Normalize & dedupe Customer Commerce Orders (Strictly exclude PLATFORM_BILLING)
  const orderMap = new Map<string, ContractOrderFact>();
  for (const raw of input.orders ?? []) {
    if (raw.sourceModel === 'PLATFORM_PAYMENT_ORDER' || raw.sourceModel === 'PLATFORM_CREDIT_TX') {
      platformBillingExcludedCount += 1;
      continue;
    }
    const key = `${raw.sourceModel}:${raw.id}`;
    if (orderMap.has(key)) {
      duplicateRecordsSkipped += 1;
      continue;
    }
    orderMap.set(key, raw);
  }
  const customerOrders = [...orderMap.values()];

  const computeOrderCashAndQualification = (o: ContractOrderFact) => {
    const payments = o.payments ?? [];
    const seenPayIds = new Set<string>();
    let paidTotal = 0;
    let refundedTotal = 0;
    let firstQualifyingPaidAt: Date | null = null;
    let paidInPeriod = 0;
    let refundedInPeriod = 0;

    for (const [idx, p] of payments.entries()) {
      const pid = p.id ? `p:${p.id}` : `idx:${idx}:${p.paidAt ?? ''}:${p.amount}`;
      if (seenPayIds.has(pid)) {
        duplicateRecordsSkipped += 1;
        continue;
      }
      seenPayIds.add(pid);
      const pd = toDate(p.paidAt);
      const amt = Number(p.amount || 0);
      if (o.sourceModel === 'SALES_ORDER') {
        if (p.kind === 'REFUND' || p.status === 'REFUNDED') {
          refundedTotal += amt;
          if (inPeriod(pd)) refundedInPeriod += amt;
        } else if (p.kind === 'PAYMENT' || !p.kind) {
          paidTotal += amt;
          if (pd && (!firstQualifyingPaidAt || pd.getTime() < firstQualifyingPaidAt.getTime())) {
            firstQualifyingPaidAt = pd;
          }
          if (inPeriod(pd)) paidInPeriod += amt;
        }
      } else {
        // FINANCE_ORDER: refundPayment flips Payment.status from COMPLETED -> REFUNDED.
        // COMPLETED rows already represent net remaining cash; include REFUNDED in gross collected & refunded without double-subtracting.
        if (p.status === 'REFUNDED' || p.kind === 'REFUND') {
          paidTotal += amt;
          refundedTotal += amt;
          if (inPeriod(pd)) {
            paidInPeriod += amt;
            refundedInPeriod += amt;
          }
        } else if (p.status === 'COMPLETED' || !p.status) {
          paidTotal += amt;
          if (pd && (!firstQualifyingPaidAt || pd.getTime() < firstQualifyingPaidAt.getTime())) {
            firstQualifyingPaidAt = pd;
          }
          if (inPeriod(pd)) paidInPeriod += amt;
        }
      }
    }

    // Fallback when order rows don't carry explicit payment rows
    if (!payments.length && (o.amountPaid ?? 0) > 0) {
      paidTotal = Number(o.amountPaid ?? 0);
      firstQualifyingPaidAt = toDate(o.orderedAt) ?? toDate(o.createdAt);
      if (inPeriod(firstQualifyingPaidAt)) paidInPeriod = paidTotal;
    }

    const netPaid = Math.max(0, roundMoney(paidTotal - refundedTotal));
    const isCodUncollected = String(o.paymentMethod || '').toUpperCase() === 'COD' && netPaid <= 0;
    if (isCodUncollected) codUncollectedOrdersCount += 1;

    const isCancelled = String(o.status || '').toUpperCase() === 'CANCELLED';
    const isDraft = String(o.status || '').toUpperCase() === 'DRAFT';
    const qualifying = !isCancelled && !isDraft && netPaid > 0 && !isCodUncollected;

    const orderDate = toDate(o.orderedAt) ?? toDate(o.createdAt);
    if (!o.orderedAt && !o.createdAt) missingTimestampCount += 1;

    return {
      order: o,
      netPaid,
      paidInPeriod: roundMoney(paidInPeriod),
      refundedInPeriod: roundMoney(refundedInPeriod),
      firstQualifyingPaidAt: firstQualifyingPaidAt ?? orderDate,
      qualifying,
      isCancelled,
      isDraft,
      isCodUncollected,
      orderDate,
    };
  };

  const evaluatedOrders = customerOrders.map(computeOrderCashAndQualification);

  // 2. QUOTE_TO_PURCHASE_RATE
  const seenQuotes = new Set<string>();
  const periodQuotes: Array<{
    key: string;
    customerId: string | null;
    leadId: string | null;
    productRef: string;
    quotedAt: Date;
  }> = [];

  for (const q of input.quotes ?? []) {
    const qDate = toDate(q.quotedAt) ?? toDate(q.createdAt);
    if (!q.quotedAt) missingTimestampCount += 1;
    if (!qDate || !inPeriod(qDate)) continue;
    if (!q.customerId && !q.leadId && !q.externalUserId) {
      missingIdentityCount += 1;
      continue;
    }
    const actor = q.customerId ?? q.leadId ?? q.externalUserId ?? 'anon';
    const prod = normalizeProductText(q.productRef);
    const dedupeKey = q.quoteId
      ? `qid:${q.quoteId}`
      : `q:${actor}:${prod || 'any'}:${calendarYmdInTz(qDate, range.timeZone)}`;
    if (seenQuotes.has(dedupeKey)) {
      duplicateRecordsSkipped += 1;
      continue;
    }
    seenQuotes.add(dedupeKey);
    periodQuotes.push({
      key: dedupeKey,
      customerId: q.customerId ?? null,
      leadId: q.leadId ?? null,
      productRef: prod,
      quotedAt: qDate,
    });
  }

  let quoteMatchedPurchases = 0;
  for (const q of periodQuotes) {
    const matched = evaluatedOrders.some((eo) => {
      if (!eo.qualifying || !eo.firstQualifyingPaidAt) return false;
      if (eo.firstQualifyingPaidAt.getTime() < q.quotedAt.getTime()) return false;
      const sameActor =
        (q.customerId && eo.order.customerId === q.customerId) ||
        (q.leadId && eo.order.leadId === q.leadId);
      if (!sameActor) return false;
      if (q.productRef && eo.order.productRefs?.length) {
        return eo.order.productRefs.some((p) => {
          const np = normalizeProductText(p);
          return np === q.productRef || np.includes(q.productRef) || q.productRef.includes(np);
        });
      }
      return true;
    });
    if (matched) quoteMatchedPurchases += 1;
  }

  // 3. BOOKING_TO_ARRIVAL_RATE
  const rawAppointments = input.appointments ?? [];
  const supersededIds = new Set(
    rawAppointments.map((a) => a.rescheduledFromId).filter((v): v is string => Boolean(v)),
  );
  const seenApptIds = new Set<string>();
  let bookedCount = 0;
  let arrivedCount = 0;
  let cancelledApptCount = 0;
  let noShowApptCount = 0;

  for (const a of rawAppointments) {
    if (seenApptIds.has(a.id)) {
      duplicateRecordsSkipped += 1;
      continue;
    }
    seenApptIds.add(a.id);
    if (supersededIds.has(a.id)) continue; // replaced by newer rescheduled appointment

    const sched = toDate(a.scheduledAt) ?? toDate(a.createdAt);
    if (!a.scheduledAt) missingTimestampCount += 1;
    if (!sched || !inPeriod(sched)) continue;

    if (!a.customerId && !a.leadId) missingIdentityCount += 1;
    bookedCount += 1;

    const st = String(a.status || '').toUpperCase();
    if (st === 'CANCELLED') cancelledApptCount += 1;
    else if (st === 'NO_SHOW') noShowApptCount += 1;

    if (st === 'ARRIVED' || st === 'COMPLETED' || Boolean(a.checkedInAt ?? a.arrivedAt)) {
      arrivedCount += 1;
    }
  }

  // 4. REPURCHASE_RATE (Customer Commerce only, unlinked customerId isolated)
  const qualifyingByCustomerAllUpToTo = new Map<string, number>();
  const buyersInPeriod = new Set<string>();
  const priorBuyerIdsBeforeFrom = new Set<string>();

  for (const eo of evaluatedOrders) {
    if (!eo.qualifying) continue;
    const cid = eo.order.customerId;
    if (!cid) {
      if (eo.firstQualifyingPaidAt && inPeriod(eo.firstQualifyingPaidAt)) {
        unlinkedCustomerOrdersCount += 1;
        missingIdentityCount += 1;
      }
      continue;
    }
    const ts = eo.firstQualifyingPaidAt?.getTime() ?? eo.orderDate?.getTime() ?? 0;
    if (ts <= toMs) {
      qualifyingByCustomerAllUpToTo.set(cid, (qualifyingByCustomerAllUpToTo.get(cid) ?? 0) + 1);
      if (ts < fromMs) priorBuyerIdsBeforeFrom.add(cid);
      if (ts >= fromMs) buyersInPeriod.add(cid);
    }
  }

  let repeatBuyersCount = 0;
  let returningFromPriorPeriodCount = 0;
  for (const cid of buyersInPeriod) {
    if ((qualifyingByCustomerAllUpToTo.get(cid) ?? 0) >= 2) repeatBuyersCount += 1;
    if (priorBuyerIdsBeforeFrom.has(cid)) returningFromPriorPeriodCount += 1;
  }

  // 5. Financial Trio: ORDER_VALUE vs CASH_FLOW vs RECOGNIZED_REVENUE
  let orderValueTotal = 0;
  let cancelledOrderValue = 0;
  let cashCollected = 0;
  let cashRefunded = 0;
  let grossRecognizedRevenue = 0;
  let financeRefundReversal = 0;

  for (const eo of evaluatedOrders) {
    const o = eo.order;
    if (!eo.isDraft && inPeriod(eo.orderDate)) {
      if (eo.isCancelled) cancelledOrderValue += Number(o.total || 0);
      else orderValueTotal += Number(o.total || 0);
    }
    cashCollected += eo.paidInPeriod;
    cashRefunded += eo.refundedInPeriod;

    if (o.sourceModel === 'SALES_ORDER') {
      const exp = toDate(o.exportedAt);
      if (!eo.isCancelled && !eo.isDraft && inPeriod(exp)) {
        grossRecognizedRevenue += Number(o.recognizedGrossAmount ?? o.total ?? 0);
      }
    } else if (o.sourceModel === 'FINANCE_ORDER') {
      if (!eo.isCancelled && !eo.isDraft) {
        // paidInPeriod includes COMPLETED + status-flipped REFUNDED; financeRefundReversal subtracts REFUNDED once cleanly
        grossRecognizedRevenue += eo.paidInPeriod;
        financeRefundReversal += eo.refundedInPeriod;
      }
    }
  }

  const seenReturns = new Set<string>();
  let salesReturnReversal = 0;
  let refundObligationSuggested = 0;
  for (const r of input.returns ?? []) {
    if (seenReturns.has(r.id)) {
      duplicateRecordsSkipped += 1;
      continue;
    }
    seenReturns.add(r.id);
    if (inPeriod(toDate(r.confirmedAt))) {
      salesReturnReversal += Number(r.revenueReversal || 0);
      refundObligationSuggested += Number(r.refundObligationSuggested || 0);
    }
  }

  const totalReturnAndRefundReversal = roundMoney(salesReturnReversal + financeRefundReversal);
  const netRecognizedRevenue = roundMoney(grossRecognizedRevenue - totalReturnAndRefundReversal);
  const netCashFlow = roundMoney(cashCollected - cashRefunded);

  // 6. RELATED_COSTS (Anti-double-count between AdDailyStat and Expense ADVERTISING linked to campaign)
  const seenAdKeys = new Set<string>();
  const syncedCampaignIds = new Set<string>();
  let adPlatformSpend = 0;
  for (const ad of input.adSpends ?? []) {
    const d = toDate(ad.date);
    if (!inPeriod(d)) continue;
    const key = ad.id
      ? `ad:${ad.id}`
      : `ad:${ad.adCampaignId ?? 'none'}:${ad.adId ?? 'none'}:${calendarYmdInTz(d!, range.timeZone)}`;
    if (seenAdKeys.has(key)) {
      duplicateRecordsSkipped += 1;
      continue;
    }
    seenAdKeys.add(key);
    adPlatformSpend += Number(ad.spend || 0);
    if (ad.adCampaignId) syncedCampaignIds.add(ad.adCampaignId);
  }

  const seenExpenseIds = new Set<string>();
  let manualAdExpense = 0;
  let deduplicatedSyncedAdExpenseSkipped = 0;
  let operatingExpense = 0;

  for (const exp of input.expenses ?? []) {
    if (seenExpenseIds.has(exp.id)) {
      duplicateRecordsSkipped += 1;
      continue;
    }
    seenExpenseIds.add(exp.id);
    const ed = toDate(exp.expenseDate) ?? toDate(exp.createdAt);
    if (!exp.expenseDate) missingTimestampCount += 1;
    if (!inPeriod(ed)) continue;

    if (String(exp.category || '').toUpperCase() === 'ADVERTISING') {
      if (exp.adCampaignId && syncedCampaignIds.has(exp.adCampaignId)) {
        deduplicatedSyncedAdExpenseSkipped += Number(exp.amount || 0);
        continue;
      }
      manualAdExpense += Number(exp.amount || 0);
    } else {
      operatingExpense += Number(exp.amount || 0);
    }
  }

  const seenCogsIds = new Set<string>();
  let cogsOutbound = 0;
  let cogsReturnIn = 0;
  let cogsUnknownQty = 0;

  for (const m of input.cogsMovements ?? []) {
    if (seenCogsIds.has(m.id)) {
      duplicateRecordsSkipped += 1;
      continue;
    }
    seenCogsIds.add(m.id);
    if (!inPeriod(toDate(m.createdAt))) continue;
    if (m.type === 'OUTBOUND') cogsOutbound += Number(m.costAmount || 0);
    else if (m.type === 'RETURN_IN') cogsReturnIn += Number(m.costAmount || 0);
    cogsUnknownQty += Math.max(0, m.unknownQty ?? 0);
  }

  const cogsNet = roundMoney(cogsOutbound - cogsReturnIn);
  const totalRelatedCosts = roundMoney(
    adPlatformSpend + manualAdExpense + operatingExpense + cogsNet,
  );

  const pct = (num: number, den: number) => (den > 0 ? roundMoney((num / den) * 100) : null);

  return {
    contractVersion: REPORTING_CONTRACT_VERSION,
    range: {
      preset: range.preset,
      timeZone: range.timeZone,
      fromDate: range.fromDate,
      toDate: range.toDate,
      fromUtc: range.fromUtc.toISOString(),
      toUtc: range.toUtc.toISOString(),
    },
    paginationAudit: pagCheck,
    metrics: {
      quoteToPurchase: {
        quotesCount: periodQuotes.length,
        convertedPurchasesCount: quoteMatchedPurchases,
        ratePct: pct(quoteMatchedPurchases, periodQuotes.length),
      },
      bookingToArrival: {
        bookedCount,
        arrivedCount,
        cancelledCount: cancelledApptCount,
        noShowCount: noShowApptCount,
        ratePct: pct(arrivedCount, bookedCount),
      },
      repurchase: {
        activeBuyersCount: buyersInPeriod.size,
        repeatBuyersCount,
        returningFromPriorPeriodCount,
        unlinkedCustomerOrdersCount,
        ratePct: pct(repeatBuyersCount, buyersInPeriod.size),
      },
      financialTrio: {
        orderValue: {
          orderValueTotal: roundMoney(orderValueTotal),
          cancelledOrderValue: roundMoney(cancelledOrderValue),
          codUncollectedOrdersCount,
        },
        recognizedRevenue: {
          grossRecognizedRevenue: roundMoney(grossRecognizedRevenue),
          returnAndRefundReversal: totalReturnAndRefundReversal,
          netRecognizedRevenue,
        },
        cashFlow: {
          collected: roundMoney(cashCollected),
          refunded: roundMoney(cashRefunded),
          netCashFlow,
          refundObligationSuggested: roundMoney(refundObligationSuggested),
        },
      },
      relatedCosts: {
        adPlatformSpend: roundMoney(adPlatformSpend),
        manualAdExpense: roundMoney(manualAdExpense),
        deduplicatedSyncedAdExpenseSkipped: roundMoney(deduplicatedSyncedAdExpenseSkipped),
        operatingExpense: roundMoney(operatingExpense),
        cogsNet,
        totalRelatedCosts,
      },
    },
    completeness: buildMetricCompletenessReport({
      totalRecords:
        (input.quotes?.length ?? 0) +
        rawAppointments.length +
        customerOrders.length +
        (input.returns?.length ?? 0) +
        (input.adSpends?.length ?? 0) +
        (input.expenses?.length ?? 0) +
        (input.cogsMovements?.length ?? 0),
      missingTimestampCount,
      missingIdentityCount,
      duplicateRecordsSkipped,
      cogsUnknownQty,
      paginatedQueryDetected: pagCheck.status === 'FORBIDDEN_PAGINATED_TOTAL',
    }),
    guards: {
      platformBillingExcludedCount,
      paginationAllowedForTotals: false,
    },
  };
}
