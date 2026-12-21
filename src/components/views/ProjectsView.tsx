import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  CurrencyCode,
  DivisionType,
  Profile,
  Project,
  ProjectStatus,
  SFEDataStore,
} from '../../types/sfe';
import { formatCurrency, formatShortDate } from '../../utils/calculations';
import {
  PROJECT_STATUS_LABELS,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUS_TEXT_CLASS,
} from '../../utils/labels';
import { Modal } from '../shared/Modal';

interface ProjectsViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  onAddProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onOpenWorkOrder: (workOrderId: string) => void;
  onCreateWorkOrderForProject: (projectId: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  store,
  currentUser,
  onAddProject,
  onOpenWorkOrder,
  onCreateWorkOrderForProject,
}) => {
  const [divisionFilter, setDivisionFilter] = useState<'all' | DivisionType>('all');
  const [search, setSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    division: 'digital_solutions' as DivisionType,
    clientId: store.clients[0]?.id ?? '',
    summary: '',
    budgetAmount: '25000',
    budgetCurrency: 'USD' as CurrencyCode,
    recordedFxRateToUsd: '1735',
    targetDate: '2027-06-30',
    status: 'active' as ProjectStatus,
  });
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.projects.filter((p) => {
      if (divisionFilter !== 'all' && p.division !== divisionFilter) return false;
      if (q) {
        const clientName = store.clients.find((c) => c.id === p.clientId)?.name ?? '';
        return (
          p.title.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [store.projects, store.clients, divisionFilter, search]);

  const selectedProject = store.projects.find((p) => p.id === selectedProjectId) ?? null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Project or product name is required.');
      return;
    }
    const amount = Number(form.budgetAmount);
    if (!Number.isFinite(amount) || amount < 0) {
      setFormError('Budget must be a valid non-negative number.');
      return;
    }
    const isVenture = form.division === 'products_innovation';
    const fx = form.budgetCurrency === 'MWK' ? Number(form.recordedFxRateToUsd) : undefined;
    if (form.budgetCurrency === 'MWK' && (!fx || fx <= 0)) {
      setFormError('Provide an explicit MWK per USD exchange rate.');
      return;
    }
    const nextIdx = store.projects.length + 1;
    onAddProject({
      code: isVenture ? `SFE-PI-0${nextIdx}` : `SFE-DS-0${nextIdx}`,
      title: form.title.trim(),
      division: form.division,
      clientId: isVenture ? undefined : form.clientId || undefined,
      leadDepartmentId: 'dept-tech',
      ownerId: currentUser.id,
      status: form.status,
      startDate: '2026-12-20',
      targetDate: form.targetDate,
      summary: form.summary.trim() || 'Coordinated Space Float Engine initiative.',
      budgetAmount: amount,
      budgetCurrency: form.budgetCurrency,
      recordedFxRateToUsd: fx,
      progress: 0,
      isProductVenture: isVenture,
    });
    setCreateOpen(false);
    setFormError('');
    setForm({
      title: '',
      division: 'digital_solutions',
      clientId: store.clients[0]?.id ?? '',
      summary: '',
      budgetAmount: '25000',
      budgetCurrency: 'USD',
      recordedFxRateToUsd: '1735',
      targetDate: '2027-06-30',
      status: 'active',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Projects &amp; Product Ventures
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Coordinated view across Digital Solutions client delivery and Products &amp; Innovation initiatives including SpaceMaganizo and FLOATDRIVE.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          New Project or Venture
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 w-fit">
          {([
            { id: 'all', label: 'All Initiatives' },
            { id: 'digital_solutions', label: 'Digital Solutions' },
            { id: 'products_innovation', label: 'Products & Innovation' },
          ] as Array<{ id: 'all' | DivisionType; label: string }>).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDivisionFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                divisionFilter === tab.id
                  ? 'bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or clients..."
            aria-label="Search projects"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
        </div>
      </div>

      {/* Project table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Division / Client</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Work Orders</th>
                <th className="py-3 px-4 text-right">Budget</th>
                <th className="py-3 px-4 text-right">Progress</th>
                <th className="py-3 px-4 text-right">Target Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    No projects match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((proj) => {
                  const client = store.clients.find((c) => c.id === proj.clientId);
                  const wos = store.workOrders.filter((w) => w.projectId === proj.id);
                  const completedWos = wos.filter((w) => w.status === 'completed').length;
                  return (
                    <tr
                      key={proj.id}
                      onClick={() => setSelectedProjectId(proj.id)}
                      className="hover:bg-slate-50 dark:hover:bg-[#131C2B] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {proj.code}
                        </p>
                        <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {proj.title}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <p>{proj.division === 'digital_solutions' ? 'Digital Solutions' : 'Products & Innovation'}</p>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {client ? client.name : 'Proprietary Venture'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {PROJECT_STATUS_LABELS[proj.status]}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {completedWos}/{wos.length} done
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100">
                        {formatCurrency(proj.budgetAmount, proj.budgetCurrency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100">
                        {proj.progress}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                        {formatShortDate(proj.targetDate)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Coordinated Project Drawer */}
      <Modal
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProjectId(null)}
        title={selectedProject?.title ?? 'Project Detail'}
        subtitle={
          selectedProject
            ? `${selectedProject.code} · ${selectedProject.division === 'digital_solutions' ? 'Digital Solutions' : 'Products & Innovation'}`
            : undefined
        }
        drawer
        size="xl"
      >
        {selectedProject && (
          <div className="space-y-6">
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedProject.summary}
              </p>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Status</p>
                  <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {PROJECT_STATUS_LABELS[selectedProject.status]}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Budget</p>
                  <p className="mt-0.5 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {formatCurrency(selectedProject.budgetAmount, selectedProject.budgetCurrency)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Target Date</p>
                  <p className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatShortDate(selectedProject.targetDate)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Progress</p>
                  <p className="mt-0.5 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {selectedProject.progress}%
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Coordinated Work Orders by Department
              </h3>
              <button
                type="button"
                onClick={() => {
                  const id = selectedProject.id;
                  setSelectedProjectId(null);
                  onCreateWorkOrderForProject(id);
                }}
                className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Add Work Order
              </button>
            </div>

            <div className="space-y-5">
              {store.departments.map((dept) => {
                const deptOrders = store.workOrders.filter(
                  (w) => w.projectId === selectedProject.id && w.departmentId === dept.id
                );
                return (
                  <div key={dept.id} className="border-b border-slate-200 dark:border-slate-800 pb-4 last:border-b-0">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      {dept.name} · {deptOrders.length} work order{deptOrders.length === 1 ? '' : 's'}
                    </p>
                    {deptOrders.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No work orders assigned to this department yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {deptOrders.map((wo) => (
                          <button
                            key={wo.id}
                            type="button"
                            onClick={() => {
                              setSelectedProjectId(null);
                              onOpenWorkOrder(wo.id);
                            }}
                            className="w-full py-2.5 flex items-center justify-between gap-4 text-left hover:opacity-80 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 mr-2">
                                  {wo.code}
                                </span>
                                {wo.title}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                {store.profiles.find((p) => p.id === wo.assigneeId)?.shortName} · Due {formatShortDate(wo.dueDate)}
                              </p>
                            </div>
                            <span className={`text-xs font-medium shrink-0 ${WORK_ORDER_STATUS_TEXT_CLASS[wo.status]}`}>
                              {WORK_ORDER_STATUS_LABELS[wo.status]}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Project or Product Venture"
        subtitle="Creates a tracked initiative under Digital Solutions or Products & Innovation"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label htmlFor="proj-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Project or venture name
            </label>
            <input
              id="proj-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Malawi Agricultural Portal"
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-div" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Strategic division
              </label>
              <select
                id="proj-div"
                value={form.division}
                onChange={(e) => setForm({ ...form, division: e.target.value as DivisionType })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                <option value="digital_solutions">Digital Solutions</option>
                <option value="products_innovation">Products &amp; Innovation</option>
              </select>
            </div>
            {form.division === 'digital_solutions' ? (
              <div>
                <label htmlFor="proj-client" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Client
                </label>
                <select
                  id="proj-client"
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
                >
                  {store.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="proj-status" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Initial status
                </label>
                <select
                  id="proj-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
                >
                  <option value="active">Active</option>
                  <option value="pipeline">Pipeline / Concept</option>
                  <option value="on_hold">On Hold</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="proj-budget" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Budget amount
              </label>
              <input
                id="proj-budget"
                type="number"
                min="0"
                value={form.budgetAmount}
                onChange={(e) => setForm({ ...form, budgetAmount: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="proj-currency" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Currency
              </label>
              <select
                id="proj-currency"
                value={form.budgetCurrency}
                onChange={(e) => setForm({ ...form, budgetCurrency: e.target.value as CurrencyCode })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                <option value="USD">USD</option>
                <option value="MWK">MWK</option>
              </select>
            </div>
            <div>
              <label htmlFor="proj-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Target date
              </label>
              <input
                id="proj-date"
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {form.budgetCurrency === 'MWK' && (
            <div>
              <label htmlFor="proj-fx" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Recorded FX rate (MWK per 1 USD)
              </label>
              <input
                id="proj-fx"
                type="number"
                min="1"
                value={form.recordedFxRateToUsd}
                onChange={(e) => setForm({ ...form, recordedFxRateToUsd: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          <div>
            <label htmlFor="proj-summary" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Scope summary
            </label>
            <textarea
              id="proj-summary"
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
            />
          </div>

          {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              Save Project
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
