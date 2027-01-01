'use client';

import { useState } from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import {
  PLAN_DEFINITIONS,
  PLAN_FEATURE_LABELS,
  PLAN_LIMIT_LABELS,
  WORK_COLLABORATION_POLICY,
  type PlanDefinition,
  type PlanLimit,
  type PlanTier,
} from '@marketingspa/shared';
import type { BillingPlan } from '@/hooks/use-billing';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/format';

// Content SEO has its own allowance; Auto Post uses the existing posts limit.
const SEO_ARTICLES_PER_MONTH: Record<PlanTier, number> = { BASIC: 30, PRO: 120, VIP: 500 };

const positioning: Record<PlanTier, { audience: string; outcome: string; heading: string }> = {
  BASIC: {
    audience: 'Cá nhân & nhóm nhỏ',
    outcome: 'Làm nội dung, tìm khách hàng và quản lý công việc.',
    heading: 'Nền tảng để bắt đầu',
  },
  PRO: {
    audience: 'Doanh nghiệp đang phát triển',
    outcome: 'Tự động hóa marketing và kết nối vận hành doanh nghiệp.',
    heading: 'Thêm so với Basic',
  },
  VIP: {
    audience: 'Đội ngũ lớn & nhiều chi nhánh',
    outcome: 'Toàn bộ tính năng Pro, hạn mức lớn hơn và hỗ trợ ưu tiên.',
    heading: 'Thêm so với Pro',
  },
};

function benefits(definition: PlanDefinition) {
  const has = (feature: string) => definition.features.includes(feature);
  if (definition.tier === 'BASIC')
    return [
      has('content_ai') && 'Content AI, Content SEO & kiểm tra Content Ads',
      has('video_transcription') && 'Phiên âm video & lên lịch đăng bài',
      has('crm') && 'CRM, Landing Page & lịch hẹn',
      has('chatbot_cskh') && 'Chatbot, Email Marketing & kết nối Zalo OA',
      has('work_management') && 'Quản lý công việc, dự án & báo cáo',
    ].filter(Boolean) as string[];
  if (definition.tier === 'PRO')
    return [
      has('marketing_autopilot') && 'Marketing Autopilot & chăm sóc khách tự động',
      has('ads_performance') && 'Đo hiệu quả quảng cáo & mục tiêu kinh doanh',
      has('hrm') && 'Nhân sự, bán hàng, kho & tài chính',
      has('onboarding') && `${definition.onboardingMinutes} phút hướng dẫn thiết lập`,
    ].filter(Boolean) as string[];
  return [
    `${(definition.monthlyCredits / PLAN_DEFINITIONS.PRO.monthlyCredits).toLocaleString('vi-VN')} lần credit AI so với Pro`,
    `Quản lý tối đa ${definition.limits.branches} chi nhánh`,
    has('priority_support') && 'Hỗ trợ ưu tiên',
    has('onboarding') && `${definition.onboardingMinutes} phút hướng dẫn thiết lập`,
  ].filter(Boolean) as string[];
}

const number = (value: number) => value.toLocaleString('vi-VN');
type CompareRow = { id: string; label: string; values: string[]; group: string };

