import {
  ActivityLog,
  Contract,
  CurrencyCode,
  Department,
  Expense,
  Invoice,
  Payment,
  PerformanceDimensionKey,
  PerformanceMetricConfig,
  PerformanceReview,
  TargetMeasurementBasis,
  WorkOrder,
} from '../types/sfe';

export interface MonetaryRecord {
  amount: number;
  currency: CurrencyCode;
  recordedFxRateToUsd?: number;
}

export interface ConversionResult {
  usdAmount: number | null;
  unratedCount: number;
}

/**
 * Converts a monetary amount to USD using ONLY an explicitly recorded exchange rate.
 * Never invents or silently assumes an exchange rate for MWK records.
 */
export function convertToUsdExplicit(
  amount: number,
  currency: CurrencyCode,
  recordedFxRateToUsd?: number
): number | null {
  if (currency === 'USD') {
    return amount;
  }
  if (!recordedFxRateToUsd || !Number.isFinite(recordedFxRateToUsd) || recordedFxRateToUsd <= 0) {
    return null;
  }
  return amount / recordedFxRateToUsd;
}

export function sumRecordsUsd(records: MonetaryRecord[]): ConversionResult {
  let total = 0;
  let unratedCount = 0;
  for (const r of records) {
    const converted = convertToUsdExplicit(r.amount, r.currency, r.recordedFxRateToUsd);
    if (converted === null) {
      unratedCount += 1;
    } else {
      total += converted;
    }
  }
  return {
    usdAmount: unratedCount === records.length && records.length > 0 ? null : total,
    unratedCount,
  };
}

export interface FinancialSummary {
  opportunitiesUsd: number;
  signedContractsUsd: number;
  invoicedUsd: number;
  collectedUsd: number;
  outstandingReceivablesUsd: number;
  expensesUsd: number;
  operatingExpensesExCompUsd: number;
  grossProfitUsd: number;
  netOperatingResultUsd: number;
  unratedItemsCount: number;
}

export function computeFinancialSummary(
  contracts: Contract[],
  invoices: Invoice[],
  payments: Payment[],
  expenses: Expense[]
): FinancialSummary {
  const opportunityRows = contracts
    .filter((c) => c.status === 'opportunity' || c.status === 'proposal_sent')
    .map((c) => ({ amount: c.valueAmount, currency: c.currency, recordedFxRateToUsd: c.recordedFxRateToUsd }));

  const signedRows = contracts
    .filter((c) => c.status === 'signed' || c.status === 'completed')
    .map((c) => ({ amount: c.valueAmount, currency: c.currency, recordedFxRateToUsd: c.recordedFxRateToUsd }));

  const invoicedRows = invoices
    .filter((i) => i.status !== 'draft')
    .map((i) => ({ amount: i.amount, currency: i.currency, recordedFxRateToUsd: i.recordedFxRateToUsd }));

  const paymentRows = payments.map((p) => ({
    amount: p.amount,
    currency: p.currency,
    recordedFxRateToUsd: p.recordedFxRateToUsd,
  }));

  const expenseRows = expenses.map((e) => ({
    amount: e.amount,
    currency: e.currency,
    recordedFxRateToUsd: e.recordedFxRateToUsd,
  }));

  const opExRows = expenses
    .filter((e) => e.category !== 'compensation')
    .map((e) => ({
      amount: e.amount,
      currency: e.currency,
      recordedFxRateToUsd: e.recordedFxRateToUsd,
    }));

  const opps = sumRecordsUsd(opportunityRows);
  const signed = sumRecordsUsd(signedRows);
  const inv = sumRecordsUsd(invoicedRows);
  const paid = sumRecordsUsd(paymentRows);
  const exp = sumRecordsUsd(expenseRows);
  const opEx = sumRecordsUsd(opExRows);

  const opportunitiesUsd = opps.usdAmount ?? 0;
  const signedContractsUsd = signed.usdAmount ?? 0;
  const invoicedUsd = inv.usdAmount ?? 0;
  const collectedUsd = paid.usdAmount ?? 0;
  const expensesUsd = exp.usdAmount ?? 0;
  const operatingExpensesExCompUsd = opEx.usdAmount ?? 0;

  return {
    opportunitiesUsd,
    signedContractsUsd,
    invoicedUsd,
    collectedUsd,
    outstandingReceivablesUsd: Math.max(0, invoicedUsd - collectedUsd),
    expensesUsd,
    operatingExpensesExCompUsd,
    grossProfitUsd: collectedUsd - operatingExpensesExCompUsd,
    netOperatingResultUsd: collectedUsd - expensesUsd,
    unratedItemsCount: opps.unratedCount + signed.unratedCount + inv.unratedCount + paid.unratedCount + exp.unratedCount,
  };
}

export function computeTargetProgress(
  summary: FinancialSummary,
  targetUsd: number,
  basis: TargetMeasurementBasis
): { actualUsd: number; percent: number; basisLabel: string } {
  const safeTarget = targetUsd > 0 ? targetUsd : 1;
  let actualUsd = summary.collectedUsd;
  let basisLabel = 'Collected revenue';
  if (basis === 'invoiced') {
    actualUsd = summary.invoicedUsd;
    basisLabel = 'Invoiced revenue';
  } else if (basis === 'contracted') {
    actualUsd = summary.signedContractsUsd;
    basisLabel = 'Signed contracts';
  }
  const percent = Math.min(100, (actualUsd / safeTarget) * 100);
  return { actualUsd, percent, basisLabel };
}

