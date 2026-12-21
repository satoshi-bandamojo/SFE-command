import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import {
  NavSection,
  SFEDataStore,
  TargetMeasurementBasis,
} from '../../types/sfe';
import {
  computeDepartmentSnapshot,
  computeFinancialSummary,
  computeTargetProgress,
  computeWorkOrderMetrics,
  formatCurrency,
  formatShortDate,
  isWorkOrderOverdue,
} from '../../utils/calculations';
import { Avatar } from '../shared/Avatar';
import {
  MEETING_TYPE_LABELS,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUS_TEXT_CLASS,
} from '../../utils/labels';

interface OverviewViewProps {
  store: SFEDataStore;
  referenceDate: string;
  onNavigate: (section: NavSection) => void;
  onChangeTargetBasis: (basis: TargetMeasurementBasis) => void;
  onOpenWorkOrder: (workOrderId: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  store,
  referenceDate,
  onNavigate,
  onChangeTargetBasis,
  onOpenWorkOrder,
}) => {
  const fin = computeFinancialSummary(
    store.contracts,
    store.invoices,
    store.payments,
    store.expenses
  );
  const target = computeTargetProgress(
    fin,
    store.settings.annualTargetUsd,
    store.settings.targetMeasurementBasis
  );
  const woMetrics = computeWorkOrderMetrics(store.workOrders, referenceDate);
  const deptSnap = computeDepartmentSnapshot(store.departments, store.workOrders, referenceDate);

  const activeClients = store.clients.filter(
    (c) => c.status === 'active' || c.status === 'retainer'
  ).length;
  const activeProjects = store.projects.filter((p) => p.status === 'active').length;
  const completedProjects = store.projects.filter((p) => p.status === 'completed').length;

  const pendingApprovals = store.workOrders.filter((w) => w.status === 'under_review');
  const upcomingMeetings = [...store.meetings]
    .filter((m) => m.status === 'scheduled')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const upcomingDeadlines = [...store.workOrders]
    .filter((w) => w.status !== 'completed' && w.status !== 'cancelled')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);
  const recentActivities = [...store.activityLogs]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const financialChartData = [
    { name: 'Opportunities', amount: Math.round(fin.opportunitiesUsd), fill: '#64748B' },
    { name: 'Signed', amount: Math.round(fin.signedContractsUsd), fill: '#38BDF8' },
    { name: 'Invoiced', amount: Math.round(fin.invoicedUsd), fill: '#0284C7' },
    { name: 'Collected', amount: Math.round(fin.collectedUsd), fill: '#10B981' },
    { name: 'Expenses', amount: Math.round(fin.expensesUsd), fill: '#F59E0B' },
    { name: 'Net Result', amount: Math.round(fin.netOperatingResultUsd), fill: fin.netOperatingResultUsd >= 0 ? '#22C55E' : '#EF4444' },
  ];

  const getProfile = (id: string) => store.profiles.find((p) => p.id === id);
  const getProject = (id?: string) => store.projects.find((p) => p.id === id);

  return (
    <div className="space-y-6">
      {/* Executive heading & annual target progress */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {store.settings.companyName} · Operating Year {store.settings.operatingYear} · Deadline {formatShortDate(store.settings.targetDeadlineDate)}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Annual Company Target Progress
            </h1>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
              <span className="font-mono tabular-nums text-3xl font-semibold text-slate-900 dark:text-white">
                {formatCurrency(target.actualUsd, 'USD')}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                of {formatCurrency(store.settings.annualTargetUsd, 'USD')} ({target.percent.toFixed(1)}%) · {target.basisLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <span className="text-xs text-slate-500 dark:text-slate-400">Measurement basis</span>
            <div
              className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70"
              role="group"
              aria-label="Target measurement basis"
            >
              {([
                { key: 'collected', label: 'Collected' },
                { key: 'invoiced', label: 'Invoiced' },
                { key: 'contracted', label: 'Contracted' },
              ] as Array<{ key: TargetMeasurementBasis; label: string }>).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChangeTargetBasis(opt.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    store.settings.targetMeasurementBasis === opt.key
                      ? 'bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 h-2.5 w-full rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-sky-600 dark:bg-sky-500 transition-[width] duration-300"
            style={{ width: `${Math.max(target.percent, target.actualUsd > 0 ? 1.5 : 0)}%` }}
          />
        </div>
        {fin.unratedItemsCount > 0 && (
          <p className="mt-2.5 text-xs text-amber-700 dark:text-amber-400">
            {fin.unratedItemsCount} non-USD financial record(s) omitted from USD totals pending explicit exchange rates.
          </p>
        )}
      </section>

      {/* Primary KPI strip (full-width row) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-slate-200 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-800/90 rounded-lg overflow-hidden">
        {[
          { label: 'Active clients', value: activeClients, onClick: () => onNavigate('finance') },
          { label: 'Active projects', value: activeProjects, onClick: () => onNavigate('projects') },
          { label: 'Completed projects', value: completedProjects, onClick: () => onNavigate('projects') },
          { label: 'Pending tasks', value: woMetrics.activeCount, onClick: () => onNavigate('work-orders') },
          { label: 'Overdue tasks', value: woMetrics.overdueCount, accent: woMetrics.overdueCount > 0 ? 'text-rose-600 dark:text-rose-400' : undefined, onClick: () => onNavigate('work-orders') },
          { label: 'Pending approvals', value: woMetrics.awaitingReviewCount, accent: woMetrics.awaitingReviewCount > 0 ? 'text-amber-600 dark:text-amber-400' : undefined, onClick: () => onNavigate('work-orders') },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="bg-white dark:bg-[#0F1623] hover:bg-slate-50 dark:hover:bg-[#131C2B] p-4 text-left transition-colors cursor-pointer"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className={`mt-1.5 font-mono tabular-nums text-2xl font-semibold ${kpi.accent ?? 'text-slate-900 dark:text-slate-100'}`}>
              {kpi.value}
            </p>
          </button>
        ))}
      </section>

      {/* Financial distinction chart & table */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Financial Position Breakdown (USD Normalized)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Prospective opportunities are strictly separated from signed contracts and collected cash.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('finance')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Finance <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                  formatter={(value) => [formatCurrency(Number(value), 'USD'), 'Amount']}
                />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {financialChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Revenue &amp; Cash Summary
            </h2>
            <dl className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
              {[
                { label: 'Revenue opportunities (not earned)', value: fin.opportunitiesUsd, muted: true },
                { label: 'Signed contracts', value: fin.signedContractsUsd },
                { label: 'Invoiced revenue', value: fin.invoicedUsd },
                { label: 'Revenue actually collected', value: fin.collectedUsd, accent: 'text-emerald-700 dark:text-emerald-400 font-semibold' },
                { label: 'Outstanding receivables', value: fin.outstandingReceivablesUsd, accent: fin.outstandingReceivablesUsd > 0 ? 'text-amber-700 dark:text-amber-400' : undefined },
                { label: 'Business expenses', value: fin.expensesUsd },
                { label: 'Net operating result', value: fin.netOperatingResultUsd, accent: fin.netOperatingResultUsd >= 0 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold' },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className={row.muted ? 'text-xs text-slate-500 dark:text-slate-400' : 'text-xs text-slate-700 dark:text-slate-300'}>
                    {row.label}
                  </dt>
                  <dd className={`font-mono tabular-nums text-sm ${row.accent ?? (row.muted ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100')}`}>
                    {formatCurrency(row.value, 'USD')}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
            MWK transactions converted strictly using recorded transaction exchange rates (demo baseline: 1 USD = 1,735 MWK).
          </p>
        </div>
      </section>

      {/* Department performance & Individual contributions */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Department Performance
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Departments
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {deptSnap.map((d) => (
              <div key={d.departmentId} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {d.departmentName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {d.active} active · {d.completed} completed · {d.overdue} overdue · {d.totalActualHours}/{d.totalEstHours} hrs
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-medium text-slate-900 dark:text-slate-100 shrink-0">
                    {Math.round(d.completionRate)}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 dark:bg-sky-500"
                    style={{ width: `${Math.max(d.completionRate, d.total > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Individual Contribution Summary
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('performance')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Performance
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {store.profiles.map((p) => {
              const assigned = store.workOrders.filter((w) => w.assigneeId === p.id);
              const completed = assigned.filter((w) => w.status === 'completed').length;
              const logs = store.activityLogs.filter((l) => l.profileId === p.id);
              const deliverables = logs.filter((l) => l.isDeliverableCompleted).length;
              const hours = logs.reduce((acc, l) => acc + l.hoursSpent, 0);
              return (
                <div key={p.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-3.5">
                  <Avatar src={p.avatarUrl} name={p.fullName} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {p.fullName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {p.jobTitle}
                    </p>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <p className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100">
                      {completed}/{assigned.length} <span className="text-xs font-sans text-slate-500 dark:text-slate-400">orders</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {hours.toFixed(1)} hrs · {deliverables} delivered
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pending approvals, upcoming deadlines, upcoming meetings */}
      <section className="grid lg:grid-cols-3 gap-6 items-stretch">
        {/* Pending approvals */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pending Approvals ({pendingApprovals.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('work-orders')}
              className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Review
            </button>
          </div>
          {pendingApprovals.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              No deliverables are currently awaiting review.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {pendingApprovals.map((wo) => (
                <button
                  key={wo.id}
                  type="button"
                  onClick={() => onOpenWorkOrder(wo.id)}
                  className="w-full py-3 first:pt-0 last:pb-0 text-left hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <p className="text-xs font-mono text-amber-700 dark:text-amber-400">
                    {wo.code} · Under Review
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 line-clamp-1">
                    {wo.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {getProfile(wo.assigneeId)?.shortName ?? 'Unassigned'} · Due {formatShortDate(wo.dueDate)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming deadlines */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Upcoming Deadlines
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Calendar
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {upcomingDeadlines.map((wo) => {
              const overdue = isWorkOrderOverdue(wo, referenceDate);
              return (
                <button
                  key={wo.id}
                  type="button"
                  onClick={() => onOpenWorkOrder(wo.id)}
                  className="w-full py-3 first:pt-0 last:pb-0 text-left hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-medium ${overdue ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'} tabular-nums`}>
                      {formatShortDate(wo.dueDate)}{overdue ? ' · Overdue' : ''}
                    </span>
                    <span className={`text-[11px] ${WORK_ORDER_STATUS_TEXT_CLASS[wo.status]}`}>
                      {WORK_ORDER_STATUS_LABELS[wo.status]}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 line-clamp-1">
                    {wo.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Upcoming meetings */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Upcoming Meetings
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('meetings')}
              className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Meetings
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {upcomingMeetings.map((m) => (
              <div key={m.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatShortDate(m.date)} · {m.startTime} ({m.timezone})
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {m.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {MEETING_TYPE_LABELS[m.type]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest company activities & recent reports */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Latest Company Activities
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Log Activity
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {recentActivities.map((act) => {
              const profile = getProfile(act.profileId);
              const project = getProject(act.projectId);
              return (
                <div key={act.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                  <Avatar src={profile?.avatarUrl} name={profile?.fullName ?? 'Member'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-900 dark:text-slate-100">{act.activity}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      {profile?.shortName ?? 'Team'} · {formatShortDate(act.date)} · {act.hoursSpent} hrs
                      {project ? ` · ${project.title}` : ''}
                      {act.isDeliverableCompleted ? ' · Deliverable completed' : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Reviews &amp; Records
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Documents
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {store.performanceReviews.slice(0, 2).map((pr) => (
              <div key={pr.id} className="py-3 first:pt-0">
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Performance Review · {pr.periodLabel}
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {getProfile(pr.profileId)?.fullName}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                  {pr.reviewerFeedback}
                </p>
              </div>
            ))}
            {store.documents.slice(0, 2).map((doc) => (
              <div key={doc.id} className="py-3 last:pb-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Document · {doc.fileFormat} · {doc.approvalStatus.replace('_', ' ')}
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {doc.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
