import { z } from 'zod';

/** Versioned inputs for this feature only. Legacy business-goal inputs remain supported. */
const value = z.number().finite().nullable();
export const businessGoalPlannerSchema = z
  .object({
    version: z.literal(1),
    model: z.enum(['retail', 'food', 'appointment', 'project']),
    industry: z.string().max(40),
    target: z.enum(['revenue', 'profit', 'both']),
    price: value,
    variableMode: z.enum(['amount', 'percent']),
    variableAmount: value,
    variablePercent: value,
    fixedCost: value,
    targetRevenue: value,
    targetProfit: value,
    days: value,
    capacityMode: z.enum(['direct', 'estimate']),
    dailyCapacity: value,
    seats: value,
    seatTurns: value,
    guestsPerOrder: value,
    takeawayCapacity: value,
    sharedDailyLimit: value,
    staff: value,
    stations: value,
    hoursPerDay: value,
    serviceMinutes: value,
    bufferMinutes: value,
    completionPercent: value,
    projectCapacityMode: z.enum(['hours', 'contracts']),
    monthlyHours: value,
    hoursPerContract: value,
    monthlyContracts: value,
    projectRecognition: z.enum(['completed', 'monthly-allocation']),
    marketingEnabled: z.boolean(),
    newCustomers: value,
    conversionMode: z.enum(['direct', 'booking']),
    leadConversionPercent: value,
    marketingCompletionPercent: value,
    costPerLead: value,
    adBudgetIncluded: z.boolean(),
    actualAdSpend: value,
    actualLeads: value,
    actualCustomers: value,
  })
  .strict();

export type BusinessGoalPlan = z.infer<typeof businessGoalPlannerSchema>;
export type BusinessModel = BusinessGoalPlan['model'];

export const BUSINESS_MODELS = {
  retail: {
    label: 'Bán hàng',
    unit: 'đơn',
    priceLabel: 'Giá trị trung bình / đơn',
    costHint: 'Giá vốn, bao bì, hoa hồng và phí theo đơn.',
  },
  food: {
    label: 'Quán ăn & cà phê',
    unit: 'đơn',
    priceLabel: 'Hóa đơn trung bình',
    costHint: 'Nguyên liệu, bao bì, hao hụt và phí theo đơn.',
  },
  appointment: {
    label: 'Dịch vụ lịch hẹn',
    unit: 'lượt',
    priceLabel: 'Giá trị trung bình / lượt',
    costHint: 'Vật tư tiêu hao, hoa hồng và phí theo lượt hoàn thành.',
  },
  project: {
    label: 'Dự án & hợp đồng',
    unit: 'hợp đồng',
    priceLabel: 'Doanh thu / hợp đồng',
    costHint: 'Chi phí thuê ngoài, vật tư và chi phí theo hợp đồng.',
  },
} as const;

export const INDUSTRY_TEMPLATES: Record<BusinessModel, Record<string, string>> = {
  retail: { retail: 'Bán hàng tổng hợp' },
  food: { pho: 'Quán phở', cafe: 'Quán cà phê', restaurant: 'Nhà hàng' },
  appointment: { spa: 'Spa', salon: 'Salon tóc', nail: 'Nail' },
  project: { consulting: 'Tư vấn', design: 'Thiết kế', agency: 'Agency' },
};

export const DEFAULT_BUSINESS_PLAN: BusinessGoalPlan = {
  version: 1,
  model: 'retail',
  industry: 'retail',
  target: 'revenue',
  price: 1_500_000,
  variableMode: 'amount',
  variableAmount: 500_000,
  variablePercent: 100 / 3,
  fixedCost: 90_000_000,
  targetRevenue: 300_000_000,
  targetProfit: 80_000_000,
  days: null,
  capacityMode: 'direct',
  dailyCapacity: null,
  seats: null,
  seatTurns: null,
  guestsPerOrder: 1,
  takeawayCapacity: 0,
  sharedDailyLimit: null,
  staff: null,
  stations: null,
  hoursPerDay: null,
  serviceMinutes: null,
  bufferMinutes: 0,
  completionPercent: 100,
  projectCapacityMode: 'hours',
  monthlyHours: null,
  hoursPerContract: null,
  monthlyContracts: null,
  projectRecognition: 'completed',
  marketingEnabled: false,
  newCustomers: null,
  conversionMode: 'direct',
  leadConversionPercent: null,
  marketingCompletionPercent: null,
  costPerLead: null,
  adBudgetIncluded: false,
  actualAdSpend: null,
  actualLeads: null,
  actualCustomers: null,
};

