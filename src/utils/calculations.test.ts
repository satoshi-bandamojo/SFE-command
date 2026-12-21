import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateActivities,
  computeFinancialSummary,
  computeTargetProgress,
  computeWeightedPerformanceScore,
  computeWorkOrderMetrics,
  convertToUsdExplicit,
} from './calculations';
import { createSeedData } from '../services/seedData';

test('convertToUsdExplicit refuses to invent rates for MWK without recorded FX rate', () => {
  assert.equal(convertToUsdExplicit(500, 'USD'), 500);
  assert.equal(convertToUsdExplicit(1735000, 'MWK', 1735), 1000);
  assert.equal(convertToUsdExplicit(1735000, 'MWK', undefined), null);
  assert.equal(convertToUsdExplicit(1735000, 'MWK', 0), null);
});

test('computeFinancialSummary separates opportunities from signed, invoiced, and collected revenue', () => {
  const seed = createSeedData();
  const summary = computeFinancialSummary(seed.contracts, seed.invoices, seed.payments, seed.expenses);

  // Opportunities: 85,000 + 140,000 = 225,000 USD
  assert.equal(summary.opportunitiesUsd, 225000);

  // Signed/completed contracts: 48,000 + 34,000 + (107,570,000 / 1735 = 62,000) = 144,000 USD
  assert.equal(Math.round(summary.signedContractsUsd), 144000);

  // Collected: 34,000 + 19,200 + (65,930,000 / 1735 = 38,000) = 91,200 USD
  assert.equal(Math.round(summary.collectedUsd), 91200);

  // Collected must never include prospective opportunities
  assert.ok(summary.collectedUsd < summary.signedContractsUsd);
  assert.equal(summary.unratedItemsCount, 0);
});

test('computeTargetProgress respects selected measurement basis', () => {
  const seed = createSeedData();
  const summary = computeFinancialSummary(seed.contracts, seed.invoices, seed.payments, seed.expenses);
  const collected = computeTargetProgress(summary, 1_000_000, 'collected');
  const contracted = computeTargetProgress(summary, 1_000_000, 'contracted');

  assert.equal(collected.basisLabel, 'Collected revenue');
  assert.ok(contracted.actualUsd > collected.actualUsd);
  assert.equal(Math.round(collected.percent * 10) / 10, 9.1);
});

test('computeWeightedPerformanceScore normalizes configurable weights', () => {
  const seed = createSeedData();
  const scores = {
    workCompletion: 4,
    deliverableQuality: 5,
    timeliness: 4,
    ownership: 4,
    initiative: 4,
    collaboration: 4,
    objectiveContribution: 4,
    reportingConsistency: 4,
  };
  // Total weight sums to 100; 18% weight has +1 above 4 => 4.18
  const result = computeWeightedPerformanceScore(scores, seed.settings.performanceWeights);
  assert.equal(result, 4.18);
});

test('computeWorkOrderMetrics identifies overdue tasks excluding completed/cancelled', () => {
  const seed = createSeedData();
  const metrics = computeWorkOrderMetrics(seed.workOrders, '2026-12-20');
  assert.equal(metrics.total, 10);
  assert.equal(metrics.completedCount, 2);
  // WO-104 (due 2026-12-18) and WO-105 (due 2026-12-17) are overdue as of 2026-12-20
  assert.equal(metrics.overdueCount, 2);
  assert.equal(metrics.awaitingReviewCount, 2);
});

test('aggregateActivities distinguishes activity count from completed deliverables', () => {
  const seed = createSeedData();
  const monthly = aggregateActivities(seed.activityLogs, 'monthly');
  const dec = monthly.find((m) => m.periodKey === '2026-12');
  assert.ok(dec);
  assert.equal(dec.entryCount, 6);
  assert.equal(dec.deliverablesCompletedCount, 3);
});
