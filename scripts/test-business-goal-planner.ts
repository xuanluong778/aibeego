import assert from 'node:assert/strict';
import {
  BUSINESS_MODELS,
  INDUSTRY_TEMPLATES,
  DEFAULT_BUSINESS_PLAN,
  businessGoalPlannerSchema,
  sampleBusinessPlan,
  changeBusinessModel,
  calculateBusinessPlan,
  calculatePlanMarketing,
} from '../packages/shared/src/business-goal-planner';

assert.equal(Object.keys(BUSINESS_MODELS).length, 4);
for (const model of Object.keys(BUSINESS_MODELS) as (keyof typeof BUSINESS_MODELS)[]) {
  for (const industry of Object.keys(INDUSTRY_TEMPLATES[model])) {
    assert.equal(
      businessGoalPlannerSchema.safeParse(sampleBusinessPlan(model, industry)).success,
      true,
    );
  }
}
const changed = changeBusinessModel(DEFAULT_BUSINESS_PLAN, 'food');
assert.equal(changed.price, DEFAULT_BUSINESS_PLAN.price);
assert.equal(changed.fixedCost, DEFAULT_BUSINESS_PLAN.fixedCost);
assert.equal(changed.industry, 'pho');
assert.equal(sampleBusinessPlan('food', 'pho').price, 50_000);
assert.equal(
  businessGoalPlannerSchema.safeParse({ ...DEFAULT_BUSINESS_PLAN, injected: true }).success,
  false,
);
const defaultCalc = calculateBusinessPlan(DEFAULT_BUSINESS_PLAN);
assert.ok(defaultCalc.ok && DEFAULT_BUSINESS_PLAN.days === 26 && defaultCalc.dailyWhole === 8);
console.log('PASS planner configuration, sample schema and non-destructive model changes');

const pho = sampleBusinessPlan('food', 'pho');
const result = calculateBusinessPlan(pho);
assert.equal(result.ok, true);
if (!result.ok) throw new Error('Missing calculation');
assert.equal(result.breakEvenUnits, 2_000);
assert.equal(result.breakEvenRevenue, 100_000_000);
assert.equal(result.breakEvenDaily, 67);
assert.equal(result.monthlyUnits, 3_000);
assert.equal(result.dailyWhole, 100);
assert.equal(result.monthlyRevenue, 150_000_000);
assert.equal(result.monthlyProfit, 30_000_000);
const both = calculateBusinessPlan({ ...pho, target: 'both', targetRevenue: 180_000_000 });
assert.ok(both.ok && both.monthlyUnits === 3_600);
const cafe = calculateBusinessPlan(sampleBusinessPlan('food', 'cafe'));
assert.ok(
  cafe.ok &&
    cafe.monthlyUnits === 2_500 &&
    cafe.dailyWhole === 84 &&
    cafe.monthlyRevenue === 112_500_000,
);
const zero = calculateBusinessPlan({ ...pho, fixedCost: 0, targetProfit: 0, variableAmount: 0 });
assert.ok(zero.ok && zero.monthlyUnits === 0);
const missingDays = calculateBusinessPlan({ ...pho, days: null });
assert.ok(missingDays.ok && missingDays.dailyWhole === null);
const percent = calculateBusinessPlan({ ...pho, variableMode: 'percent', variablePercent: 40 });
assert.ok(percent.ok && percent.monthlyUnits === 3_000);
for (const patch of [
  { price: 0 },
  { price: null },
  { price: -1 },
  { variableAmount: 50_000 },
  { variableAmount: 60_000 },
  { days: 0 },
  { days: 32 },
  { days: 1.5 },
  { fixedCost: -1 },
  { targetProfit: null },
  { variableMode: 'percent', variablePercent: 101 },
  { price: Infinity },
  { industry: 'invalid' },
]) {
  assert.equal(calculateBusinessPlan({ ...pho, ...patch }).ok, false, JSON.stringify(patch));
}
const precise = calculateBusinessPlan({
  ...pho,
  price: 25_000,
  variableAmount: 400_000_000 / 24_000,
  fixedCost: 17_000_000,
  targetProfit: 183_000_000,
});
assert.ok(precise.ok && precise.monthlyUnits === 24_000);
console.log('PASS financial formulas, goal modes, rounding boundaries and validation');