const SAMPLE_VALUES: Record<string, Partial<BusinessGoalPlan>> = {
  retail: {
    price: 1_500_000,
    variableAmount: 500_000,
    fixedCost: 90_000_000,
    targetProfit: 80_000_000,
    targetRevenue: 300_000_000,
    days: 26,
    dailyCapacity: 30,
  },
  pho: {
    price: 50_000,
    variableAmount: 20_000,
    fixedCost: 60_000_000,
    targetProfit: 30_000_000,
    targetRevenue: 150_000_000,
    days: 30,
    dailyCapacity: 120,
  },
  cafe: {
    price: 45_000,
    variableAmount: 15_000,
    fixedCost: 45_000_000,
    targetProfit: 30_000_000,
    targetRevenue: 120_000_000,
    days: 30,
    dailyCapacity: 150,
  },
  restaurant: {
    price: 250_000,
    variableAmount: 100_000,
    fixedCost: 120_000_000,
    targetProfit: 60_000_000,
    targetRevenue: 300_000_000,
    days: 30,
    dailyCapacity: 60,
  },
  spa: {
    price: 400_000,
    variableAmount: 100_000,
    fixedCost: 60_000_000,
    targetProfit: 30_000_000,
    targetRevenue: 120_000_000,
    days: 26,
    staff: 3,
    stations: 3,
    hoursPerDay: 8,
    serviceMinutes: 90,
    bufferMinutes: 15,
    completionPercent: 90,
  },
  salon: {
    price: 180_000,
    variableAmount: 50_000,
    fixedCost: 35_000_000,
    targetProfit: 20_000_000,
    targetRevenue: 80_000_000,
    days: 26,
    staff: 3,
    stations: 3,
    hoursPerDay: 8,
    serviceMinutes: 60,
    bufferMinutes: 15,
    completionPercent: 90,
  },
  nail: {
    price: 250_000,
    variableAmount: 70_000,
    fixedCost: 25_000_000,
    targetProfit: 20_000_000,
    targetRevenue: 65_000_000,
    days: 26,
    staff: 2,
    stations: 2,
    hoursPerDay: 8,
    serviceMinutes: 60,
    bufferMinutes: 15,
    completionPercent: 90,
  },
  consulting: {
    price: 10_000_000,
    variableAmount: 2_000_000,
    fixedCost: 20_000_000,
    targetProfit: 20_000_000,
    targetRevenue: 50_000_000,
    days: 22,
    monthlyHours: 160,
    hoursPerContract: 20,
  },
  design: {
    price: 8_000_000,
    variableAmount: 2_500_000,
    fixedCost: 22_000_000,
    targetProfit: 22_000_000,
    targetRevenue: 70_000_000,
    days: 22,
    monthlyHours: 320,
    hoursPerContract: 40,
  },
  agency: {
    price: 15_000_000,
    variableAmount: 5_000_000,
    fixedCost: 30_000_000,
    targetProfit: 30_000_000,
    targetRevenue: 90_000_000,
    days: 22,
    monthlyHours: 320,
    hoursPerContract: 50,
  },
};

export function sampleBusinessPlan(model: BusinessModel, industry: string): BusinessGoalPlan {
  const selected = Object.hasOwn(INDUSTRY_TEMPLATES[model], industry)
    ? industry
    : Object.keys(INDUSTRY_TEMPLATES[model])[0]!;
  return {
    ...DEFAULT_BUSINESS_PLAN,
    model,
    industry: selected,
    target: 'profit',
    ...SAMPLE_VALUES[selected],
  };
}

/** Change labels only; loading sample numbers always requires an explicit action. */
export function changeBusinessModel(
  plan: BusinessGoalPlan,
  model: BusinessModel,
): BusinessGoalPlan {
  return { ...plan, model, industry: Object.keys(INDUSTRY_TEMPLATES[model])[0]! };
}

