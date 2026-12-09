import assert from 'node:assert/strict';
import {
  parsePlanNumber,
  planFromLegacy,
  planFromLegacyDraft,
  apiInputFromPlan,
  businessPlanSummary,
  savePlanDraft,
  loadPlanDraft,
  importLegacyPlanDraft,
  planFromScenario,
} from '../apps/web/src/lib/business-goal-plan';
import { sampleBusinessPlan } from '../packages/shared/src/business-goal-planner';
import type { BusinessGoalScenario } from '../apps/web/src/types/business-goals';
import {
  defaultBusinessGoalFormState,
  sampleBusinessGoalFormState,
} from '../apps/web/src/lib/business-goal-form';
import { calculateBusinessPlan } from '../packages/shared/src/business-goal-planner';

assert.equal(parsePlanNumber(' 1.500.000 ', true), 1_500_000);
assert.equal(parsePlanNumber('-20.000', true), -20_000);
assert.equal(parsePlanNumber('', true), null);
assert.equal(parsePlanNumber('83,33', false), 83.33);
assert.ok(Number.isNaN(parsePlanNumber('abc', true)));
assert.ok(Number.isNaN(parsePlanNumber('12.34', true)));
for (const state of [defaultBusinessGoalFormState, sampleBusinessGoalFormState]) {
  const plan = planFromLegacyDraft(state);
  const result = calculateBusinessPlan(plan);
  assert.ok(result.ok);
  if (!result.ok) throw new Error('Legacy draft conversion failed');
  assert.equal(result.monthlyRevenue, state.totalRevenueManual);
  assert.ok(Math.abs(result.monthlyVariableCost - state.totalVariableCostManual) < 0.01);
  assert.equal(plan.days, null, 'Legacy drafts must not invent operating days');
  const payload = apiInputFromPlan(plan, result);
  assert.ok(businessPlanSummary(plan, result).includes('Cần '));
  assert.ok(!businessPlanSummary(plan, result).includes('An toàn'));
  const roundtrip = calculateBusinessPlan(planFromLegacy(payload));
  assert.ok(roundtrip.ok && Math.abs(roundtrip.monthlyProfit - result.monthlyProfit) < 0.01);
}
console.log('PASS Vietnamese numeric input and lossless legacy cost-unit conversion');

const store = new Map<string, string>();
const storage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => {
    store.set(key, value);
  },
};
const owner = { userId: 'owner', organizationId: 'org-a' };
const sample = sampleBusinessPlan('appointment', 'spa');
assert.equal(savePlanDraft(sample, owner, storage), true);
assert.deepEqual(loadPlanDraft(owner, storage).plan, sample);
assert.equal(loadPlanDraft({ ...owner, userId: 'other' }, storage).status, 'missing');
assert.equal(loadPlanDraft({ ...owner, organizationId: 'org-b' }, storage).status, 'missing');
assert.equal(savePlanDraft({ ...sample, price: NaN }, owner, storage), false);
assert.deepEqual(
  loadPlanDraft(owner, storage).plan,
  sample,
  'Bad draft must not overwrite good data',
);
const blocked = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('quota');
  },
};
assert.equal(savePlanDraft(sample, owner, blocked), false);
assert.equal(loadPlanDraft(owner, blocked).status, 'blocked');
storage.setItem('ms_business_goal_draft', JSON.stringify(sampleBusinessGoalFormState));
assert.equal(importLegacyPlanDraft(storage)?.targetRevenue, 600_000_000);
storage.setItem('ms_business_goal_draft', '{"variableCostLines":[null]}');
assert.equal(importLegacyPlanDraft(storage), null);
assert.throws(() =>
  planFromScenario({ planner: { version: 999 } } as unknown as BusinessGoalScenario),
);
console.log('PASS scoped drafts, reload, storage failures, corrupt data and legacy import');
