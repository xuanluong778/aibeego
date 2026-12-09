'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  BUSINESS_MODELS,
  type BusinessGoalPlan,
  type BusinessPlanCalculation,
  type PlanErrors,
} from '@marketingspa/shared/dist/business-goal-planner';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { formatVnd } from '@/lib/format';
import { parsePlanNumber } from '@/lib/business-goal-plan';

const SELECT = 'goal-select';
const count = (n: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(n);

function formatPlanInput(n: number | null, unit: string): string {
  return n == null || !Number.isFinite(n)
    ? ''
    : new Intl.NumberFormat('vi-VN', {
        maximumFractionDigits: 4,
        useGrouping: unit === 'đ',
      }).format(n);
}

export function PlanNumberField({
  plan,
  field,
  label,
  unit = 'đ',
  hint,
  errors,
  onChange,
  labelAction,
}: {
  plan: BusinessGoalPlan;
  field: keyof BusinessGoalPlan;
  label: string;
  unit?: string;
  hint?: string;
  errors: PlanErrors;
  onChange: (patch: Partial<BusinessGoalPlan>) => void;
  labelAction?: ReactNode;
}) {
  const value = plan[field] as number | null;
  const [raw, setRaw] = useState(() => formatPlanInput(value, unit));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused && (value == null || Number.isFinite(value))) setRaw(formatPlanInput(value, unit));
  }, [value, focused, unit]);
  const id = `plan-${field}`;
  return (
    <div className="goal-field">
      <div className="goal-field-heading">
        <label htmlFor={id} className="goal-field-label">
          {label}
        </label>
        {labelAction}
      </div>
      <div className="goal-input-wrap">
        <Input
          id={id}
          value={raw}
          inputMode={unit === 'đ' ? 'numeric' : 'decimal'}
          autoComplete="off"
          placeholder="Nhập số liệu"
          aria-invalid={!!errors[field]}
          aria-describedby={errors[field] || hint ? `${id}-hint` : undefined}
          className={cn('goal-input', errors[field] && 'goal-input-error')}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setRaw(e.target.value);
            onChange({ [field]: parsePlanNumber(e.target.value, unit === 'đ') });
          }}
        />
        <span className="goal-unit">{unit}</span>
      </div>
      {(errors[field] || hint) && (
        <p id={`${id}-hint`} className={errors[field] ? 'goal-field-error' : 'goal-hint'}>
          {errors[field] || hint}
        </p>
      )}
    </div>
  );
}