export type PlanErrors = Partial<Record<keyof BusinessGoalPlan, string>>;
export interface PlanCapacity {
  status: 'within' | 'over' | 'missing';
  monthlyUnits: number | null;
  monthlySlots: number | null;
  requiredSlots: number | null;
  utilization: number | null;
  spareUnits: number | null;
  missing: string[];
}
export interface BusinessPlanResult {
  ok: true;
  price: number;
  variablePerUnit: number;
  contribution: number;
  contributionRate: number;
  breakEvenUnits: number;
  breakEvenRevenue: number;
  breakEvenWholeRevenue: number;
  profitUnits: number | null;
  revenueUnits: number | null;
  monthlyUnits: number;
  dailyAverage: number | null;
  dailyWhole: number | null;
  breakEvenDaily: number | null;
  monthlyRevenue: number;
  monthlyVariableCost: number;
  monthlyProfit: number;
  bookingsNeeded: number | null;
  hoursRequired: number | null;
  capacity: PlanCapacity;
  revenueAtCapacity: number | null;
  profitAtCapacity: number | null;
  marketing: PlanMarketingResult | null;
}
export interface PlanMarketingResult {
  status: 'ready' | 'missing' | 'invalid';
  errors: PlanErrors;
  missing: string[];
  leadsNeeded: number | null;
  adBudget: number | null;
  actualCostPerLead: number | null;
  actualCostPerCustomer: number | null;
  actualConversionPercent: number | null;
}
export type BusinessPlanCalculation = BusinessPlanResult | { ok: false; errors: PlanErrors };

/** Neutralize floating-point noise at whole-unit boundaries; do not round monetary inputs. */
export function ceilPlanUnits(value: number): number {
  const nearest = Math.round(value);
  return Math.abs(value - nearest) <= Number.EPSILON * Math.max(1, Math.abs(value)) * 8
    ? nearest
    : Math.ceil(value);
}

