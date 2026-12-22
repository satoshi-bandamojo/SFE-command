import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import {
  PriorityLevel,
  Profile,
  Role,
  SFEDataStore,
  WorkOrder,
  WorkOrderStatus,
} from '../../types/sfe';
import { formatShortDate, isWorkOrderOverdue } from '../../utils/calculations';
import {
  PRIORITY_LABELS,
  PRIORITY_TEXT_CLASS,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUS_TEXT_CLASS,
} from '../../utils/labels';
import { Modal } from '../shared/Modal';
import { ConfirmDialog } from '../shared/ConfirmDialog';

interface WorkOrdersViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  currentRole?: Role;
  referenceDate: string;
  initialOpenWorkOrderId?: string | null;
  onClearInitialOpen?: () => void;
  initialCreateOpen?: boolean;
  initialProjectId?: string;
  onClearInitialCreate?: () => void;
  onAddWorkOrder: (wo: Omit<WorkOrder, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'comments' | 'attachments'>) => void;
  onUpdateWorkOrder: (id: string, patch: Partial<WorkOrder>) => void;
  onAddComment: (workOrderId: string, body: string, kind: 'comment' | 'revision_request' | 'approval' | 'status_change') => void;
  onSubmitEvidence: (workOrderId: string, evidence: string, actualHours: number, note: string) => void;
  onDeleteWorkOrder: (id: string) => void;
}