assert.equal(result.capacity.monthlyUnits, 3_600);
assert.ok(Math.abs(result.capacity.utilization! - 5 / 6) < 1e-12);
const limited = calculateBusinessPlan({ ...pho, dailyCapacity: 80 });
assert.ok(limited.ok && limited.capacity.status === 'over' && limited.capacity.spareUnits === -600);
const estimate = calculateBusinessPlan({
  ...pho,
  capacityMode: 'estimate',
  seats: 40,
  seatTurns: 4,
  guestsPerOrder: 2,
  takeawayCapacity: 20,
  sharedDailyLimit: 90,
});
assert.ok(
  estimate.ok && estimate.capacity.monthlyUnits === 2700 && estimate.capacity.status === 'over',
);
const unknownLimit = calculateBusinessPlan({
  ...pho,
  capacityMode: 'estimate',
  seats: 40,
  seatTurns: 4,
  guestsPerOrder: 2,
  takeawayCapacity: 20,
  sharedDailyLimit: null,
});
assert.ok(unknownLimit.ok && unknownLimit.capacity.status === 'missing');
const closed = calculateBusinessPlan({ ...pho, dailyCapacity: 0 });
assert.ok(closed.ok && closed.capacity.status === 'over' && closed.capacity.utilization === null);
assert.equal(calculateBusinessPlan({ ...pho, dailyCapacity: -1 }).ok, false);
console.log('PASS food capacity, shared kitchen limits, missing and zero capacity');

const spa = sampleBusinessPlan('appointment', 'spa');
const appointments = calculateBusinessPlan(spa);
assert.ok(
  appointments.ok && appointments.monthlyUnits === 300 && appointments.bookingsNeeded === 334,
);
assert.ok(
  appointments.ok &&
    appointments.capacity.monthlySlots === 312 &&
    appointments.capacity.status === 'over',
);
const fullAttendance = calculateBusinessPlan({ ...spa, completionPercent: 100 });
assert.ok(
  fullAttendance.ok &&
    fullAttendance.bookingsNeeded === 300 &&
    fullAttendance.capacity.status === 'within',
);
const oneStation = calculateBusinessPlan({ ...spa, stations: 1 });
assert.ok(oneStation.ok && oneStation.capacity.monthlySlots === 104);
const zeroStaff = calculateBusinessPlan({ ...spa, staff: 0 });
assert.ok(
  zeroStaff.ok && zeroStaff.capacity.status === 'over' && zeroStaff.capacity.utilization === null,
);
for (const patch of [
  { completionPercent: 0 },
  { completionPercent: 101 },
  { staff: -1 },
  { staff: 1.5 },
  { serviceMinutes: 0 },
  { bufferMinutes: -1 },
  { hoursPerDay: 25 },
])
  assert.equal(calculateBusinessPlan({ ...spa, ...patch }).ok, false);
assert.equal(calculateBusinessPlan({ ...spa, completionPercent: 1e-300, staff: null }).ok, false);
assert.equal(calculateBusinessPlan({ ...spa, serviceMinutes: 1e-300, bufferMinutes: 0 }).ok, false);
console.log('PASS appointment slots, attendance once, resource limits and validation');