function calculatePlanCapacity(
  plan: BusinessGoalPlan,
  target: number,
  errors: PlanErrors,
): PlanCapacity {
  const missing = (fields: string[]): PlanCapacity => ({
    status: 'missing',
    monthlyUnits: null,
    monthlySlots: null,
    requiredSlots: null,
    utilization: null,
    spareUnits: null,
    missing: fields,
  });
  const check = (key: keyof BusinessGoalPlan, label: string, integer = false, positive = false) => {
    const n = plan[key];
    if (
      typeof n !== 'number' ||
      n < 0 ||
      n > 10_000_000 ||
      (integer && !Number.isInteger(n)) ||
      (positive && n <= 0)
    )
      errors[key] =
        `${label} phải là ${integer ? 'số nguyên ' : 'số '}${positive ? 'lớn hơn 0' : 'không âm'}.`;
    return typeof n === 'number' ? n : 0;
  };
  let daily: number | null = null;
  let completionRate = 1;
  let requiredSlots = target;
  if (plan.model === 'food' || plan.model === 'retail') {
    if (plan.model === 'food' && plan.capacityMode === 'estimate') {
      const fields: [keyof BusinessGoalPlan, string][] = [
        ['seats', 'Số chỗ ngồi'],
        ['seatTurns', 'Lượt quay vòng/ngày'],
        ['guestsPerOrder', 'Khách trung bình/đơn'],
        ['sharedDailyLimit', 'Giới hạn chung của bếp/nhân sự'],
      ];
      const absent = fields.filter(([key]) => plan[key] === null).map(([, label]) => label);
      for (const [key, label] of fields)
        if (plan[key] !== null)
          check(
            key,
            label,
            key === 'seats' || key === 'sharedDailyLimit',
            key === 'guestsPerOrder',
          );
      const takeaway =
        plan.takeawayCapacity == null ? 0 : check('takeawayCapacity', 'Đơn mang đi/ngày', true);
      if (absent.length) return missing(absent);
      daily = Math.min(
        Math.floor((plan.seats! * plan.seatTurns!) / plan.guestsPerOrder!) + takeaway,
        plan.sharedDailyLimit!,
      );
    } else {
      if (plan.dailyCapacity == null) return missing(['Công suất đơn/ngày']);
      daily = check('dailyCapacity', 'Công suất đơn/ngày', true);
    }
    if (plan.days == null) return missing(['Số ngày hoạt động']);
  } else if (plan.model === 'appointment') {
    const fields: [keyof BusinessGoalPlan, string][] = [
      ['staff', 'Nhân sự phục vụ'],
      ['hoursPerDay', 'Giờ làm/ngày'],
      ['serviceMinutes', 'Thời lượng dịch vụ'],
      ['bufferMinutes', 'Thời gian chuẩn bị'],
      ['completionPercent', 'Tỷ lệ hoàn thành'],
    ];
    const absent = fields.filter(([key]) => plan[key] === null).map(([, label]) => label);
    for (const [key, label] of fields)
      if (plan[key] !== null)
        check(key, label, key === 'staff', key === 'serviceMinutes' || key === 'completionPercent');
    if (plan.stations !== null) check('stations', 'Giường/ghế', true);
    if (plan.hoursPerDay !== null && plan.hoursPerDay > 24)
      errors.hoursPerDay = 'Giờ làm việc/ngày không được vượt 24.';
    if (plan.completionPercent !== null && plan.completionPercent > 100)
      errors.completionPercent = 'Tỷ lệ hoàn thành phải lớn hơn 0 và không vượt 100%.';
    if (plan.completionPercent !== null && plan.completionPercent > 0) {
      requiredSlots = ceilPlanUnits(target / (plan.completionPercent / 100));
      if (!Number.isSafeInteger(requiredSlots) || requiredSlots > 2_147_483_647)
        errors.completionPercent = 'Tỷ lệ hoàn thành quá nhỏ để tạo kế hoạch đặt lịch hợp lệ.';
    }
    if (plan.days === null) absent.push('Số ngày hoạt động');
    if (absent.length) return missing(absent);
    completionRate = plan.completionPercent! / 100;
    const resources = Math.min(plan.staff!, plan.stations ?? plan.staff!);
    daily =
      resources *
      Math.floor((plan.hoursPerDay! * 60) / (plan.serviceMinutes! + plan.bufferMinutes!));
  } else if (plan.model === 'project') {
    let slots: number;
    if (plan.projectCapacityMode === 'contracts') {
      if (plan.monthlyContracts === null) return missing(['Số hợp đồng tối đa/tháng']);
      slots = check('monthlyContracts', 'Số hợp đồng tối đa/tháng', true);
    } else {
      if (plan.monthlyHours !== null) check('monthlyHours', 'Giờ công khả dụng/tháng');
      if (plan.hoursPerContract !== null)
        check('hoursPerContract', 'Giờ công/hợp đồng', false, true);
      if (plan.monthlyHours === null || plan.hoursPerContract === null)
        return missing(['Giờ công khả dụng và giờ công/hợp đồng trong tháng']);
      slots = Math.floor(plan.monthlyHours / plan.hoursPerContract);
    }
    if (!Number.isSafeInteger(slots) || slots > 2_147_483_647)
      errors.monthlyHours = 'Công suất quá lớn. Hãy kiểm tra lại giờ công/hợp đồng.';
    return {
      status: target > slots ? 'over' : 'within',
      monthlyUnits: slots,
      monthlySlots: slots,
      requiredSlots: target,
      utilization: slots > 0 ? target / slots : target === 0 ? 0 : null,
      spareUnits: slots - target,
      missing: [],
    };
  }
  const slots = daily! * plan.days!;
  if (!Number.isSafeInteger(slots) || slots > 2_147_483_647)
    errors.serviceMinutes = 'Công suất quá lớn. Hãy kiểm tra thời lượng dịch vụ và nguồn lực.';
  const completed = Math.floor(slots * completionRate);
  return {
    status: requiredSlots > slots ? 'over' : 'within',
    monthlyUnits: completed,
    monthlySlots: slots,
    requiredSlots,
    utilization: slots > 0 ? requiredSlots / slots : requiredSlots === 0 ? 0 : null,
    spareUnits: completed - target,
    missing: [],
  };
}

