import {
  DocumentCategory,
  MeetingType,
  PriorityLevel,
  ProjectStatus,
  WorkOrderStatus,
} from '../types/sfe';

export const WORK_ORDER_STATUS_LABELS: Record<WorkOrderStatus, string> = {
  draft: 'Draft',
  assigned: 'Assigned',
  accepted: 'Accepted',
  in_progress: 'In Progress',
  under_review: 'Under Review',
  revision_required: 'Revision Required',
  completed: 'Completed',
  blocked: 'Blocked',
  cancelled: 'Cancelled',
};

export const WORK_ORDER_STATUS_TEXT_CLASS: Record<WorkOrderStatus, string> = {
  draft: 'text-slate-500 dark:text-slate-400',
  assigned: 'text-sky-700 dark:text-sky-300',
  accepted: 'text-sky-700 dark:text-sky-300',
  in_progress: 'text-sky-600 dark:text-sky-400',
  under_review: 'text-amber-700 dark:text-amber-400',
  revision_required: 'text-rose-700 dark:text-rose-400',
  completed: 'text-emerald-700 dark:text-emerald-400',
  blocked: 'text-rose-700 dark:text-rose-400',
  cancelled: 'text-slate-400 dark:text-slate-500',
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const PRIORITY_TEXT_CLASS: Record<PriorityLevel, string> = {
  critical: 'text-rose-700 dark:text-rose-400 font-semibold',
  high: 'text-amber-700 dark:text-amber-400 font-medium',
  medium: 'text-slate-700 dark:text-slate-300',
  low: 'text-slate-500 dark:text-slate-400',
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  pipeline: 'Pipeline',
  active: 'Active',
  on_hold: 'On Hold',
  completed: 'Completed',
  archived: 'Archived',
};

export const MEETING_TYPE_LABELS: Record<MeetingType, string> = {
  executive: 'Executive Meeting',
  weekly_planning: 'Weekly Planning',
  weekly_performance: 'Weekly Performance Review',
  monthly_management: 'Monthly Management Review',
  quarterly_strategy: 'Quarterly Strategy Review',
  client: 'Client Meeting',
  department: 'Department Meeting',
  annual_review: 'Annual Company Review',
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  company_policy: 'Company Policies',
  company_agreement: 'Company Agreements',
  client_contract: 'Client Contracts',
  project_brief: 'Project Briefs',
  user_manual: 'User Manuals',
  terms_of_use: 'Terms of Use',
  privacy_policy: 'Privacy Policies',
  technical_doc: 'Technical Documentation',
  research: 'Research',
  meeting_minutes: 'Meeting Minutes',
  financial_record: 'Financial Records',
  proposal: 'Proposals',
  template: 'Templates',
  handover: 'Handover Documentation',
};

export function todayIsoDate(): string {
  // Deterministic reference aligned to operating timeline 2026-12-20 when system clock matches,
  // or actual local date formatted YYYY-MM-DD.
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