export function PricingPlanOverview({
  plans,
  pending,
  onChoose,
}: {
  plans: BillingPlan[];
  pending: boolean;
  onChoose: (plan: BillingPlan) => void;
}) {
  const [differencesOnly, setDifferencesOnly] = useState(true);
  if (!plans.length) return null;
  const definitions = plans.map((plan) => plan.entitlement!);
  const rows: CompareRow[] = [
    {
      id: 'seo_articles',
      label: 'Content SEO · bài viết / tháng',
      values: definitions.map((d) =>
        d.features.includes('content_ai')
          ? number(SEO_ARTICLES_PER_MONTH[d.tier])
          : 'Không bao gồm',
      ),
      group: 'Hạn mức chính',
    },
    {
      id: 'credits',
      label: 'Credit AI mỗi tháng',
      values: definitions.map((d) => number(d.monthlyCredits)),
      group: 'Hạn mức chính',
    },
    {
      id: 'users',
      label: 'Tài khoản sử dụng gói¹',
      values: definitions.map((d) => number(d.limits.users)),
      group: 'Hạn mức chính',
    },
    {
      id: 'work',
      label: 'Tổng tài khoản cộng tác Công việc & Dự án¹',
      values: definitions.map((d) => number(WORK_COLLABORATION_POLICY.members[d.tier])),
      group: 'Hạn mức chính',
    },
    ...(
      [
        'fanpages',
        'bots',
        'customers',
        'branches',
        'landingPages',
        'zaloOas',
        'adAccounts',
        'domains',
        'flows',
        'posts',
        'images',
        'chatbotReplies',
        'transcriptionMinutes',
        'sourcePages',
        'emails',
        'automationSteps',
        'storageMb',
        'uploadMb',
      ] as PlanLimit[]
    ).map((limit) => ({
      id: limit,
      label: PLAN_LIMIT_LABELS[limit],
      values: definitions.map((d) => number(d.limits[limit])),
      group: 'Hạn mức chi tiết',
    })),
    ...Object.entries(PLAN_FEATURE_LABELS).map(([feature, label]) => ({
      id: feature,
      label,
      values: definitions.map((d) => (d.features.includes(feature) ? 'Có' : 'Không bao gồm')),
      group: 'Tính năng',
    })),
    {
      id: 'onboardingMinutes',
      label: 'Hướng dẫn thiết lập',
      values: definitions.map((d) =>
        d.onboardingMinutes ? `${d.onboardingMinutes} phút` : 'Không bao gồm',
      ),
      group: 'Hỗ trợ',
    },
  ];
  const summaryRows = [
    ...rows.filter((row) =>
      [
        'seo_articles',
        'credits',
        'users',
        'work',
        'fanpages',
        'bots',
        'customers',
        'branches',
        'onboardingMinutes',
      ].includes(row.id),
    ),
    ...[
      {
        id: 'automation',
        label: 'Marketing Autopilot & chăm sóc khách tự động',
        features: [
          'marketing_autopilot',
          'marketing_automation',
          'messaging_campaigns',
          'email_automation',
        ],
      },
      {
        id: 'advertising',
        label: 'Hiệu quả quảng cáo & mục tiêu kinh doanh',
        features: ['ads_performance', 'business_goals'],
      },
      {
        id: 'operations',
        label: 'Nhân sự, bán hàng, kho & tài chính',
        features: ['hrm', 'sales', 'inventory', 'finance'],
      },
      { id: 'support', label: 'Hỗ trợ ưu tiên', features: ['priority_support'] },
    ].map((group) => ({
      id: group.id,
      label: group.label,
      group: 'Tính năng',
      values: definitions.map((d) => {
        const count = group.features.filter((feature) => d.features.includes(feature)).length;
        return count === group.features.length
          ? 'Có'
          : count
            ? 'Một phần · xem đầy đủ'
            : 'Không bao gồm';
      }),
    })),
  ];
  const visibleRows = differencesOnly
    ? summaryRows.filter((row) => new Set(row.values).size > 1)
    : rows;
  const commonFeatures = Object.entries(PLAN_FEATURE_LABELS).filter(([feature]) =>
    definitions.every((d) => d.features.includes(feature)),
  );

  return (
    <>
      <div id="plans" className="grid items-stretch gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const definition = plan.entitlement!;
          const copy = positioning[definition.tier];
          const recommended = Boolean(plan.highlightLabel);
          const metrics = [
            ['Content SEO / tháng', `${number(SEO_ARTICLES_PER_MONTH[definition.tier])} bài`],
            ['Credit AI / tháng', number(definition.monthlyCredits)],
            ['Tài khoản sử dụng gói¹', number(definition.limits.users)],
            [
              'Cộng tác Công việc & Dự án¹',
              `${WORK_COLLABORATION_POLICY.members[definition.tier]} tài khoản`,
            ],
            ['Fanpage kết nối', number(definition.limits.fanpages)],
            ['Khách hàng CRM', number(definition.limits.customers)],
            ['Chatbot', number(definition.limits.bots)],
          ];
          return (
            <article
              key={plan.id}
              data-plan-tier={definition.tier}
              className={`relative flex min-w-0 flex-col rounded-2xl border bg-[#10483C] p-5 text-white sm:p-6 ${recommended ? 'border-heading ring-1 ring-heading' : 'border-teal-400/40'}`}
            >
              <div className="mb-4 flex min-h-6 flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-emerald-200">{copy.audience}</span>
                {recommended && (
                  <span className="rounded-full bg-heading px-2.5 py-1 text-xs font-semibold text-black">
                    {plan.highlightLabel}
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-bold text-white">{definition.name}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-white/85">{copy.outcome}</p>
              <div className="mt-5 flex flex-wrap items-baseline gap-x-2" data-plan-price>
                <span className="text-3xl font-bold tracking-tight text-white">
                  {formatCurrency(Number(plan.priceVnd))}
                </span>
                <span className="text-sm text-white/80">/ {plan.durationMonths} tháng</span>
              </div>
              <p className="mt-2 min-h-6 text-sm text-white/80">
                {plan.durationMonths === 1
                  ? 'Thanh toán theo tháng'
                  : `Tương đương ${formatCurrency(Number(plan.priceVnd) / plan.durationMonths)}/tháng · thanh toán một lần`}
              </p>
              <p className="mt-1 min-h-6 text-sm font-medium text-emerald-200">
                {plan.bonusMonths
                  ? `Tặng ${plan.bonusMonths} tháng · Tổng ${plan.totalUsageMonths ?? plan.durationMonths + plan.bonusMonths} tháng sử dụng`
                  : Number(plan.savingsAmount) > 0
                    ? `Tiết kiệm ${formatCurrency(Number(plan.savingsAmount))} so với trả từng tháng`
                    : 'Hạn mức được cấp lại mỗi tháng'}
              </p>
              <Button
                onClick={() => onChoose(plan)}
                disabled={pending}
                className={`mt-4 min-h-11 w-full font-semibold ${recommended ? 'bg-heading text-black hover:bg-heading/90 hover:text-black' : 'bg-teal-400 text-[#06372D] hover:bg-teal-300 hover:text-[#06372D]'}`}
              >
                {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Chọn{' '}
                {definition.name}
              </Button>
              <dl
                className="mt-5 divide-y divide-white/10 border-y border-white/15"
                data-work-collaboration={definition.tier}
              >
                {metrics.map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <dt className="text-white/85">{label}</dt>
                    <dd className="shrink-0 text-right font-semibold tabular-nums text-white">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 flex-1">
                <h3 className="text-sm font-semibold text-emerald-200">{copy.heading}</h3>
                {definition.tier !== 'BASIC' && (
                  <p className="mt-1 text-sm text-white/80">
                    Bao gồm toàn bộ tính năng {definition.tier === 'PRO' ? 'Basic' : 'Pro'}.
                  </p>
                )}
                <ul className="mt-3 space-y-3 text-sm leading-5" data-plan-benefits>
                  {benefits(definition).map((benefit) => (
                    <li key={benefit} className="flex gap-2">
                      <Check
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="#pricing-comparison"
                className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-emerald-200 underline underline-offset-4"
              >
                So sánh chi tiết
                <ChevronDown aria-hidden="true" className="h-4 w-4" />
              </a>
            </article>
          );
        })}
      </div>

      <section
        aria-labelledby="pricing-content-seo-title"
        className="space-y-2 rounded-2xl border border-teal-400/40 bg-[#10483C] p-5 text-sm leading-6 text-white/85 sm:p-6"
      >
        <h2 id="pricing-content-seo-title" className="font-semibold text-white">
          Content SEO trong mọi gói
        </h2>
        <p>Viết bài SEO bằng AI, viết hàng loạt, tối ưu nội dung và đăng WordPress qua MAZ SEO.</p>
        <p>
          Hạn mức dùng chung trong tổ chức và các website, làm mới đầu tháng theo giờ Việt Nam. Bài
          tạo lỗi không tính; viết lại toàn bài tính một lượt.
        </p>
        <p>
          Hạn mức viết SEO tính riêng với lượt đăng Auto Post và vẫn tính theo tháng khi mua gói 6
          hoặc 12 tháng.
        </p>
      </section>

      <section
        aria-labelledby="pricing-accounts-title"
        className="space-y-2 text-sm leading-6 text-white/85"
      >
        <h2 id="pricing-accounts-title" className="font-semibold text-white">
          ¹ Hai loại tài khoản được tính thế nào?
        </h2>
        <p>
          <strong className="text-white">Tài khoản sử dụng gói:</strong> đăng nhập riêng, dùng các
          tính năng theo quyền được cấp. <strong className="text-white">Tài khoản cộng tác:</strong>{' '}
          tổng số người tham gia Công việc &amp; Dự án, đã gồm chủ và tài khoản sử dụng gói; không
          cộng hai hạn mức.
        </p>
        <p>
          Ví dụ: Pro có {PLAN_DEFINITIONS.PRO.limits.users} tài khoản sử dụng gói thì có thể mời
          thêm tối đa {WORK_COLLABORATION_POLICY.members.PRO - PLAN_DEFINITIONS.PRO.limits.users}{' '}
          tài khoản chỉ cộng tác, tổng cộng {WORK_COLLABORATION_POLICY.members.PRO} tài khoản. Người
          được mời không cần mua gói riêng.
        </p>
        <details className="group">
          <summary className="min-h-11 cursor-pointer py-2 font-medium text-emerald-200">
            Cách chia sẻ và phân quyền công việc/dự án
          </summary>
          <p className="mt-1">
            Chia sẻ từng công việc hoặc cả dự án qua email, cấp quyền chỉ xem hoặc chỉnh sửa. Chủ sở
            hữu có thể đổi hoặc thu hồi quyền. Cùng một tài khoản tham gia nhiều công việc/dự án chỉ
            tính một lần. Lời mời còn hiệu lực giữ chỗ và hết hạn sau{' '}
            {WORK_COLLABORATION_POLICY.invitationTtlMs / 86400000} ngày. Tài khoản chỉ cộng tác
            không tự có quyền dùng các tính năng khác của gói.
          </p>
        </details>
      </section>

      <section
        id="pricing-comparison"
        aria-labelledby="pricing-comparison-title"
        className="scroll-mt-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="pricing-comparison-title" className="text-xl font-semibold">
              So sánh quyền lợi
            </h2>
            <p className="mt-1 text-sm text-white/80">Xem ngay phần tăng thêm khi nâng gói.</p>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-white">
            <input
              type="checkbox"
              checked={differencesOnly}
              onChange={(event) => setDifferencesOnly(event.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
            Chỉ xem điểm khác biệt
          </label>
        </div>
        <div className="space-y-2.5 md:hidden" aria-label="Bảng so sánh Basic, Pro, VIP">
          {visibleRows.map((row) => (
            <div
              key={row.id}
              data-compare-row={row.id}
              className="rounded-xl border border-teal-400/35 bg-[#0A3D31] p-3 space-y-2"
            >
              <p className="text-sm font-medium text-white">{row.label}</p>
              <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                {row.values.map((value, column) => (
                  <div
                    key={plans[column]!.id}
                    className={`rounded-lg border px-1.5 py-2 ${
                      definitions[column]!.tier === 'PRO'
                        ? 'border-emerald-400/40 bg-white/10'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-emerald-200">
                      {definitions[column]!.name}
                    </p>
                    <p
                      className={`mt-0.5 tabular-nums ${
                        value === 'Không bao gồm' ? 'text-white/60' : 'font-medium text-white'
                      }`}
                    >
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div
          role="region"
          aria-label="Bảng so sánh Basic, Pro, VIP"
          tabIndex={0}
          className="hidden overflow-x-auto rounded-xl border border-teal-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-heading md:block"
        >
          <table className="w-full text-sm leading-5">
            <caption className="sr-only">
              {differencesOnly
                ? 'Các quyền lợi khác nhau giữa các gói'
                : 'Toàn bộ tính năng và hạn mức của các gói'}
            </caption>
            <thead className="bg-[#195044] text-white">
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-10 w-[180px] bg-[#195044] px-4 py-4 text-left font-semibold sm:w-2/5"
                >
                  Quyền lợi
                </th>
                {definitions.map((d) => (
                  <th
                    key={d.tier}
                    scope="col"
                    className={`px-4 py-4 text-center font-semibold ${d.tier === 'PRO' ? 'bg-white/5 text-emerald-200' : ''}`}
                  >
                    {d.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row, index) => (
                <tr
                  key={row.id}
                  data-compare-row={row.id}
                  className={`border-t border-white/10 ${index % 2 ? 'bg-white/[0.025]' : ''}`}
                >
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 px-4 py-3 text-left font-normal text-white/90 ${index % 2 ? 'bg-[#104539]' : 'bg-[#0A3D31]'}`}
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, column) => (
                    <td
                      key={plans[column]!.id}
                      className={`px-4 py-3 text-center tabular-nums ${value === 'Không bao gồm' ? 'text-white/65' : 'font-medium text-white'} ${definitions[column]!.tier === 'PRO' ? 'bg-white/5' : ''}`}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p aria-live="polite" className="text-sm text-white/80">
          Đang hiển thị {visibleRows.length} quyền lợi
          {differencesOnly ? ' có sự khác biệt giữa các gói' : ' của các gói'}.
        </p>
        <details className="rounded-xl border border-teal-400/30 p-4">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-white">
            Cả {plans.length} gói đều bao gồm {commonFeatures.length} tính năng chung
          </summary>
          <ul className="mt-3 grid gap-3 text-sm text-white/85 sm:grid-cols-2 lg:grid-cols-3">
            {commonFeatures.map(([feature, label]) => (
              <li key={feature} className="flex gap-2">
                <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </details>
        <p className="text-sm leading-6 text-white/80">
          Hạn mức không thay đổi giữa kỳ 1, 6 và 12 tháng của cùng hạng gói. Credit AI cấp mỗi
          tháng, hết hạn cuối kỳ tháng và không cộng dồn; credit mua thêm được giữ riêng. Phí quảng
          cáo, tên miền và tin nhắn bên thứ ba thanh toán riêng. Khi đổi hạng, gói mới bắt đầu sau
          thời hạn gói đã mua.
        </p>
      </section>
    </>
  );
}