export function calculateBusinessPlan(input: unknown): BusinessPlanCalculation {
  const parsed = businessGoalPlannerSchema.safeParse(input);
  if (!parsed.success) {
    const errors: PlanErrors = {};
    for (const issue of parsed.error.issues)
      errors[issue.path[0] as keyof BusinessGoalPlan] =
        'Dữ liệu không hợp lệ. Hãy kiểm tra lại trường này.';
    return { ok: false, errors };
  }
  const plan = parsed.data;
  const errors: PlanErrors = {};
  const requireValue = (key: keyof BusinessGoalPlan, label: string, positive = false) => {
    const n = plan[key];
    if (typeof n !== 'number' || n < 0 || n > 999_999_999_999 || (positive && n <= 0))
      errors[key] = `${label} ${positive ? 'phải lớn hơn 0' : 'cần là số không âm'}.`;
  };
  if (!Object.hasOwn(INDUSTRY_TEMPLATES[plan.model], plan.industry))
    errors.industry = 'Mẫu ngành không thuộc mô hình đã chọn.';
  requireValue('price', 'Giá trị trung bình', true);
  requireValue('fixedCost', 'Chi phí cố định');
  if (plan.target !== 'revenue') requireValue('targetProfit', 'Lợi nhuận mục tiêu');
  if (plan.target !== 'profit') requireValue('targetRevenue', 'Doanh thu mục tiêu');
  if (plan.variableMode === 'amount') requireValue('variableAmount', 'Chi phí biến đổi');
  else {
    requireValue('variablePercent', 'Tỷ lệ chi phí biến đổi');
    if (plan.variablePercent != null && plan.variablePercent > 100)
      errors.variablePercent = 'Tỷ lệ chi phí phải từ 0 đến 100%.';
  }
  if (plan.days != null && (!Number.isInteger(plan.days) || plan.days < 1 || plan.days > 31))
    errors.days = 'Số ngày hoạt động phải là số nguyên từ 1 đến 31.';
  if (Object.keys(errors).length) return { ok: false, errors };
  const price = plan.price!;
  const variablePerUnit =
    plan.variableMode === 'amount' ? plan.variableAmount! : (price * plan.variablePercent!) / 100;
  const contribution = price - variablePerUnit;
  if (contribution <= 0)
    return {
      ok: false,
      errors: {
        [plan.variableMode === 'amount' ? 'variableAmount' : 'variablePercent']:
          'Giá bán cần lớn hơn chi phí biến đổi để bù chi phí cố định và tạo lợi nhuận.',
      },
    };
  const contributionRate = contribution / price;
  const breakEvenUnits = ceilPlanUnits(plan.fixedCost! / contribution);
  const profitUnits =
    plan.target === 'revenue'
      ? null
      : ceilPlanUnits((plan.fixedCost! + plan.targetProfit!) / contribution);
  const revenueUnits = plan.target === 'profit' ? null : ceilPlanUnits(plan.targetRevenue! / price);
  const monthlyUnits = Math.max(profitUnits ?? 0, revenueUnits ?? 0);
  const monthlyRevenue = monthlyUnits * price;
  if (
    ![breakEvenUnits, monthlyUnits].every((n) => Number.isSafeInteger(n) && n <= 2_147_483_647) ||
    monthlyRevenue > 999_999_999_999 ||
    !Number.isFinite(plan.fixedCost! / contributionRate)
  ) {
    return {
      ok: false,
      errors: {
        targetRevenue:
          'Mục tiêu quá lớn hoặc phần tiền còn lại mỗi đơn vị quá nhỏ. Hãy kiểm tra lại số liệu.',
      },
    };
  }
  const capacity = calculatePlanCapacity(plan, monthlyUnits, errors);
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    price,
    variablePerUnit,
    contribution,
    contributionRate,
    breakEvenUnits,
    breakEvenRevenue: plan.fixedCost! / contributionRate,
    breakEvenWholeRevenue: breakEvenUnits * price,
    profitUnits,
    revenueUnits,
    monthlyUnits,
    dailyAverage: plan.days ? monthlyUnits / plan.days : null,
    dailyWhole: plan.days ? ceilPlanUnits(monthlyUnits / plan.days) : null,
    breakEvenDaily: plan.days ? ceilPlanUnits(breakEvenUnits / plan.days) : null,
    monthlyRevenue,
    monthlyVariableCost: monthlyUnits * variablePerUnit,
    monthlyProfit: monthlyUnits * contribution - plan.fixedCost!,
    bookingsNeeded:
      plan.model === 'appointment' && plan.completionPercent != null && plan.completionPercent > 0
        ? ceilPlanUnits(monthlyUnits / (plan.completionPercent / 100))
        : null,
    capacity,
    hoursRequired:
      plan.model === 'project' &&
      plan.projectCapacityMode === 'hours' &&
      plan.hoursPerContract != null
        ? monthlyUnits * plan.hoursPerContract
        : null,
    revenueAtCapacity: capacity.monthlyUnits == null ? null : capacity.monthlyUnits * price,
    profitAtCapacity:
      capacity.monthlyUnits == null ? null : capacity.monthlyUnits * contribution - plan.fixedCost!,
    marketing: plan.marketingEnabled ? calculatePlanMarketing(plan) : null,
  };
}

