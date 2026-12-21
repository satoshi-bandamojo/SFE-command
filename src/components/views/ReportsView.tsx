import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { ActivityLog, Profile, SFEDataStore } from '../../types/sfe';
import { aggregateActivities, formatShortDate } from '../../utils/calculations';
import { Avatar } from '../shared/Avatar';

interface ReportsViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  onAddActivity: (entry: Omit<ActivityLog, 'id' | 'createdAt'>) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ store, currentUser, onAddActivity }) => {
  const [tab, setTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [formOpen, setFormOpen] = useState(true);
  const [memberFilter, setMemberFilter] = useState<string>('all');

  const [form, setForm] = useState({
    date: '2026-12-20',
    activity: '',
    projectId: store.projects[0]?.id ?? '',
    workOrderId: '',
    hoursSpent: '2.0',
    outcome: '',
    evidence: '',
    challenges: '',
    nextAction: '',
    isDeliverableCompleted: false,
  });
  const [error, setError] = useState('');

  const filteredLogs = useMemo(
    () =>
      [...store.activityLogs]
        .filter((l) => memberFilter === 'all' || l.profileId === memberFilter)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [store.activityLogs, memberFilter]
  );

  const weeklyRollups = useMemo(() => aggregateActivities(filteredLogs, 'weekly'), [filteredLogs]);
  const monthlyRollups = useMemo(() => aggregateActivities(filteredLogs, 'monthly'), [filteredLogs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.activity.trim()) {
      setError('Describe the activity performed.');
      return;
    }
    const hrs = Number(form.hoursSpent);
    if (!Number.isFinite(hrs) || hrs < 0) {
      setError('Hours spent must be a valid non-negative number.');
      return;
    }
    onAddActivity({
      profileId: currentUser.id,
      departmentId: currentUser.departmentId,
      date: form.date,
      activity: form.activity.trim(),
      projectId: form.projectId || undefined,
      workOrderId: form.workOrderId || undefined,
      hoursSpent: hrs,
      outcome: form.outcome.trim() || 'In progress',
      evidence: form.evidence.trim() || 'Pending reference',
      challenges: form.challenges.trim() || 'None',
      nextAction: form.nextAction.trim() || 'Continue next planned step',
      isDeliverableCompleted: form.isDeliverableCompleted,
    });
    setError('');
    setForm((prev) => ({
      ...prev,
      activity: '',
      outcome: '',
      evidence: '',
      challenges: '',
      nextAction: '',
      isDeliverableCompleted: false,
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Activity Reporting
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Daily entries automatically aggregate into Weekly and Monthly reports, keeping activities performed distinct from completed deliverables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          {formOpen ? 'Hide Quick Logger' : 'Log Daily Activity'}
        </button>
      </div>

      {/* Quick daily logger */}
      {formOpen && (
        <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Quick Daily Entry — {currentUser.fullName}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="act-date" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Date
                </label>
                <input
                  id="act-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                />
              </div>
              <div>
                <label htmlFor="act-proj" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Client / Project
                </label>
                <select
                  id="act-proj"
                  value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                >
                  <option value="">Internal / General</option>
                  {store.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="act-wo" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Task reference
                </label>
                <select
                  id="act-wo"
                  value={form.workOrderId}
                  onChange={(e) => setForm({ ...form, workOrderId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                >
                  <option value="">None</option>
                  {store.workOrders.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} · {w.title.slice(0, 32)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="act-hrs" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Time spent (hrs)
                </label>
                <input
                  id="act-hrs"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.hoursSpent}
                  onChange={(e) => setForm({ ...form, hoursSpent: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="act-desc" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Activity performed
                </label>
                <input
                  id="act-desc"
                  type="text"
                  required
                  value={form.activity}
                  onChange={(e) => setForm({ ...form, activity: e.target.value })}
                  placeholder="What did you work on?"
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                />
              </div>
              <div>
                <label htmlFor="act-out" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Outcome
                </label>
                <input
                  id="act-out"
                  type="text"
                  value={form.outcome}
                  onChange={(e) => setForm({ ...form, outcome: e.target.value })}
                  placeholder="Measurable progress or result"
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="act-ev" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Supporting evidence
                </label>
                <input
                  id="act-ev"
                  type="text"
                  value={form.evidence}
                  onChange={(e) => setForm({ ...form, evidence: e.target.value })}
                  placeholder="File, PR, memo, or link"
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                />
              </div>
              <div>
                <label htmlFor="act-ch" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Challenges encountered
                </label>
                <input
                  id="act-ch"
                  type="text"
                  value={form.challenges}
                  onChange={(e) => setForm({ ...form, challenges: e.target.value })}
                  placeholder="Blockers or risks"
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                />
              </div>
              <div>
                <label htmlFor="act-next" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Next action
                </label>
                <input
                  id="act-next"
                  type="text"
                  value={form.nextAction}
                  onChange={(e) => setForm({ ...form, nextAction: e.target.value })}
                  placeholder="Immediate follow-up"
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isDeliverableCompleted}
                  onChange={(e) => setForm({ ...form, isDeliverableCompleted: e.target.checked })}
                />
                This entry represents a completed deliverable (not only activity performed)
              </label>

              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap"
              >
                Submit Entry
              </button>
            </div>
            {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          </form>
        </section>
      )}

      {/* View switcher & filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 w-fit">
          {([
            { id: 'daily', label: 'Daily Timeline' },
            { id: 'weekly', label: 'Weekly Rollup' },
            { id: 'monthly', label: 'Monthly Rollup' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter activities by team member"
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623]"
        >
          <option value="all">All Team Members</option>
          {store.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.fullName}
            </option>
          ))}
        </select>
      </div>

      {/* Tab content */}
      {tab === 'daily' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] divide-y divide-slate-200 dark:divide-slate-800/80">
          {filteredLogs.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No daily activities logged yet.
            </p>
          ) : (
            filteredLogs.map((log) => {
              const profile = store.profiles.find((p) => p.id === log.profileId);
              const project = store.projects.find((p) => p.id === log.projectId);
              const wo = store.workOrders.find((w) => w.id === log.workOrderId);
              return (
                <article key={log.id} className="p-5 flex items-start gap-3.5">
                  <Avatar src={profile?.avatarUrl} name={profile?.fullName ?? 'Member'} size="sm" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {profile?.fullName}
                      </span>
                      <span>·</span>
                      <span>{formatShortDate(log.date)}</span>
                      <span>·</span>
                      <span className="font-mono">{log.hoursSpent} hrs</span>
                      {project && (
                        <>
                          <span>·</span>
                          <span>{project.title}</span>
                        </>
                      )}
                      {wo && (
                        <>
                          <span>·</span>
                          <span className="font-mono">{wo.code}</span>
                        </>
                      )}
                      <span>·</span>
                      <span className={log.isDeliverableCompleted ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>
                        {log.isDeliverableCompleted ? 'Deliverable completed' : 'Activity logged'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {log.activity}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Outcome: {log.outcome} · Evidence: {log.evidence}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Challenges: {log.challenges} · Next: {log.nextAction}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {(tab === 'weekly' || tab === 'monthly') && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Period</th>
                  <th className="py-3 px-4 text-right">Activities Logged</th>
                  <th className="py-3 px-4 text-right">Deliverables Completed</th>
                  <th className="py-3 px-4 text-right">Total Hours</th>
                  <th className="py-3 px-5">Breakdown by Member</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs">
                {(tab === 'weekly' ? weeklyRollups : monthlyRollups).map((b) => (
                  <tr key={b.periodKey}>
                    <td className="py-3.5 px-5 font-mono font-medium text-slate-900 dark:text-slate-100">
                      {b.label}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {b.entryCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                      {b.deliverablesCompletedCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {b.totalHours.toFixed(1)}h
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 dark:text-slate-300">
                      {Object.entries(b.byProfile)
                        .map(([pid, stats]) => {
                          const p = store.profiles.find((pr) => pr.id === pid);
                          return `${p?.shortName ?? pid}: ${stats.hours.toFixed(1)}h (${stats.deliverables} deliv.)`;
                        })
                        .join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