const agency = sampleBusinessPlan('project', 'agency');
const projects = calculateBusinessPlan(agency);
assert.ok(
  projects.ok &&
    projects.monthlyUnits === 6 &&
    projects.capacity.monthlyUnits === 6 &&
    projects.hoursRequired === 300,
);
const fewerHours = calculateBusinessPlan({ ...agency, monthlyHours: 250 });
assert.ok(fewerHours.ok && fewerHours.capacity.status === 'over');
const contracts = calculateBusinessPlan({
  ...agency,
  projectCapacityMode: 'contracts',
  monthlyContracts: 7,
});
assert.ok(
  contracts.ok && contracts.capacity.status === 'within' && contracts.hoursRequired === null,
);
const allocated = calculateBusinessPlan({
  ...agency,
  projectRecognition: 'monthly-allocation',
  price: 5_000_000,
  variableAmount: 1_000_000,
  fixedCost: 10_000_000,
  targetProfit: 10_000_000,
  hoursPerContract: 10,
  monthlyHours: 60,
  days: null,
});
assert.ok(
  allocated.ok &&
    allocated.monthlyUnits === 5 &&
    allocated.monthlyRevenue === 25_000_000 &&
    allocated.hoursRequired === 50,
);
assert.equal(calculateBusinessPlan({ ...agency, hoursPerContract: 0 }).ok, false);
assert.equal(
  calculateBusinessPlan({ ...agency, projectCapacityMode: 'contracts', monthlyContracts: 2.5 }).ok,
  false,
);
console.log('PASS project hours, monthly contract capacity and explicit revenue allocation');

const marketing = {
  ...pho,
  marketingEnabled: true,
  newCustomers: 150,
  leadConversionPercent: 20,
  costPerLead: 15_000,
  actualAdSpend: 12_000_000,
  actualLeads: 800,
  actualCustomers: 160,
};
const ads = calculatePlanMarketing(marketing);
assert.equal(ads.leadsNeeded, 750);
assert.equal(ads.adBudget, 11_250_000);
assert.equal(ads.actualCostPerLead, 15_000);
assert.equal(ads.actualCostPerCustomer, 75_000);
assert.equal(ads.actualConversionPercent, 20);
const bookedAds = calculatePlanMarketing({
  ...marketing,
  conversionMode: 'booking',
  marketingCompletionPercent: 90,
});
assert.equal(bookedAds.leadsNeeded, 834);
assert.equal(calculatePlanMarketing({ ...marketing, leadConversionPercent: 0 }).status, 'invalid');
assert.equal(
  calculatePlanMarketing({ ...marketing, leadConversionPercent: null }).leadsNeeded,
  null,
);
assert.equal(
  calculatePlanMarketing({ ...marketing, leadConversionPercent: 1e-300 }).status,
  'invalid',
);
assert.equal(
  calculatePlanMarketing({ ...marketing, actualCustomers: 0 }).actualCostPerCustomer,
  null,
);
assert.equal(calculatePlanMarketing({ ...marketing, actualCustomers: 801 }).status, 'invalid');
const unchanged = calculateBusinessPlan({ ...marketing, adBudgetIncluded: false });
assert.ok(unchanged.ok && unchanged.monthlyProfit === result.monthlyProfit);
console.log(
  'PASS new-customer funnel, advertising budget separation, actual CAC and zero denominators',
);

let checked = 0;
for (const model of Object.keys(BUSINESS_MODELS) as (keyof typeof BUSINESS_MODELS)[]) {
  for (const industry of Object.keys(INDUSTRY_TEMPLATES[model])) {
    for (const target of ['revenue', 'profit', 'both'] as const) {
      const plan = { ...sampleBusinessPlan(model, industry), target };
      const calculation = calculateBusinessPlan(plan);
      assert.ok(calculation.ok, model + '/' + industry + '/' + target);
      if (!calculation.ok) continue;
      if (target !== 'revenue') {
        assert.ok(calculation.monthlyProfit + 0.01 >= plan.targetProfit!);
        if (target === 'profit' && calculation.monthlyUnits > 0)
          assert.ok(
            calculation.monthlyProfit - calculation.contribution < plan.targetProfit! + 0.01,
          );
      }
      if (target !== 'profit') assert.ok(calculation.monthlyRevenue + 0.01 >= plan.targetRevenue!);
      assert.ok(!JSON.stringify(calculation).includes('Infinity'));
      checked++;
    }
  }
}
console.log(`PASS ${checked} combinations across industries and goal modes`);