export function calculatePlanMarketing(plan: BusinessGoalPlan): PlanMarketingResult {
  const errors: PlanErrors = {};
  const missing: string[] = [];
  const inspect = (
    key: keyof BusinessGoalPlan,
    label: string,
    percent = false,
    integer = false,
  ) => {
    const n = plan[key];
    if (n === null) return;
    if (
      typeof n !== 'number' ||
      !Number.isFinite(n) ||
      n < 0 ||
      (percent && n > 100) ||
      (integer && (!Number.isInteger(n) || n > 2_147_483_647)) ||
      (!percent && !integer && n > 999_999_999_999)
    )
      errors[key] = `${label} không hợp lệ${percent ? ' (0–100%)' : ''}.`;
  };
  inspect('newCustomers', 'Mục tiêu khách mới', false, true);
  inspect('leadConversionPercent', 'Tỷ lệ chuyển đổi', true);
  inspect('costPerLead', 'Chi phí/lead');
  if (plan.conversionMode === 'booking')
    inspect('marketingCompletionPercent', 'Tỷ lệ hoàn thành lịch', true);
  inspect('actualAdSpend', 'Chi phí quảng cáo thực tế');
  inspect('actualLeads', 'Lead thực tế', false, true);
  inspect('actualCustomers', 'Khách mới thực tế', false, true);
  if (
    plan.actualCustomers !== null &&
    plan.actualLeads !== null &&
    plan.actualCustomers > plan.actualLeads
  )
    errors.actualCustomers = 'Khách mới không được vượt số lead trong cùng nhóm đo lường.';
  let leadsNeeded: number | null = null;
  let adBudget: number | null = null;
  if (plan.newCustomers === null) missing.push('Mục tiêu khách mới');
  if (plan.leadConversionPercent === null) missing.push('Tỷ lệ lead chuyển đổi');
  if (plan.conversionMode === 'booking' && plan.marketingCompletionPercent === null)
    missing.push('Tỷ lệ hoàn thành lịch');
  if (
    !missing.length &&
    !errors.newCustomers &&
    !errors.leadConversionPercent &&
    !errors.marketingCompletionPercent
  ) {
    const rate =
      (plan.leadConversionPercent! / 100) *
      (plan.conversionMode === 'booking' ? plan.marketingCompletionPercent! / 100 : 1);
    if (rate <= 0 && plan.newCustomers! > 0)
      errors.leadConversionPercent =
        'Tỷ lệ chuyển đổi phải lớn hơn 0 để có khách mới. Kiểm tra cả tỷ lệ hoàn thành lịch.';
    else {
      const need = plan.newCustomers === 0 ? 0 : ceilPlanUnits(plan.newCustomers! / rate);
      if (!Number.isSafeInteger(need) || need > 2_147_483_647)
        errors.leadConversionPercent = 'Tỷ lệ quá nhỏ hoặc mục tiêu quá lớn để tạo số lead hợp lệ.';
      else leadsNeeded = need;
    }
  }
  if (plan.costPerLead === null) missing.push('Chi phí/lead để ước tính ngân sách');
  else if (leadsNeeded !== null && !errors.costPerLead) {
    const budget = leadsNeeded * plan.costPerLead;
    if (!Number.isFinite(budget) || budget > 999_999_999_999)
      errors.costPerLead = 'Ngân sách quá lớn. Hãy kiểm tra chi phí/lead và tỷ lệ chuyển đổi.';
    else adBudget = budget;
  }
  return {
    status: Object.keys(errors).length ? 'invalid' : missing.length ? 'missing' : 'ready',
    errors,
    missing,
    leadsNeeded,
    adBudget,
    actualCostPerLead:
      !errors.actualAdSpend &&
      !errors.actualLeads &&
      plan.actualAdSpend !== null &&
      plan.actualLeads !== null &&
      plan.actualLeads > 0
        ? plan.actualAdSpend / plan.actualLeads
        : null,
    actualCostPerCustomer:
      !errors.actualAdSpend &&
      !errors.actualCustomers &&
      plan.actualAdSpend !== null &&
      plan.actualCustomers !== null &&
      plan.actualCustomers > 0
        ? plan.actualAdSpend / plan.actualCustomers
        : null,
    actualConversionPercent:
      !errors.actualLeads &&
      !errors.actualCustomers &&
      plan.actualCustomers !== null &&
      plan.actualLeads !== null &&
      plan.actualLeads > 0
        ? (plan.actualCustomers / plan.actualLeads) * 100
        : null,
  };
}
