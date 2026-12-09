import {
  DEFAULT_BUSINESS_PLAN,
  BUSINESS_MODELS,
  businessGoalPlannerSchema,
  type BusinessGoalPlan,
  type BusinessPlanResult,
} from '@marketingspa/shared/dist/business-goal-planner';
import type { BusinessGoalInput, BusinessGoalScenario } from '@/types/business-goals';
import {
  defaultBusinessGoalFormState,
  computeTotalRevenue,
  computeTotalVariableCost,
  computeTotalFixedCost,
  computeTotalMarketing,
  type BusinessGoalFormState,
} from './business-goal-form';

export function planFromLegacy(input: BusinessGoalInput & { planner?: unknown }): BusinessGoalPlan {
  const saved = businessGoalPlannerSchema.safeParse(input.planner);
  if (saved.success) return saved.data;
  const price = Number(input.averageRevenuePerTransaction);
  return {
    ...DEFAULT_BUSINESS_PLAN,
    price,
    target: 'revenue',
    targetRevenue: price * Number(input.currentTransactionCount),
    variableMode: 'percent',
    variablePercent: Number(input.variableCostRate),
    variableAmount: (price * Number(input.variableCostRate)) / 100,
    fixedCost: Number(input.fixedCost),
    targetProfit: Number(input.targetProfit),
    days: null,
  };
}

export function planFromLegacyDraft(state: BusinessGoalFormState): BusinessGoalPlan {
  const revenue = computeTotalRevenue(state);
  const price = state.avgRevenuePerTransaction;
  return {
    ...DEFAULT_BUSINESS_PLAN,
    price,
    targetRevenue: revenue,
    targetProfit: state.targetProfit,
    variableMode: 'percent',
    variablePercent: revenue > 0 ? (computeTotalVariableCost(state) / revenue) * 100 : null,
    variableAmount: revenue > 0 ? (computeTotalVariableCost(state) / revenue) * price : null,
    fixedCost: computeTotalFixedCost(state) + computeTotalMarketing(state),
    days: null,
  };
}

export function apiInputFromPlan(
  plan: BusinessGoalPlan,
  result: BusinessPlanResult,
): BusinessGoalInput {
  return {
    averageRevenuePerTransaction: result.price,
    currentTransactionCount: result.monthlyUnits,
    variableCostRate: (result.variablePerUnit / result.price) * 100,
    fixedCost: plan.fixedCost!,
    targetProfit:
      plan.targetProfit != null && plan.targetProfit >= 0 && plan.targetProfit <= 999_999_999_999
        ? plan.targetProfit
        : 0,
    leadConversionRate: 0,
  };
}

export function planFromScenario(scenario: BusinessGoalScenario): BusinessGoalPlan {
  if (scenario.planner != null && !businessGoalPlannerSchema.safeParse(scenario.planner).success)
    throw new Error(
      'Kịch bản dùng phiên bản dữ liệu chưa được hỗ trợ hoặc bị hỏng. Dữ liệu gốc được giữ nguyên.',
    );
  return planFromLegacy(scenario);
}

