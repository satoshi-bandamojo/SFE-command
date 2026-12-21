import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Objective, Profile, SFEDataStore } from '../../types/sfe';
import { formatShortDate } from '../../utils/calculations';
import { Modal } from '../shared/Modal';

interface ObjectivesViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  onAddObjective: (obj: Omit<Objective, 'id' | 'createdAt'>) => void;
  onUpdateObjectiveProgress: (objectiveId: string, progress: number) => void;
}

export const ObjectivesView: React.FC<ObjectivesViewProps> = ({
  store,
  currentUser,
  onAddObjective,
  onUpdateObjectiveProgress,
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    horizon: 'quarterly' as Objective['horizon'],
    departmentId: 'dept-tech',
    targetDate: '2027-06-30',
    measurementCriteria: '',
  });

  const primaryObjective = store.objectives.find((o) => !o.parentObjectiveId);
  const childObjectives = store.objectives.filter((o) => Boolean(o.parentObjectiveId));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Company Objectives &amp; Strategy
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Strategic hierarchy linking the 2027 annual ambition to measurable department milestones and active work orders.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          New Objective
        </button>
      </div>

      {/* Primary 2027 Objective */}
      {primaryObjective && (
        <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-sky-700 dark:text-sky-400">
                Primary {store.settings.operatingYear} Annual Objective · Target {formatShortDate(primaryObjective.targetDate)}
              </p>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1 text-balance">
                {primaryObjective.description}
              </h2>
            </div>
            <span className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-white shrink-0">
              {primaryObjective.progress}%
            </span>
          </div>
          <div className="h-2 w-full rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 dark:bg-sky-500"
              style={{ width: `${Math.max(primaryObjective.progress, 2)}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Measurement criteria: {primaryObjective.measurementCriteria}
          </p>
        </section>
      )}

      {/* Department Objectives */}
      <div className="grid lg:grid-cols-3 gap-6 items-stretch">
        {childObjectives.map((obj) => {
          const dept = store.departments.find((d) => d.id === obj.departmentId);
          const owner = store.profiles.find((p) => p.id === obj.ownerId);
          const milestones = store.objectiveMilestones.filter((m) => m.objectiveId === obj.id);
          return (
            <section
              key={obj.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">{dept?.code ?? 'ALL'} · {obj.horizon}</span>
                  <span className={obj.status === 'at_risk' ? 'text-amber-700 dark:text-amber-400 font-medium' : 'text-emerald-700 dark:text-emerald-400 font-medium'}>
                    {obj.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {obj.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {obj.description}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Owner: {owner?.fullName} · Due {formatShortDate(obj.targetDate)}
                </p>

                <div className="pt-2">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400">Progress</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {obj.progress}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    aria-label={`Progress for ${obj.title}`}
                    value={obj.progress}
                    onChange={(e) => onUpdateObjectiveProgress(obj.id, Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Milestones ({milestones.length})
                </p>
                {milestones.length === 0 ? (
                  <p className="text-xs text-slate-400">No milestones added yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {milestones.map((ms) => (
                      <li key={ms.id} className="flex items-start justify-between gap-2 text-slate-700 dark:text-slate-300">
                        <span>{ms.title}</span>
                        <span className="font-mono tabular-nums text-slate-500 shrink-0">{ms.progress}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Objective Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Strategic Objective" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.title.trim()) return;
            onAddObjective({
              parentObjectiveId: primaryObjective?.id,
              title: form.title.trim(),
              description: form.description.trim() || form.title.trim(),
              horizon: form.horizon,
              ownerId: currentUser.id,
              departmentId: form.departmentId,
              targetDate: form.targetDate,
              measurementCriteria: form.measurementCriteria.trim() || 'Measured via linked work orders and quarterly review.',
              status: 'on_track',
              progress: 0,
              linkedWorkOrderIds: [],
            });
            setCreateOpen(false);
            setForm({
              title: '',
              description: '',
              horizon: 'quarterly',
              departmentId: 'dept-tech',
              targetDate: '2027-06-30',
              measurementCriteria: '',
            });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="obj-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Objective title
            </label>
            <input
              id="obj-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="obj-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department
              </label>
              <select
                id="obj-dept"
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                {store.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="obj-horizon" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Horizon
              </label>
              <select
                id="obj-horizon"
                value={form.horizon}
                onChange={(e) => setForm({ ...form, horizon: e.target.value as Objective['horizon'] })}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annual">Annual</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="obj-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Target date
            </label>
            <input
              id="obj-date"
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div>
            <label htmlFor="obj-crit" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Measurement criteria
            </label>
            <input
              id="obj-crit"
              type="text"
              value={form.measurementCriteria}
              onChange={(e) => setForm({ ...form, measurementCriteria: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Save Objective
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
