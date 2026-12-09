import assert from 'node:assert/strict';
import {
  calculateAdPerformanceMetrics,
  validateAdPerformanceInput,
} from '../apps/web/src/lib/ad-performance-metrics';
import {
  sampleAdPerformanceFormState,
  defaultAdPerformanceFormState,
} from '../apps/web/src/lib/ad-performance-form';
import { calculateAdGoalMetrics } from '../apps/web/src/lib/ad-goal-calculator';
import { sampleAdGoalInput } from '../apps/web/src/types/ad-goals';

assert.deepEqual(validateAdPerformanceInput(sampleAdPerformanceFormState), {});
const performance = calculateAdPerformanceMetrics(sampleAdPerformanceFormState);
assert.equal(performance.totalAdSpend, 327_600_000);
assert.equal(performance.totalOrders, 1598);
assert.equal(performance.revenue, 3_196_000_000);
assert.equal(performance.profitAfterAds, 1_270_400_000);
assert.equal(performance.breakEvenOrders, 328);
assert.equal(calculateAdPerformanceMetrics(defaultAdPerformanceFormState).hasInput, false);
const goals = calculateAdGoalMetrics(sampleAdGoalInput);
assert.equal(goals.ordersNeeded, 162);
assert.equal(goals.errorCode, 'ok');
console.log('PASS unchanged advertising calculators using actual production modules');