export function PlannerMarketing({
  plan,
  result,
  onChange,
}: {
  plan: BusinessGoalPlan;
  result: Extract<BusinessPlanCalculation, { ok: true }> | null;
  onChange: (patch: Partial<BusinessGoalPlan>) => void;
}) {
  const marketing = result?.marketing;
  const errors = marketing?.errors ?? {};
  const field = (key: keyof BusinessGoalPlan, label: string, unit: string) => (
    <PlanNumberField
      key={key}
      plan={plan}
      field={key}
      label={label}
      unit={unit}
      errors={errors}
      onChange={onChange}
    />
  );
  return (
    <details
      className="goal-disclosure"
      open={plan.marketingEnabled}
      onToggle={(event) => {
        if (event.currentTarget.open !== plan.marketingEnabled)
          onChange({ marketingEnabled: event.currentTarget.open });
      }}
    >
      <summary className="cursor-pointer text-sm font-medium">
        Mục tiêu khách mới (tùy chọn)
      </summary>
      <div className="mt-4 space-y-4">
        <p className="text-xs text-white/65">
          Tính riêng khách mới từ quảng cáo. Tổng số đơn còn có thể đến từ khách quay lại; không tự
          quy đổi mọi đơn thành khách mới.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {field('newCustomers', 'Khách mới cần có / tháng', 'người')}
          <div className="space-y-1.5">
            <label htmlFor="plan-conversionMode" className="text-sm">
              Cách chuyển đổi
            </label>
            <select
              id="plan-conversionMode"
              className={SELECT}
              value={plan.conversionMode}
              onChange={(e) =>
                onChange({ conversionMode: e.target.value as BusinessGoalPlan['conversionMode'] })
              }
            >
              <option value="direct">Lead → khách mới đã mua</option>
              <option value="booking">Lead → lịch hẹn → hoàn thành</option>
            </select>
          </div>
          {field(
            'leadConversionPercent',
            plan.conversionMode === 'booking' ? 'Lead → lịch hẹn' : 'Lead → khách mới đã mua',
            '%',
          )}
          {plan.conversionMode === 'booking' &&
            field('marketingCompletionPercent', 'Lịch hẹn → lượt hoàn thành', '%')}
          {field('costPerLead', 'Chi phí / lead dự kiến', 'đ')}
        </div>
        <label className="flex items-start gap-2 text-sm text-white/80">
          <input
            type="checkbox"
            checked={plan.adBudgetIncluded}
            onChange={(event) => onChange({ adBudgetIncluded: event.target.checked })}
            className="mt-1 h-4 w-4 shrink-0 accent-orange-500"
          />
          Ngân sách quảng cáo đã nằm trong chi phí kinh doanh tôi nhập.
        </label>
        <p className="text-xs text-white/65">
          {plan.adBudgetIncluded
            ? 'Không cộng ngân sách thêm lần nữa.'
            : 'Ngân sách bên dưới chưa được cộng vào chi phí kinh doanh. Nếu dùng kế hoạch này, bạn cần cập nhật chi phí phù hợp.'}{' '}
          Hệ thống không tự cộng ngân sách vào chi phí cố định.
        </p>
        <div className="grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2" aria-live="polite">
          <div>
            <p className="text-xs text-white/65">Lead cần có / tháng</p>
            <p data-testid="plan-marketing-leads" className="mt-1 text-xl font-semibold">
              {marketing?.leadsNeeded == null ? '—' : count(marketing.leadsNeeded)}
            </p>
          </div>
          <div>
            <p className="text-xs text-white/65">Ngân sách dự kiến</p>
            <p data-testid="plan-marketing-budget" className="mt-1 text-xl font-semibold">
              {marketing?.adBudget == null ? '—' : formatVnd(marketing.adBudget)}
            </p>
          </div>
        </div>
        {marketing?.missing.length ? (
          <p className="text-xs text-white/65">Chưa đủ dữ liệu: {marketing.missing.join(', ')}.</p>
        ) : null}
        <details className="border-t border-white/10 pt-3">
          <summary className="cursor-pointer text-sm text-white/80">
            Đối chiếu khách mới thực tế
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {field('actualAdSpend', 'Chi phí quảng cáo thực tế', 'đ')}
            {field('actualLeads', 'Lead thực tế', 'lead')}
            {field('actualCustomers', 'Khách mới đã mua thực tế', 'người')}
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-white/65">Chi phí / lead</dt>
              <dd>
                {marketing?.actualCostPerLead == null
                  ? '—'
                  : formatVnd(marketing.actualCostPerLead)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-white/65">Chi phí / khách mới</dt>
              <dd data-testid="plan-marketing-cac">
                {marketing?.actualCostPerCustomer == null
                  ? '—'
                  : formatVnd(marketing.actualCostPerCustomer)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-white/65">Tỷ lệ chuyển đổi thực tế</dt>
              <dd>
                {marketing?.actualConversionPercent == null
                  ? '—'
                  : count(marketing.actualConversionPercent) + '%'}
              </dd>
            </div>
          </dl>
        </details>
      </div>
    </details>
  );
}

export function PlannerCapacityFields({
  plan,
  errors,
  onChange,
  section = 'all',
}: {
  plan: BusinessGoalPlan;
  errors: PlanErrors;
  onChange: (patch: Partial<BusinessGoalPlan>) => void;
  section?: 'basic' | 'advanced' | 'all';
}) {
  const field = (key: keyof BusinessGoalPlan, label: string, unit: string, hint?: string) => (
    <PlanNumberField
      key={key}
      plan={plan}
      field={key}
      label={label}
      unit={unit}
      hint={hint}
      errors={errors}
      onChange={onChange}
    />
  );
  if (section === 'basic' && (plan.model === 'project' || plan.model === 'appointment'))
    return null;
  if (section === 'advanced' && plan.model === 'retail') return null;
  if (plan.model === 'project')
    return (
      <details className="goal-disclosure">
        <summary className="cursor-pointer text-sm text-white/80">
          Giờ công & kỳ doanh thu (tùy chọn)
        </summary>
        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="plan-projectCapacityMode" className="text-sm">
              Cách tính công suất
            </label>
            <select
              id="plan-projectCapacityMode"
              className={SELECT}
              value={plan.projectCapacityMode}
              onChange={(e) =>
                onChange({
                  projectCapacityMode: e.target.value as BusinessGoalPlan['projectCapacityMode'],
                })
              }
            >
              <option value="hours">Theo giờ công trong tháng</option>
              <option value="contracts">Theo số hợp đồng tối đa / tháng</option>
            </select>
          </div>
          {plan.projectCapacityMode === 'hours' ? (
            <>
              {field('monthlyHours', 'Tổng giờ công khả dụng / tháng', 'giờ')}
              {field('hoursPerContract', 'Giờ công / hợp đồng trong tháng', 'giờ')}
            </>
          ) : (
            field('monthlyContracts', 'Số hợp đồng tối đa / tháng', 'HĐ')
          )}
          <div className="space-y-1.5">
            <label htmlFor="plan-projectRecognition" className="text-sm">
              Kỳ doanh thu của hợp đồng
            </label>
            <select
              id="plan-projectRecognition"
              className={SELECT}
              value={plan.projectRecognition}
              onChange={(e) =>
                onChange({
                  projectRecognition: e.target.value as BusinessGoalPlan['projectRecognition'],
                })
              }
            >
              <option value="completed">Hoàn thành trong tháng</option>
              <option value="monthly-allocation">Kéo dài nhiều tháng</option>
            </select>
          </div>
          <p className="text-xs text-white/65">
            {plan.projectRecognition === 'monthly-allocation'
              ? 'Với hợp đồng nhiều tháng, bạn cần nhập doanh thu, biến phí và giờ công thuộc tháng đang tính cho mỗi hợp đồng. Hệ thống không tự phân bổ toàn bộ giá trị hợp đồng.'
              : 'Mẫu này giả định doanh thu và chi phí của hợp đồng được ghi nhận trong tháng hoàn thành.'}
          </p>
        </div>
      </details>
    );
  if (plan.model === 'appointment')
    return (
      <details className="goal-disclosure">
        <summary className="cursor-pointer text-sm text-white/80">
          Công suất lịch hẹn (tùy chọn)
        </summary>
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {field('staff', 'Nhân sự phục vụ đồng thời', 'người')}
            {field(
              'stations',
              'Giường / ghế / phòng',
              'chỗ',
              'Có thể bỏ trống nếu không giới hạn.',
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('hoursPerDay', 'Giờ làm việc / ngày', 'giờ')}
            {field('serviceMinutes', 'Thời lượng / lượt', 'phút')}
          </div>
          {field('bufferMinutes', 'Chuẩn bị, vệ sinh giữa hai lượt', 'phút')}
          {field(
            'completionPercent',
            'Tỷ lệ lịch hẹn hoàn thành',
            '%',
            'Ví dụ 90%: 100 lịch được đặt thì khoảng 90 lượt hoàn thành.',
          )}
          <p className="text-xs text-white/60">
            Ước tính mỗi lượt dùng một nhân sự và một vị trí phục vụ. Số lịch cần đặt được so với số
            chỗ đặt lịch; đã tính tỷ lệ hoàn thành một lần.
          </p>
        </div>
      </details>
    );
  if (plan.model !== 'food' && plan.model !== 'retail') return null;
  return (
    <div className="space-y-4">
      {section !== 'advanced' && (plan.capacityMode === 'direct' || plan.model === 'retail')
        ? field(
            'dailyCapacity',
            'Công suất phục vụ / ngày',
            'đơn',
            'Tùy chọn: tổng đơn có thể hoàn thành, gồm tại chỗ và mang đi.',
          )
        : null}
      {plan.model === 'food' && section !== 'basic' && (
        <details className="goal-disclosure">
          <summary className="cursor-pointer text-sm text-white/80">
            Ước tính công suất từ chỗ ngồi
          </summary>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm" htmlFor="plan-capacityMode">
                Cách nhập công suất
              </label>
              <select
                id="plan-capacityMode"
                className={SELECT}
                value={plan.capacityMode}
                onChange={(e) =>
                  onChange({ capacityMode: e.target.value as BusinessGoalPlan['capacityMode'] })
                }
              >
                <option value="direct">Nhập tổng số đơn/ngày</option>
                <option value="estimate">Ước tính từ chỗ ngồi và mang đi</option>
              </select>
            </div>
            {plan.capacityMode === 'estimate' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field('seats', 'Số chỗ ngồi', 'chỗ')}
                  {field('seatTurns', 'Lượt quay vòng / ngày', 'lượt')}
                </div>
                {field(
                  'guestsPerOrder',
                  'Khách trung bình / một hóa đơn',
                  'khách',
                  'Dùng để quy đổi lượt khách tại chỗ thành số đơn.',
                )}
                {field('takeawayCapacity', 'Đơn mang đi, giao hàng / ngày', 'đơn')}
                {field(
                  'sharedDailyLimit',
                  'Giới hạn chung của bếp và nhân sự / ngày',
                  'đơn',
                  'Công suất cuối cùng không vượt giới hạn chung này.',
                )}
              </>
            )}
            <p className="text-xs text-white/60">
              Đây là công suất ước tính. Chỗ ngồi và đơn mang đi có thể cùng bị giới hạn bởi bếp
              hoặc nhân sự.
            </p>
          </div>
        </details>
      )}
    </div>
  );
}
export function PlannerCapacityResult({
  plan,
  result,
}: {
  plan: BusinessGoalPlan;
  result: Extract<BusinessPlanCalculation, { ok: true }>;
}) {
  const c = result.capacity;
  if (c.status === 'missing')
    return (
      <p className="goal-capacity-missing" data-testid="plan-capacity-status">
        Chưa đủ dữ liệu công suất: {c.missing.join(', ')}.
      </p>
    );
  const over = c.status === 'over';
  const ratio = c.utilization;
  const unit = BUSINESS_MODELS[plan.model].unit;
  const project = plan.model === 'project';
  const spare = project || !plan.days ? c.spareUnits! : c.spareUnits! / plan.days;
  return (
    <div className="goal-capacity">
      <div className="goal-capacity-heading">
        <span>Khả năng phục vụ</span>
        <span
          data-testid="plan-capacity-status"
          className={cn('goal-capacity-status', over && 'goal-capacity-over')}
        >
          {over ? 'Vượt công suất' : 'Trong công suất dự kiến'}
        </span>
      </div>
      <div className="goal-capacity-numbers">
        <strong>
          {ratio == null ? 'Không có công suất khả dụng' : `${count(ratio * 100)}% công suất`}
        </strong>
        <span>{c.monthlyUnits == null ? '' : `Tối đa ${count(c.monthlyUnits)} ${unit}/tháng`}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Sử dụng công suất"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, (ratio ?? (over ? 1 : 0)) * 100)}
        className="goal-capacity-meter"
      >
        <div
          className={over ? 'goal-capacity-meter-over' : undefined}
          style={{ width: `${Math.min(100, (ratio ?? (over ? 1 : 0)) * 100)}%` }}
        />
      </div>
      <p className="goal-capacity-note">
        {over ? 'Còn thiếu' : 'Còn dư'} {count(Math.abs(spare))} {unit} /{' '}
        {project ? 'tháng' : 'ngày (trung bình)'}.
        {over ? ' Cân nhắc tăng công suất, tăng giá trị đơn hoặc giảm chi phí.' : ''}
      </p>
      {plan.model === 'appointment' && (
        <p className="goal-capacity-note">
          Cần {count(c.requiredSlots!)} lịch / {count(c.monthlySlots!)} chỗ đặt lịch trong tháng.
        </p>
      )}
    </div>
  );
}