export function isWorkOrderOverdue(wo: WorkOrder, referenceDate: string): boolean {
  if (wo.status === 'completed' || wo.status === 'cancelled') return false;
  return wo.dueDate < referenceDate;
}

export function computeWorkOrderMetrics(workOrders: WorkOrder[], referenceDate: string) {
  const active = workOrders.filter((w) => w.status !== 'completed' && w.status !== 'cancelled');
  const completed = workOrders.filter((w) => w.status === 'completed');
  const overdue = workOrders.filter((w) => isWorkOrderOverdue(w, referenceDate));
  const awaitingReview = workOrders.filter((w) => w.status === 'under_review');
  const revisionRequired = workOrders.filter((w) => w.status === 'revision_required');
  const blocked = workOrders.filter((w) => w.status === 'blocked');

  return {
    total: workOrders.length,
    activeCount: active.length,
    completedCount: completed.length,
    overdueCount: overdue.length,
    awaitingReviewCount: awaitingReview.length,
    revisionRequiredCount: revisionRequired.length,
    blockedCount: blocked.length,
    completionRate: workOrders.length > 0 ? (completed.length / workOrders.length) * 100 : 0,
  };
}

export function computeDepartmentSnapshot(
  departments: Department[],
  workOrders: WorkOrder[],
  referenceDate: string
) {
  return departments.map((dept) => {
    const items = workOrders.filter((w) => w.departmentId === dept.id);
    const completed = items.filter((w) => w.status === 'completed').length;
    const active = items.filter((w) => w.status !== 'completed' && w.status !== 'cancelled').length;
    const overdue = items.filter((w) => isWorkOrderOverdue(w, referenceDate)).length;
    const underReview = items.filter((w) => w.status === 'under_review').length;
    const totalEstHours = items.reduce((acc, w) => acc + w.estimatedHours, 0);
    const totalActualHours = items.reduce((acc, w) => acc + w.actualHours, 0);

    return {
      departmentId: dept.id,
      departmentName: dept.name,
      departmentCode: dept.code,
      total: items.length,
      completed,
      active,
      overdue,
      underReview,
      completionRate: items.length > 0 ? (completed / items.length) * 100 : 0,
      totalEstHours,
      totalActualHours,
    };
  });
}

/**
 * Computes weighted performance score out of 5.0 using configurable dimension weights.
 * Weights are normalized automatically if they don't sum to 100.
 */
export function computeWeightedPerformanceScore(
  scores: Record<PerformanceDimensionKey, number>,
  weights: PerformanceMetricConfig[]
): number {
  const totalWeight = weights.reduce((acc, w) => acc + Math.max(0, w.weightPercent), 0);
  if (totalWeight <= 0) return 0;
  let weightedSum = 0;
  for (const w of weights) {
    const val = scores[w.key] ?? 0;
    weightedSum += val * Math.max(0, w.weightPercent);
  }
  return Number((weightedSum / totalWeight).toFixed(2));
}

export function computeReviewSummary(review: PerformanceReview, weights: PerformanceMetricConfig[]) {
  return {
    selfScore: computeWeightedPerformanceScore(review.selfScores, weights),
    reviewerScore: computeWeightedPerformanceScore(review.reviewerScores, weights),
  };
}

export interface ActivityRollupBucket {
  periodKey: string;
  label: string;
  entryCount: number;
  deliverablesCompletedCount: number;
  totalHours: number;
  byProfile: Record<string, { entries: number; hours: number; deliverables: number }>;
}

function getIsoWeekKey(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function aggregateActivities(
  logs: ActivityLog[],
  granularity: 'weekly' | 'monthly'
): ActivityRollupBucket[] {
  const map = new Map<string, ActivityRollupBucket>();
  for (const log of logs) {
    const periodKey = granularity === 'weekly' ? getIsoWeekKey(log.date) : log.date.slice(0, 7);
    let bucket = map.get(periodKey);
    if (!bucket) {
      bucket = {
        periodKey,
        label: granularity === 'weekly' ? `Week ${periodKey.split('-W')[1]} · ${periodKey.split('-W')[0]}` : periodKey,
        entryCount: 0,
        deliverablesCompletedCount: 0,
        totalHours: 0,
        byProfile: {},
      };
      map.set(periodKey, bucket);
    }
    bucket.entryCount += 1;
    bucket.totalHours = Number((bucket.totalHours + log.hoursSpent).toFixed(1));
    if (log.isDeliverableCompleted) {
      bucket.deliverablesCompletedCount += 1;
    }
    if (!bucket.byProfile[log.profileId]) {
      bucket.byProfile[log.profileId] = { entries: 0, hours: 0, deliverables: 0 };
    }
    bucket.byProfile[log.profileId].entries += 1;
    bucket.byProfile[log.profileId].hours = Number(
      (bucket.byProfile[log.profileId].hours + log.hoursSpent).toFixed(1)
    );
    if (log.isDeliverableCompleted) {
      bucket.byProfile[log.profileId].deliverables += 1;
    }
  }
  return Array.from(map.values()).sort((a, b) => b.periodKey.localeCompare(a.periodKey));
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD', compact = false): string {
  if (compact && Math.abs(amount) >= 1_000_000) {
    return `${currency === 'USD' ? '$' : 'MWK '}${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(amount) >= 1_000) {
    return `${currency === 'USD' ? '$' : 'MWK '}${(amount / 1_000).toFixed(1)}k`;
  }
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return `MWK ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}