const ALL_STATUSES: WorkOrderStatus[] = [
  'draft',
  'assigned',
  'accepted',
  'in_progress',
  'under_review',
  'revision_required',
  'completed',
  'blocked',
  'cancelled',
];

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
  store,
  currentUser,
  currentRole,
  referenceDate,
  initialOpenWorkOrderId,
  onClearInitialOpen,
  initialCreateOpen,
  initialProjectId,
  onClearInitialCreate,
  onAddWorkOrder,
  onUpdateWorkOrder,
  onAddComment,
  onSubmitEvidence,
  onDeleteWorkOrder,
}) => {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'due' | 'priority' | 'status'>('due');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [commentText, setCommentText] = useState('');
  const [evidenceInput, setEvidenceInput] = useState('');
  const [evidenceHours, setEvidenceHours] = useState('');
  const [revisionNote, setRevisionNote] = useState('');
  const [formError, setFormError] = useState('');

  const [newWo, setNewWo] = useState({
    title: '',
    projectId: store.projects[0]?.id ?? '',
    departmentId: currentRole?.canPublishCrossDepartment ? 'dept-tech' : currentUser.departmentId,
    assigneeId: currentUser.id,
    responsibilityOwnerId: currentUser.id,
    reviewerId: currentUser.id,
    approverId: currentUser.id,
    description: '',
    expectedDeliverable: '',
    priority: 'high' as PriorityLevel,
    complexity: 'moderate' as WorkOrder['complexity'],
    estimatedHours: '12',
    startDate: '2026-12-20',
    dueDate: '2027-01-10',
    acceptanceCriteriaText: '',
    dependenciesText: '',
  });

  useEffect(() => {
    if (initialOpenWorkOrderId) {
      setSelectedId(initialOpenWorkOrderId);
      onClearInitialOpen?.();
    }
  }, [initialOpenWorkOrderId, onClearInitialOpen]);

  useEffect(() => {
    if (initialCreateOpen) {
      setNewWo((prev) => ({
        ...prev,
        projectId: initialProjectId || prev.projectId || store.projects[0]?.id || '',
      }));
      setCreateOpen(true);
      onClearInitialCreate?.();
    }
  }, [initialCreateOpen, initialProjectId, store.projects, onClearInitialCreate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priorityRank: Record<PriorityLevel, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };

    return store.workOrders
      .filter((w) => {
        if (deptFilter !== 'all' && w.departmentId !== deptFilter) return false;
        if (statusFilter !== 'all' && w.status !== statusFilter) return false;
        if (q) {
          const project = store.projects.find((p) => p.id === w.projectId)?.title ?? '';
          const assignee = store.profiles.find((p) => p.id === w.assigneeId)?.fullName ?? '';
          return (
            w.title.toLowerCase().includes(q) ||
            w.code.toLowerCase().includes(q) ||
            project.toLowerCase().includes(q) ||
            assignee.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') return priorityRank[a.priority] - priorityRank[b.priority];
        if (sortBy === 'status') return a.status.localeCompare(b.status);
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [store.workOrders, store.projects, store.profiles, search, deptFilter, statusFilter, sortBy]);

  const selectedWo = store.workOrders.find((w) => w.id === selectedId) ?? null;
  const canApprove = Boolean(currentRole?.canApproveDeliverables);
  const canPublishAny = Boolean(currentRole?.canPublishCrossDepartment);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWo.title.trim()) {
      setFormError('Work order title is required.');
      return;
    }
    if (!newWo.expectedDeliverable.trim()) {
      setFormError('Define the expected deliverable and completion standard.');
      return;
    }
    const est = Number(newWo.estimatedHours);
    if (!Number.isFinite(est) || est <= 0) {
      setFormError('Estimated effort must be a positive number of hours.');
      return;
    }
    const criteria = newWo.acceptanceCriteriaText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (criteria.length === 0) {
      setFormError('Provide at least one acceptance criterion.');
      return;
    }
    onAddWorkOrder({
      title: newWo.title.trim(),
      projectId: newWo.projectId,
      departmentId: canPublishAny ? newWo.departmentId : currentUser.departmentId,
      assigneeId: newWo.assigneeId,
      responsibilityOwnerId: newWo.responsibilityOwnerId,
      reviewerId: newWo.reviewerId,
      approverId: newWo.approverId,
      createdBy: currentUser.id,
      description: newWo.description.trim() || newWo.expectedDeliverable.trim(),
      expectedDeliverable: newWo.expectedDeliverable.trim(),
      priority: newWo.priority,
      complexity: newWo.complexity,
      estimatedHours: est,
      actualHours: 0,
      startDate: newWo.startDate,
      dueDate: newWo.dueDate,
      dependencies: newWo.dependenciesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      acceptanceCriteria: criteria,
      status: 'assigned',
      approvalStatus: 'not_submitted',
      completionEvidence: [],
      externalBlocker: false,
    });
    setCreateOpen(false);
    setFormError('');
    setNewWo((prev) => ({
      ...prev,
      title: '',
      description: '',
      expectedDeliverable: '',
      acceptanceCriteriaText: '',
      dependenciesText: '',
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Work Orders
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {canPublishAny
              ? 'Central allocation workspace. Publish, review, and approve work orders across all departments.'
              : `Department workspace (${store.departments.find((d) => d.id === currentUser.departmentId)?.name ?? ''}). Update progress, submit evidence, and propose department allocations.`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          {canPublishAny ? 'Publish Work Order' : 'Propose Allocation'}
        </button>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, code, project..."
              aria-label="Search work orders"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Departments</option>
            {store.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {WORK_ORDER_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Sort</span>
          <select
            aria-label="Sort work orders"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'due' | 'priority' | 'status')}
            className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] text-slate-700 dark:text-slate-200"
          >
            <option value="due">Due Date</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Work Order</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Effort</th>
                <th className="py-3 px-4 text-right">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                    No work orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((wo) => {
                  const project = store.projects.find((p) => p.id === wo.projectId);
                  const dept = store.departments.find((d) => d.id === wo.departmentId);
                  const assignee = store.profiles.find((p) => p.id === wo.assigneeId);
                  const overdue = isWorkOrderOverdue(wo, referenceDate);
                  return (
                    <tr
                      key={wo.id}
                      onClick={() => setSelectedId(wo.id)}
                      className="hover:bg-slate-50 dark:hover:bg-[#131C2B] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 max-w-sm">
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {wo.code} · {project?.title ?? 'Internal'}
                        </p>
                        <p className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                          {wo.title}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {dept?.code ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {assignee?.shortName ?? 'Unassigned'}
                      </td>
                      <td className={`py-3 px-4 text-xs whitespace-nowrap ${PRIORITY_TEXT_CLASS[wo.priority]}`}>
                        {PRIORITY_LABELS[wo.priority]}
                      </td>
                      <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${WORK_ORDER_STATUS_TEXT_CLASS[wo.status]}`}>
                        {WORK_ORDER_STATUS_LABELS[wo.status]}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {wo.actualHours}/{wo.estimatedHours}h
                      </td>
                      <td className={`py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap ${overdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                        {formatShortDate(wo.dueDate)}{overdue ? ' · Overdue' : ''}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Drawer */}
      <Modal
        open={Boolean(selectedWo)}
        onClose={() => setSelectedId(null)}
        title={selectedWo ? `${selectedWo.code} — ${selectedWo.title}` : 'Work Order'}
        subtitle={
          selectedWo
            ? `${store.projects.find((p) => p.id === selectedWo.projectId)?.title ?? ''} · ${store.departments.find((d) => d.id === selectedWo.departmentId)?.name ?? ''}`
            : undefined
        }
        drawer
        size="xl"
      >
        {selectedWo && (
          <div className="space-y-6">
            {/* Status & key facts */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <label htmlFor="wo-status-select" className="block text-slate-500 dark:text-slate-400 mb-1">
                  Status
                </label>
                <select
                  id="wo-status-select"
                  value={selectedWo.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as WorkOrderStatus;
                    onUpdateWorkOrder(selectedWo.id, { status: nextStatus });
                    onAddComment(
                      selectedWo.id,
                      `Status changed to ${WORK_ORDER_STATUS_LABELS[nextStatus]}.`,
                      'status_change'
                    );
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {WORK_ORDER_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Created by</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {store.profiles.find((p) => p.id === selectedWo.createdBy)?.fullName ?? 'Unknown'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Responsibility owner</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {store.profiles.find((p) => p.id === selectedWo.responsibilityOwnerId)?.fullName ?? 'Unknown'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Performed by</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {store.profiles.find((p) => p.id === selectedWo.assigneeId)?.fullName ?? 'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Reviewed by</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {store.profiles.find((p) => p.id === selectedWo.reviewerId)?.fullName ?? 'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Approved by</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {store.profiles.find((p) => p.id === selectedWo.approverId)?.fullName ?? 'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Effort (Actual / Est.)</p>
                <p className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {selectedWo.actualHours} / {selectedWo.estimatedHours} hrs · {selectedWo.complexity}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Timeline</p>
                <p className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatShortDate(selectedWo.startDate)} → {formatShortDate(selectedWo.dueDate)}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Description</h3>
                <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                  {selectedWo.description}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Expected deliverable</h3>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                  {selectedWo.expectedDeliverable}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Acceptance criteria</h3>
                <ul className="mt-1.5 space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {selectedWo.acceptanceCriteria.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
              {selectedWo.dependencies.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Dependencies</h3>
                  <p className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-1">
                    {selectedWo.dependencies.join(', ')}
                  </p>
                </div>
              )}
            </div>

            {/* External blocker toggle */}
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedWo.externalBlocker}
                onChange={(e) =>
                  onUpdateWorkOrder(selectedWo.id, { externalBlocker: e.target.checked })
                }
              />
              Mark delay as caused by external dependency outside assignee control
            </label>

            {/* Evidence & Review section */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Completion Evidence &amp; Review ({selectedWo.approvalStatus.replace('_', ' ')})
              </h3>
              {selectedWo.completionEvidence.length > 0 ? (
                <ul className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                  {selectedWo.completionEvidence.map((ev, i) => (
                    <li key={i}>• {ev}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No completion evidence submitted yet. Evidence is required for deliverable approval.
                </p>
              )}

              {/* Submit Evidence */}
              <div className="grid sm:grid-cols-12 gap-2 pt-2">
                <input
                  type="text"
                  value={evidenceInput}
                  onChange={(e) => setEvidenceInput(e.target.value)}
                  placeholder="Evidence link, file name, or verification ref..."
                  className="sm:col-span-6 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={evidenceHours}
                  onChange={(e) => setEvidenceHours(e.target.value)}
                  placeholder="Actual hrs"
                  className="sm:col-span-2 px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!evidenceInput.trim()) return;
                    const hrs = Number(evidenceHours);
                    onSubmitEvidence(
                      selectedWo.id,
                      evidenceInput.trim(),
                      Number.isFinite(hrs) && hrs >= 0 ? hrs : selectedWo.actualHours,
                      `Submitted deliverable evidence: ${evidenceInput.trim()}`
                    );
                    setEvidenceInput('');
                    setEvidenceHours('');
                  }}
                  className="sm:col-span-4 px-3 py-2 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  Submit for Review
                </button>
              </div>

              {/* Technical Director Review Controls */}
              {canApprove && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Reviewer Actions
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={revisionNote}
                      onChange={(e) => setRevisionNote(e.target.value)}
                      placeholder="Review feedback or revision requirement..."
                      className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateWorkOrder(selectedWo.id, {
                          status: 'revision_required',
                          approvalStatus: 'revision_required',
                          reviewerId: currentUser.id,
                        });
                        onAddComment(
                          selectedWo.id,
                          revisionNote.trim() || 'Revision required prior to approval.',
                          'revision_request'
                        );
                        setRevisionNote('');
                      }}
                      className="px-3 py-2 text-xs font-medium rounded-md border border-amber-500/60 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer whitespace-nowrap"
                    >
                      Request Revision
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateWorkOrder(selectedWo.id, {
                          status: 'completed',
                          approvalStatus: 'approved',
                          approverId: currentUser.id,
                        });
                        onAddComment(
                          selectedWo.id,
                          revisionNote.trim() || 'Deliverable reviewed and approved.',
                          'approval'
                        );
                        setRevisionNote('');
                      }}
                      className="px-3 py-2 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer whitespace-nowrap"
                    >
                      Approve Deliverable
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Comments & Activity History */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Comments &amp; Activity History
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add an operational note..."
                  className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!commentText.trim()) return;
                    onAddComment(selectedWo.id, commentText.trim(), 'comment');
                    setCommentText('');
                  }}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Post
                </button>
              </div>
              {selectedWo.comments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No comments logged yet.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {[...selectedWo.comments].reverse().map((c) => (
                    <div key={c.id} className="py-2.5 text-xs">
                      <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {store.profiles.find((p) => p.id === c.authorId)?.shortName ?? 'Member'} ·{' '}
                        {c.kind.replace('_', ' ')} · {formatShortDate(c.createdAt)}
                      </p>
                      <p className="text-slate-800 dark:text-slate-200 mt-1">{c.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {canPublishAny && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(selectedWo.id)}
                  className="inline-flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete work order
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create Work Order Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={canPublishAny ? 'Publish Work Order' : 'Propose Department Work Order'}
        subtitle="Define clear expected deliverable, effort, and acceptance criteria"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label htmlFor="wo-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Work order title
            </label>
            <input
              id="wo-title"
              type="text"
              required
              value={newWo.title}
              onChange={(e) => setNewWo({ ...newWo, title: e.target.value })}
              placeholder="e.g. Configure payment webhook reconciliation"
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wo-project" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Project or product
              </label>
              <select
                id="wo-project"
                value={newWo.projectId}
                onChange={(e) => setNewWo({ ...newWo, projectId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                {store.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wo-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department
              </label>
              <select
                id="wo-dept"
                disabled={!canPublishAny}
                value={canPublishAny ? newWo.departmentId : currentUser.departmentId}
                onChange={(e) => setNewWo({ ...newWo, departmentId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100 disabled:opacity-60"
              >
                {store.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wo-assignee" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Performed by / assigned individual
              </label>
              <select
                id="wo-assignee"
                value={newWo.assigneeId}
                onChange={(e) => setNewWo({ ...newWo, assigneeId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                {store.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wo-owner" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Responsibility owner
              </label>
              <select
                id="wo-owner"
                value={newWo.responsibilityOwnerId}
                onChange={(e) => setNewWo({ ...newWo, responsibilityOwnerId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                {store.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wo-reviewer" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Reviewer
              </label>
              <select
                id="wo-reviewer"
                value={newWo.reviewerId}
                onChange={(e) => setNewWo({ ...newWo, reviewerId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                {store.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wo-approver" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Approver
              </label>
              <select
                id="wo-approver"
                value={newWo.approverId}
                onChange={(e) => setNewWo({ ...newWo, approverId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                {store.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wo-priority" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                id="wo-priority"
                value={newWo.priority}
                onChange={(e) => setNewWo({ ...newWo, priority: e.target.value as PriorityLevel })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label htmlFor="wo-hours" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Estimated effort (hrs)
              </label>
              <input
                id="wo-hours"
                type="number"
                min="1"
                value={newWo.estimatedHours}
                onChange={(e) => setNewWo({ ...newWo, estimatedHours: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wo-start" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Start date
              </label>
              <input
                id="wo-start"
                type="date"
                value={newWo.startDate}
                onChange={(e) => setNewWo({ ...newWo, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="wo-due" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Due date
              </label>
              <input
                id="wo-due"
                type="date"
                value={newWo.dueDate}
                onChange={(e) => setNewWo({ ...newWo, dueDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wo-deliv" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Expected deliverable
            </label>
            <input
              id="wo-deliv"
              type="text"
              required
              value={newWo.expectedDeliverable}
              onChange={(e) => setNewWo({ ...newWo, expectedDeliverable: e.target.value })}
              placeholder="Concrete output required for sign-off"
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="wo-criteria" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Acceptance criteria (one per line)
            </label>
            <textarea
              id="wo-criteria"
              rows={3}
              required
              value={newWo.acceptanceCriteriaText}
              onChange={(e) => setNewWo({ ...newWo, acceptanceCriteriaText: e.target.value })}
              placeholder="Verified against test dataset&#10;Handover documentation attached"
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="wo-deps" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Dependencies (optional, comma-separated codes)
            </label>
            <input
              id="wo-deps"
              type="text"
              value={newWo.dependenciesText}
              onChange={(e) => setNewWo({ ...newWo, dependenciesText: e.target.value })}
              placeholder="e.g. WO-101, WO-107"
              className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100"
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
              Publish Work Order
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Delete Work Order"
        message="This will permanently remove the work order and its comment history from your local workspace."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTargetId) {
            onDeleteWorkOrder(deleteTargetId);
            setSelectedId(null);
            setDeleteTargetId(null);
          }
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