export function parsePlanNumber(raw: string, money: boolean): number | null {
  const clean = raw.trim().replace(/[\s\u00a0]/g, '');
  if (!clean) return null;
  const valid = money
    ? /^-?(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(clean)
    : /^-?\d+(?:[.,]\d+)?$/.test(clean);
  return valid ? Number(money ? clean.replace(/\./g, '') : clean.replace(',', '.')) : NaN;
}

export function businessPlanSummary(plan: BusinessGoalPlan, result: BusinessPlanResult): string {
  const format = (n: number) =>
    new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(n);
  const unit = BUSINESS_MODELS[plan.model].unit;
  let summary = `Cần ${format(result.monthlyUnits)} ${unit}/tháng`;
  if (plan.model !== 'project' && result.dailyAverage !== null)
    summary += `, trung bình ${format(result.dailyAverage)} ${unit}/ngày`;
  summary += '.';
  if (result.monthlyProfit < 0) summary += ' Doanh thu mục tiêu hiện chưa đủ hòa vốn.';
  else
    summary += ` Lợi nhuận dự kiến ${format(result.monthlyProfit / 1_000_000)} triệu đồng, trước thuế.`;
  if (result.capacity.status === 'missing')
    summary += ` Bổ sung ${result.capacity.missing.join(', ').toLocaleLowerCase('vi-VN')} để đánh giá công suất.`;
  else if (plan.model === 'appointment')
    summary += ` Cần ${format(result.capacity.requiredSlots!)} lịch, có ${format(result.capacity.monthlySlots!)} chỗ đặt lịch/tháng${result.capacity.status === 'over' ? ' — vượt công suất.' : '.'}`;
  else
    summary +=
      result.capacity.status === 'over'
        ? ` Vượt công suất: còn thiếu ${format(-result.capacity.spareUnits!)} ${unit}/tháng.`
        : ' Mục tiêu nằm trong công suất dự kiến.';
  if (plan.marketingEnabled && !plan.adBudgetIncluded && result.marketing?.adBudget)
    summary += ' Ngân sách quảng cáo mới chưa được cộng vào chi phí kinh doanh.';
  return summary;
}

export interface PlanDraftScope {
  organizationId: string;
  userId: string;
}
type DraftStorage = Pick<Storage, 'getItem' | 'setItem'>;
const draftKey = (scope: PlanDraftScope) =>
  `ms_business_goal_draft:v2:${encodeURIComponent(scope.organizationId)}:${encodeURIComponent(scope.userId)}`;

export function savePlanDraft(
  plan: BusinessGoalPlan,
  scope: PlanDraftScope,
  storage?: DraftStorage,
): boolean {
  try {
    if (
      !scope.organizationId ||
      !scope.userId ||
      !businessGoalPlannerSchema.safeParse(plan).success
    )
      return false;
    const target = storage ?? window.localStorage;
    target.setItem(draftKey(scope), JSON.stringify({ version: 2, ...scope, plan }));
    return true;
  } catch {
    return false;
  }
}

export function loadPlanDraft(
  scope: PlanDraftScope,
  storage?: DraftStorage,
): { status: 'missing' | 'valid' | 'invalid' | 'blocked'; plan?: BusinessGoalPlan } {
  try {
    if (!scope.organizationId || !scope.userId) return { status: 'missing' };
    const target = storage ?? window.localStorage;
    const raw = target.getItem(draftKey(scope));
    if (!raw) return { status: 'missing' };
    const saved = JSON.parse(raw);
    const parsed = businessGoalPlannerSchema.safeParse(saved?.plan);
    if (
      saved?.version !== 2 ||
      saved.organizationId !== scope.organizationId ||
      saved.userId !== scope.userId ||
      !parsed.success
    )
      return { status: 'invalid' };
    return { status: 'valid', plan: parsed.data };
  } catch {
    return { status: 'blocked' };
  }
}

/** Unscoped legacy drafts are imported only by an explicit user action. */
export function importLegacyPlanDraft(storage?: DraftStorage): BusinessGoalPlan | null {
  try {
    const raw = (storage ?? window.localStorage).getItem('ms_business_goal_draft');
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (
      !saved ||
      typeof saved !== 'object' ||
      ['avgRevenuePerTransaction', 'transactionCount', 'totalRevenueManual', 'targetProfit'].some(
        (key) => typeof saved[key] !== 'number' || !Number.isFinite(saved[key]),
      )
    )
      return null;
    const state = { ...defaultBusinessGoalFormState, ...saved } as BusinessGoalFormState;
    for (const key of ['variableCostLines', 'fixedCostLines', 'marketingLines'] as const) {
      if (
        !Array.isArray(state[key]) ||
        state[key].some(
          (line) => !line || typeof line.amount !== 'number' || !Number.isFinite(line.amount),
        )
      )
        return null;
    }
    const plan = planFromLegacyDraft(state);
    return businessGoalPlannerSchema.safeParse(plan).success ? plan : null;
  } catch {
    return null;
  }
}
