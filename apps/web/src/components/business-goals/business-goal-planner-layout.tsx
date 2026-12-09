'use client';

import { Calculator, ChevronDown, Info, Sparkles } from 'lucide-react';
import {
  BUSINESS_MODELS,
  INDUSTRY_TEMPLATES,
  changeBusinessModel,
  type BusinessGoalPlan,
  type BusinessModel,
  type BusinessPlanCalculation,
} from '@marketingspa/shared/dist/business-goal-planner';
import { businessPlanSummary } from '@/lib/business-goal-plan';
import { formatVnd } from '@/lib/format';
import {
  PlanNumberField,
  PlannerCapacityFields,
  PlannerCapacityResult,
  PlannerMarketing,
} from './business-goal-planner';

const count = (value: number) =>
  new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value);
const compactMoney = (value: number) =>
  Math.abs(value) >= 1_000_000_000
    ? `${count(value / 1_000_000_000)} tỷ đ`
    : Math.abs(value) >= 1_000_000
      ? `${count(value / 1_000_000)} triệu đ`
      : formatVnd(value);

export function BusinessGoalPlanner({
  plan,
  onChange,
  result,
  onSample,
  onCalculate,
}: {
  plan: BusinessGoalPlan;
  onChange: (plan: BusinessGoalPlan) => void;
  result: BusinessPlanCalculation;
  onSample: () => void;
  onCalculate: () => void;
}) {
  const config = BUSINESS_MODELS[plan.model];
  const project = plan.model === 'project';
  const r = result.ok ? result : null;
  const errors = result.ok ? {} : result.errors;
  const patch = (values: Partial<BusinessGoalPlan>) => onChange({ ...plan, ...values });
  const number = (field: keyof BusinessGoalPlan, label: string, unit = 'đ', hint?: string) => (
    <PlanNumberField
      plan={plan}
      field={field}
      label={label}
      unit={unit}
      hint={hint}
      errors={errors}
      onChange={patch}
    />
  );
  const targetLabel = project
    ? 'Bạn cần hoàn thành'
    : plan.model === 'appointment'
      ? 'Bạn cần phục vụ'
      : 'Bạn cần bán';

  return (
    <div id="business-goal-service-content" data-testid="business-goal-planner">
      <div className="goal-setup">
        <label className="goal-picker" htmlFor="plan-model">
          <span>Mô hình kinh doanh</span>
          <select
            id="plan-model"
            className="goal-select"
            value={plan.model}
            onChange={(event) =>
              onChange(changeBusinessModel(plan, event.target.value as BusinessModel))
            }
          >
            {(Object.keys(BUSINESS_MODELS) as BusinessModel[]).map((model) => (
              <option key={model} value={model}>
                {BUSINESS_MODELS[model].label}
              </option>
            ))}
          </select>
        </label>
        {Object.keys(INDUSTRY_TEMPLATES[plan.model]).length > 1 && (
          <label className="goal-picker" htmlFor="plan-industry">
            <span>Mẫu ngành</span>
            <select
              id="plan-industry"
              className="goal-select"
              value={plan.industry}
              onChange={(event) => patch({ industry: event.target.value })}
            >
              {Object.entries(INDUSTRY_TEMPLATES[plan.model]).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" className="goal-sample" onClick={onSample}>
          <Sparkles size={17} aria-hidden="true" />
          Dùng dữ liệu mẫu
        </button>
      </div>

      <div className="goal-workspace">
        <section className="goal-panel" aria-labelledby="goal-input-heading">
          <header className="goal-panel-heading">
            <h2 id="goal-input-heading">
              <span className="goal-step">1</span>Nhập số liệu
            </h2>
            <span className="goal-small">Theo tháng</span>
          </header>
          <form
            className="goal-form"
            onSubmit={(event) => {
              event.preventDefault();
              onCalculate();
            }}
            noValidate
          >
            <fieldset className="goal-target">
              <legend>Bạn muốn đạt mục tiêu nào?</legend>
              <div className="goal-segments" role="group" aria-label="Chọn mục tiêu">
                {(
                  [
                    ['profit', 'Lợi nhuận'],
                    ['revenue', 'Doanh thu'],
                    ['both', 'Cả hai'],
                  ] as const
                ).map(([target, label]) => (
                  <button
                    key={target}
                    id={`plan-target-${target}`}
                    type="button"
                    aria-pressed={plan.target === target}
                    onClick={() => patch({ target })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="goal-fields">
              {plan.target !== 'revenue' &&
                number(
                  'targetProfit',
                  'Lợi nhuận mong muốn / tháng',
                  'đ',
                  'Số tiền muốn giữ lại sau chi phí, trước thuế.',
                )}
              {plan.target !== 'profit' &&
                number(
                  'targetRevenue',
                  'Doanh thu mục tiêu / tháng',
                  'đ',
                  'Tổng tiền bán hàng hoặc dịch vụ trong tháng.',
                )}
              {number(
                'price',
                project && plan.projectRecognition === 'monthly-allocation'
                  ? 'Doanh thu / hợp đồng trong tháng'
                  : config.priceLabel,
                'đ',
                project && plan.projectRecognition === 'monthly-allocation'
                  ? 'Chỉ nhập phần doanh thu được ghi nhận trong tháng.'
                  : plan.model === 'food'
                    ? 'Tổng tiền một hóa đơn, có thể gồm nhiều món.'
                    : `Số tiền trung bình thu được từ một ${config.unit}.`,
              )}
              <PlanNumberField
                plan={plan}
                field={plan.variableMode === 'amount' ? 'variableAmount' : 'variablePercent'}
                label="Chi phí biến đổi"
                unit={plan.variableMode === 'amount' ? 'đ' : '%'}
                hint={
                  project && plan.projectRecognition === 'monthly-allocation'
                    ? 'Chỉ nhập phần chi phí của hợp đồng thuộc tháng đang tính.'
                    : config.costHint
                }
                errors={errors}
                onChange={patch}
                labelAction={
                  <select
                    id="plan-variableMode"
                    className="goal-cost-select"
                    value={plan.variableMode}
                    aria-label="Cách nhập chi phí biến đổi"
                    onChange={(event) => {
                      const mode = event.target.value as BusinessGoalPlan['variableMode'];
                      patch({
                        variableMode: mode,
                        ...(mode === 'percent'
                          ? {
                              variablePercent:
                                plan.price && plan.variableAmount != null
                                  ? (plan.variableAmount / plan.price) * 100
                                  : null,
                            }
                          : {
                              variableAmount:
                                plan.price != null && plan.variablePercent != null
                                  ? (plan.price * plan.variablePercent) / 100
                                  : null,
                            }),
                      });
                    }}
                  >
                    <option value="amount">Tiền / {config.unit}</option>
                    <option value="percent">% doanh thu</option>
                  </select>
                }
              />
              {number(
                'fixedCost',
                'Chi phí cố định / tháng',
                'đ',
                'Tiền thuê, lương cố định và vận hành. Không cộng trùng chi phí theo đơn.',
              )}
              {!project &&
                number(
                  'days',
                  'Số ngày hoạt động / tháng',
                  'ngày',
                  'Dùng để chia mục tiêu tháng thành mỗi ngày.',
                )}
              <PlannerCapacityFields plan={plan} errors={errors} onChange={patch} section="basic" />
            </div>
            <div className="goal-form-note">
              <Info size={16} aria-hidden="true" />
              <span>
                Nhập giá và chi phí trên cùng một {config.unit}. Kết quả tự cập nhật khi bạn nhập.
              </span>
            </div>
            <button type="submit" className="goal-calculate">
              <Calculator size={18} aria-hidden="true" />
              Tính mục tiêu
            </button>
          </form>
        </section>

        <section className="goal-panel goal-result" aria-labelledby="goal-result-heading">
          <header className="goal-panel-heading">
            <h2 id="goal-result-heading">
              <span className="goal-step">2</span>Kế hoạch cần đạt
            </h2>
            <span className="goal-estimate">Ước tính</span>
          </header>
          <div className="goal-result-body" aria-live="polite">
            {!r ? (
              <div role="alert" className="goal-validation">
                <strong>Hãy kiểm tra số liệu</strong>
                {Object.entries(errors).map(([key, message]) => (
                  <p key={key}>{message}</p>
                ))}
              </div>
            ) : (
              <>
                <div className="goal-hero">
                  <p className="goal-hero-label">{targetLabel}</p>
                  <p className="goal-hero-value" data-testid="plan-main-value">
                    <strong>
                      {project
                        ? count(r.monthlyUnits)
                        : r.dailyWhole == null
                          ? '—'
                          : count(r.dailyWhole)}
                    </strong>
                    <span>
                      {config.unit} / {project ? 'tháng' : 'ngày'}
                    </span>
                  </p>
                  <p className="goal-hero-month">
                    {count(r.monthlyUnits)} {config.unit} trong tháng
                  </p>
                  <p className="goal-hero-hint">
                    {project ? (
                      'Tính theo phần doanh thu hoàn thành trong tháng.'
                    ) : r.dailyAverage == null ? (
                      <button
                        type="button"
                        className="cursor-pointer bg-transparent p-0 text-left text-inherit underline decoration-dotted underline-offset-4"
                        onClick={() => document.getElementById('plan-days')?.focus()}
                      >
                        Nhập số ngày hoạt động để xem mục tiêu mỗi ngày.
                      </button>
                    ) : r.dailyAverage !== r.dailyWhole ? (
                      `Làm tròn lên từ ${count(r.dailyAverage)} ${config.unit}/ngày.`
                    ) : (
                      `Chia đều trong ${count(plan.days!)} ngày hoạt động.`
                    )}
                  </p>
                </div>
                <p className="sr-only" data-testid="plan-summary">
                  {businessPlanSummary(plan, r)}
                </p>
                <dl className="goal-finances">
                  <div>
                    <dt>Doanh thu dự kiến / tháng</dt>
                    <dd>{formatVnd(r.monthlyRevenue)}</dd>
                  </div>
                  <div className="goal-profit">
                    <dt>Lợi nhuận trước thuế / tháng</dt>
                    <dd>{formatVnd(r.monthlyProfit)}</dd>
                  </div>
                  <div>
                    <dt>Doanh thu hòa vốn / tháng</dt>
                    <dd>{compactMoney(r.breakEvenRevenue)}</dd>
                  </div>
                </dl>
                {plan.marketingEnabled && !plan.adBudgetIncluded && !!r.marketing?.adBudget && (
                  <p className="goal-budget-note">
                    Lợi nhuận chưa trừ ngân sách quảng cáo mới ở bên dưới.
                  </p>
                )}
                <PlannerCapacityResult plan={plan} result={r} />
                <details className="goal-calculation-details">
                  <summary>
                    Xem bảng tính chi tiết
                    <ChevronDown size={17} aria-hidden="true" />
                  </summary>
                  <dl className="goal-detail-list">
                    {[
                      ['Phần tiền còn lại / ' + config.unit, formatVnd(r.contribution)],
                      ['Tỷ lệ sau chi phí biến đổi', count(r.contributionRate * 100) + '%'],
                      ['Doanh thu hòa vốn lý thuyết', formatVnd(r.breakEvenRevenue)],
                      [
                        'Doanh thu tại số ' + config.unit + ' hòa vốn',
                        formatVnd(r.breakEvenWholeRevenue),
                      ],
                      [
                        'Tổng sản lượng hòa vốn / tháng',
                        count(r.breakEvenUnits) + ' ' + config.unit,
                      ],
                      ['Sản lượng mục tiêu / tháng', count(r.monthlyUnits) + ' ' + config.unit],
                      ...(r.profitUnits !== null
                        ? [
                            [
                              'Sản lượng đạt lợi nhuận / tháng',
                              count(r.profitUnits) + ' ' + config.unit,
                            ],
                          ]
                        : []),
                      ...(r.revenueUnits !== null
                        ? [
                            [
                              'Sản lượng đạt doanh thu / tháng',
                              count(r.revenueUnits) + ' ' + config.unit,
                            ],
                          ]
                        : []),
                      ...(r.dailyAverage !== null
                        ? [['Trung bình mỗi ngày', count(r.dailyAverage) + ' ' + config.unit]]
                        : []),
                      ['Biến phí tại mục tiêu', formatVnd(r.monthlyVariableCost)],
                      ...(r.bookingsNeeded !== null
                        ? [['Lịch cần đặt / tháng', count(r.bookingsNeeded) + ' lịch']]
                        : []),
                      ...(r.hoursRequired !== null
                        ? [['Giờ công cần / tháng', count(r.hoursRequired) + ' giờ']]
                        : []),
                      ...(r.capacity.monthlyUnits !== null
                        ? [
                            [
                              'Công suất hoàn thành / tháng',
                              count(r.capacity.monthlyUnits) + ' ' + config.unit,
                            ],
                            ['Doanh thu tại công suất tối đa', formatVnd(r.revenueAtCapacity!)],
                            ['Lợi nhuận tại công suất tối đa', formatVnd(r.profitAtCapacity!)],
                          ]
                        : []),
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </>
            )}
          </div>
        </section>
      </div>
      <div className="goal-advanced">
        <PlannerCapacityFields plan={plan} errors={errors} onChange={patch} section="advanced" />
      </div>
      <div className="goal-advanced">
        <PlannerMarketing plan={plan} result={r} onChange={patch} />
      </div>
    </div>
  );
}
