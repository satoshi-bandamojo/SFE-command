import {
  ActivityLog,
  AvailabilityBlock,
  Client,
  CompanyDecision,
  Contract,
  DocumentRecord,
  Expense,
  Invoice,
  Meeting,
  MeetingAction,
  MeetingMinute,
  NotificationItem,
  Objective,
  Payment,
  PerformanceReview,
  Profile,
  Project,
  RoleKey,
  SFEDataStore,
  WorkOrder,
  WorkOrderAssignment,
  DeliverableSubmission,
} from '../types/sfe';
import { createSeedData } from './seedData';
import { supabase } from './supabaseClient';

interface QueryResult<T> {
  data: T | null;
  error: { message: string } | null;
}

interface ProjectRow {
  id: string;
  code: string;
  title: string;
  division: Project['division'];
  client_id: string | null;
  lead_department_id: string;
  owner_id: string;
  status: Project['status'];
  start_date: string | null;
  target_date: string | null;
  summary: string;
  budget_amount: number | string;
  budget_currency: Project['budgetCurrency'];
  recorded_fx_rate_to_usd: number | string | null;
  progress: number;
  is_product_venture: boolean;
  created_at: string;
  updated_at: string;
}

interface ClientRow {
  id: string;
  name: string;
  sector: string;
  country: string;
  contact_name: string;
  contact_email: string;
  status: Client['status'];
  estimated_opportunity_usd: number | string;
  notes: string;
  created_at: string;
}

interface WorkOrderRow {
  id: string;
  code: string;
  title: string;
  project_id: string;
  department_id: string;
  assignee_id: string;
  responsibility_owner_id: string;
  reviewer_id: string;
  approver_id: string;
  created_by: string;
  description: string;
  expected_deliverable: string;
  priority: WorkOrder['priority'];
  complexity: WorkOrder['complexity'];
  estimated_hours: number | string;
  actual_hours: number | string;
  start_date: string;
  due_date: string;
  status: WorkOrder['status'];
  approval_status: WorkOrder['approvalStatus'];
  external_blocker: boolean;
  created_at: string;
  updated_at: string;
}

interface WorkOrderAcceptanceRow {
  work_order_id: string;
  position: number;
  criterion: string;
}

interface WorkOrderEvidenceRow {
  work_order_id: string;
  position: number;
  evidence: string;
}

interface WorkOrderDependencyRow {
  work_order_id: string;
  dependency_work_order_id: string;
}

interface WorkOrderCommentRow {
  id: string;
  work_order_id: string;
  author_id: string;
  body: string;
  kind: WorkOrder['comments'][number]['kind'];
  created_at: string;
}

interface WorkOrderAttachmentRow {
  id: string;
  work_order_id: string;
  name: string;
  url: string;
  uploaded_by: string;
  created_at: string;
}

interface WorkOrderAssignmentRow {
  id: string;
  work_order_id: string;
  profile_id: string;
  department_id: string;
  assigned_by: string;
  assigned_at: string;
}

interface DeliverableSubmissionRow {
  id: string;
  work_order_id: string;
  submitted_by: string;
  summary: string;
  evidence_links: string[];
  actual_hours: number | string;
  submitted_at: string;
  review_decision: DeliverableSubmission['reviewDecision'];
  reviewed_by: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
}

interface ActivityLogRow {
  id: string;
  profile_id: string;
  department_id: string;
  date: string;
  activity: string;
  project_id: string | null;
  work_order_id: string | null;
  hours_spent: number | string;
  outcome: string;
  evidence: string;
  challenges: string;
  next_action: string;
  is_deliverable_completed: boolean;
  created_at: string;
}

interface MeetingRow {
  id: string;
  title: string;
  type: Meeting['type'];
  date: string;
  start_time: string;
  duration_minutes: number;
  timezone: string;
  project_id: string | null;
  objective_id: string | null;
  recurring_rule: string | null;
  status: Meeting['status'];
  created_by: string;
  created_at: string;
}

interface MeetingObjectiveRow {
  meeting_id: string;
  position: number;
  objective: string;
}

interface MeetingAgendaRow {
  meeting_id: string;
  position: number;
  agenda_item: string;
}

interface MeetingAttachmentRow {
  meeting_id: string;
  position: number;
  attachment_name: string;
}

interface MeetingParticipantRow {
  meeting_id: string;
  profile_id: string;
  attendance: Meeting['participants'][number]['attendance'];
}

interface MeetingMinuteRow {
  id: string;
  meeting_id: string;
  prepared_by: string;
  discussion_notes: string;
  approved_at: string | null;
  updated_at: string;
}

interface MeetingMinuteDecisionRow {
  meeting_minute_id: string;
  position: number;
  decision: string;
}

interface MeetingActionRow {
  id: string;
  meeting_id: string;
  title: string;
  owner_id: string;
  due_date: string;
  status: MeetingAction['status'];
}

interface ContractRow {
  id: string;
  code: string;
  client_id: string;
  project_id: string;
  title: string;
  status: Contract['status'];
  value_amount: number | string;
  currency: Contract['currency'];
  recorded_fx_rate_to_usd: number | string | null;
  fx_rate_date: string | null;
  payment_schedule: string;
  is_recurring: boolean;
  signed_date: string | null;
  created_at: string;
}

interface InvoiceRow {
  id: string;
  number: string;
  contract_id: string;
  client_id: string;
  project_id: string;
  amount: number | string;
  currency: Invoice['currency'];
  recorded_fx_rate_to_usd: number | string | null;
  fx_rate_date: string | null;
  issue_date: string;
  due_date: string;
  status: Invoice['status'];
  description: string;
}

interface PaymentRow {
  id: string;
  invoice_id: string;
  client_id: string;
  project_id: string;
  amount: number | string;
  currency: Payment['currency'];
  recorded_fx_rate_to_usd: number | string | null;
  fx_rate_date: string | null;
  received_date: string;
  method: string;
  reference: string;
}

interface ExpenseRow {
  id: string;
  title: string;
  category: Expense['category'];
  department_id: string;
  project_id: string | null;
  amount: number | string;
  currency: Expense['currency'];
  recorded_fx_rate_to_usd: number | string | null;
  fx_rate_date: string | null;
  incurred_date: string;
  vendor: string;
  is_sensitive: boolean;
}

interface NotificationRow {
  id: string;
  recipient_profile_id: string | null;
  kind: NotificationItem['kind'];
  title: string;
  message: string;
  is_critical: boolean;
  link_section: NotificationItem['linkSection'];
  created_at: string;
}

interface NotificationReadRow {
  notification_id: string;
  profile_id: string;
}

interface ProfileRow {
  id: string;
  full_name: string;
  short_name: string;
  email: string;
  role_id: string;
  department_id: string;
  job_title: string;
  avatar_url: string;
  is_founding_member: boolean;
  active: boolean;
  created_at: string;
  roles: { key: RoleKey };
}

interface ObjectiveRow {
  id: string;
  parent_objective_id: string | null;
  title: string;
  description: string;
  horizon: Objective['horizon'];
  owner_id: string;
  department_id: string | null;
  target_date: string;
  measurement_criteria: string;
  status: Objective['status'];
  progress: number;
  created_at: string;
}

interface ObjectiveLinkedWorkOrderRow {
  objective_id: string;
  work_order_id: string;
}

interface ObjectiveMilestoneRow {
  id: string;
  objective_id: string;
  title: string;
  target_date: string;
  status: 'pending' | 'in_progress' | 'completed';
  progress: number;
}

interface DocumentRow {
  id: string;
  title: string;
  category: DocumentRecord['category'];
  file_name: string;
  file_format: DocumentRecord['fileFormat'];
  owner_id: string;
  department_id: string;
  project_id: string | null;
  approval_status: DocumentRecord['approvalStatus'];
  review_date: string;
  summary: string;
  created_at: string;
  updated_at: string;
}

interface DocumentVersionRow {
  document_id: string;
  version: string;
  date: string;
  updated_by: string;
  note: string;
}

async function resolve<T>(result: PromiseLike<QueryResult<T>>): Promise<T> {
  const { data, error } = await result;
  if (error) throw new Error(error.message);
  if (data === null) throw new Error('Supabase returned no data.');
  return data;
}

async function resolveSingle<T>(
  result: PromiseLike<QueryResult<unknown>>
): Promise<T> {
  const { data, error } = await result;
  if (error) throw new Error(error.message);
  if (!data || typeof data !== 'object') {
    throw new Error('Supabase returned no object.');
  }
  return data as T;
}

async function resolveMutation(result: PromiseLike<QueryResult<unknown>>): Promise<void> {
  const { error } = await result;
  if (error) throw new Error(error.message);
}

function asNumber(value: number | string | null): number | undefined {
  if (value === null) return undefined;
  return Number(value);
}

function mapClient(row: ClientRow): Client {
  return {
    id: row.id,
    name: row.name,
    sector: row.sector,
    country: row.country,
    contactName: row.contact_name,
    contactEmail: row.contact_email,
    status: row.status,
    estimatedOpportunityUsd: Number(row.estimated_opportunity_usd),
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    division: row.division,
    clientId: row.client_id ?? undefined,
    leadDepartmentId: row.lead_department_id,
    ownerId: row.owner_id,
    status: row.status,
    startDate: row.start_date,
    targetDate: row.target_date,
    summary: row.summary,
    budgetAmount: Number(row.budget_amount),
    budgetCurrency: row.budget_currency,
    recordedFxRateToUsd: asNumber(row.recorded_fx_rate_to_usd),
    progress: row.progress,
    isProductVenture: row.is_product_venture,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapWorkOrder(
  row: WorkOrderRow,
  acceptanceRows: WorkOrderAcceptanceRow[],
  evidenceRows: WorkOrderEvidenceRow[],
  dependencyRows: WorkOrderDependencyRow[],
  commentRows: WorkOrderCommentRow[],
  attachmentRows: WorkOrderAttachmentRow[],
  workOrderCodeById: Map<string, string>
): WorkOrder {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    projectId: row.project_id,
    departmentId: row.department_id,
    assigneeId: row.assignee_id,
    responsibilityOwnerId: row.responsibility_owner_id,
    reviewerId: row.reviewer_id,
    approverId: row.approver_id,
    createdBy: row.created_by,
    description: row.description,
    expectedDeliverable: row.expected_deliverable,
    priority: row.priority,
    complexity: row.complexity,
    estimatedHours: Number(row.estimated_hours),
    actualHours: Number(row.actual_hours),
    startDate: row.start_date,
    dueDate: row.due_date,
    dependencies: dependencyRows
      .filter((item) => item.work_order_id === row.id)
      .map((item) => workOrderCodeById.get(item.dependency_work_order_id))
      .filter((code): code is string => Boolean(code)),
    acceptanceCriteria: acceptanceRows
      .filter((item) => item.work_order_id === row.id)
      .sort((a, b) => a.position - b.position)
      .map((item) => item.criterion),
    status: row.status,
    approvalStatus: row.approval_status,
    completionEvidence: evidenceRows
      .filter((item) => item.work_order_id === row.id)
      .sort((a, b) => a.position - b.position)
      .map((item) => item.evidence),
    attachments: attachmentRows
      .filter((item) => item.work_order_id === row.id)
      .map((item) => ({
        id: item.id,
        name: item.name,
        url: item.url,
        uploadedBy: item.uploaded_by,
        createdAt: item.created_at,
      })),
    comments: commentRows
      .filter((item) => item.work_order_id === row.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((item) => ({
        id: item.id,
        authorId: item.author_id,
        body: item.body,
        kind: item.kind,
        createdAt: item.created_at,
      })),
    externalBlocker: row.external_blocker,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapActivity(row: ActivityLogRow): ActivityLog {
  return {
    id: row.id,
    profileId: row.profile_id,
    departmentId: row.department_id,
    date: row.date,
    activity: row.activity,
    projectId: row.project_id ?? undefined,
    workOrderId: row.work_order_id ?? undefined,
    hoursSpent: Number(row.hours_spent),
    outcome: row.outcome,
    evidence: row.evidence,
    challenges: row.challenges,
    nextAction: row.next_action,
    isDeliverableCompleted: row.is_deliverable_completed,
    createdAt: row.created_at,
  };
}

function mapMeeting(
  row: MeetingRow,
  objectiveRows: MeetingObjectiveRow[],
  agendaRows: MeetingAgendaRow[],
  attachmentRows: MeetingAttachmentRow[],
  participantRows: MeetingParticipantRow[]
): Meeting {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    date: row.date,
    startTime: row.start_time,
    durationMinutes: row.duration_minutes,
    timezone: row.timezone,
    projectId: row.project_id ?? undefined,
    objectiveId: row.objective_id ?? undefined,
    recurringRule: row.recurring_rule ?? undefined,
    objectives: objectiveRows
      .filter((item) => item.meeting_id === row.id)
      .sort((a, b) => a.position - b.position)
      .map((item) => item.objective),
    agenda: agendaRows
      .filter((item) => item.meeting_id === row.id)
      .sort((a, b) => a.position - b.position)
      .map((item) => item.agenda_item),
    participants: participantRows
      .filter((item) => item.meeting_id === row.id)
      .map((item) => ({ profileId: item.profile_id, attendance: item.attendance })),
    attachmentNames: attachmentRows
      .filter((item) => item.meeting_id === row.id)
      .sort((a, b) => a.position - b.position)
      .map((item) => item.attachment_name),
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function mapMeetingMinute(
  row: MeetingMinuteRow,
  decisionRows: MeetingMinuteDecisionRow[]
): MeetingMinute {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    preparedBy: row.prepared_by,
    discussionNotes: row.discussion_notes,
    decisionsMade: decisionRows
      .filter((item) => item.meeting_minute_id === row.id)
      .sort((a, b) => a.position - b.position)
      .map((item) => item.decision),
    approvedAt: row.approved_at ?? undefined,
    updatedAt: row.updated_at,
  };
}

function mapMeetingAction(row: MeetingActionRow): MeetingAction {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    title: row.title,
    ownerId: row.owner_id,
    dueDate: row.due_date,
    status: row.status,
  };
}

function mapContract(row: ContractRow): Contract {
  return {
    id: row.id,
    code: row.code,
    clientId: row.client_id,
    projectId: row.project_id,
    title: row.title,
    status: row.status,
    valueAmount: Number(row.value_amount),
    currency: row.currency,
    recordedFxRateToUsd: asNumber(row.recorded_fx_rate_to_usd),
    fxRateDate: row.fx_rate_date ?? undefined,
    paymentSchedule: row.payment_schedule,
    isRecurring: row.is_recurring,
    signedDate: row.signed_date ?? undefined,
    createdAt: row.created_at,
  };
}

function mapInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    number: row.number,
    contractId: row.contract_id,
    clientId: row.client_id,
    projectId: row.project_id,
    amount: Number(row.amount),
    currency: row.currency,
    recordedFxRateToUsd: asNumber(row.recorded_fx_rate_to_usd),
    fxRateDate: row.fx_rate_date ?? undefined,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    status: row.status,
    description: row.description,
  };
}

function mapPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    clientId: row.client_id,
    projectId: row.project_id,
    amount: Number(row.amount),
    currency: row.currency,
    recordedFxRateToUsd: asNumber(row.recorded_fx_rate_to_usd),
    fxRateDate: row.fx_rate_date ?? undefined,
    receivedDate: row.received_date,
    method: row.method,
    reference: row.reference,
  };
}

function mapExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    departmentId: row.department_id,
    projectId: row.project_id ?? undefined,
    amount: Number(row.amount),
    currency: row.currency,
    recordedFxRateToUsd: asNumber(row.recorded_fx_rate_to_usd),
    fxRateDate: row.fx_rate_date ?? undefined,
    incurredDate: row.incurred_date,
    vendor: row.vendor,
    isSensitive: row.is_sensitive,
  };
}

export async function loadSupabaseStore(): Promise<SFEDataStore> {
  const seed = createSeedData();
  const [
    clientRows,
    projectRows,
    workOrderRows,
    acceptanceRows,
    evidenceRows,
    dependencyRows,
    commentRows,
    attachmentRows,
    assignmentRows,
    submissionRows,
    activityRows,
    meetingRows,
    meetingObjectiveRows,
    meetingAgendaRows,
    meetingAttachmentRows,
    meetingParticipantRows,
    meetingMinuteRows,
    meetingMinuteDecisionRows,
    meetingActionRows,
    contractRows,
    invoiceRows,
    paymentRows,
    expenseRows,
    notificationRows,
    notificationReadRows,
    profileRows,
    objectiveRows,
    objectiveLinkedWorkOrderRows,
    objectiveMilestoneRows,
    documentRows,
    documentVersionRows,
  ] = await Promise.all([
    resolve(supabase.from('clients').select('*').order('created_at').returns<ClientRow[]>()),
    resolve(supabase.from('projects').select('*').order('created_at').returns<ProjectRow[]>()),
    resolve(supabase.from('work_orders').select('*').order('created_at').returns<WorkOrderRow[]>()),
    resolve(supabase.from('work_order_acceptance_criteria').select('*').returns<WorkOrderAcceptanceRow[]>()),
    resolve(supabase.from('work_order_completion_evidence').select('*').returns<WorkOrderEvidenceRow[]>()),
    resolve(supabase.from('work_order_dependencies').select('*').returns<WorkOrderDependencyRow[]>()),
    resolve(supabase.from('work_order_comments').select('*').order('created_at').returns<WorkOrderCommentRow[]>()),
    resolve(supabase.from('work_order_attachments').select('*').returns<WorkOrderAttachmentRow[]>()),
    resolve(supabase.from('work_order_assignments').select('*').returns<WorkOrderAssignmentRow[]>()),
    resolve(supabase.from('deliverable_submissions').select('*').returns<DeliverableSubmissionRow[]>()),
    resolve(supabase.from('activity_logs').select('*').order('date', { ascending: false }).returns<ActivityLogRow[]>()),
    resolve(supabase.from('meetings').select('*').order('date').returns<MeetingRow[]>()),
    resolve(supabase.from('meeting_objectives').select('*').returns<MeetingObjectiveRow[]>()),
    resolve(supabase.from('meeting_agenda_items').select('*').returns<MeetingAgendaRow[]>()),
    resolve(supabase.from('meeting_attachment_names').select('*').returns<MeetingAttachmentRow[]>()),
    resolve(supabase.from('meeting_participants').select('*').returns<MeetingParticipantRow[]>()),
    resolve(supabase.from('meeting_minutes').select('*').returns<MeetingMinuteRow[]>()),
    resolve(supabase.from('meeting_minute_decisions').select('*').returns<MeetingMinuteDecisionRow[]>()),
    resolve(supabase.from('meeting_actions').select('*').returns<MeetingActionRow[]>()),
    resolve(supabase.from('contracts').select('*').order('created_at').returns<ContractRow[]>()),
    resolve(supabase.from('invoices').select('*').order('issue_date').returns<InvoiceRow[]>()),
    resolve(supabase.from('payments').select('*').order('received_date').returns<PaymentRow[]>()),
    resolve(supabase.from('expenses').select('*').order('incurred_date').returns<ExpenseRow[]>()),
    resolve(supabase.from('notifications').select('*').order('created_at', { ascending: false }).returns<NotificationRow[]>()),
    resolve(supabase.from('notification_reads').select('notification_id, profile_id').returns<NotificationReadRow[]>()),
    resolve(supabase.from('profiles').select('*, roles(key)').order('created_at').returns<ProfileRow[]>()),
    resolve(supabase.from('objectives').select('*').order('created_at').returns<ObjectiveRow[]>()),
    resolve(supabase.from('objective_linked_work_orders').select('*').returns<ObjectiveLinkedWorkOrderRow[]>()),
    resolve(supabase.from('objective_milestones').select('*').order('target_date').returns<ObjectiveMilestoneRow[]>()),
    resolve(supabase.from('documents').select('*').order('created_at').returns<DocumentRow[]>()),
    resolve(supabase.from('document_versions').select('*').order('date').returns<DocumentVersionRow[]>()),
  ]);

  const workOrderCodeById = new Map(workOrderRows.map((row) => [row.id, row.code]));
  return {
    ...seed,
    clients: clientRows.map(mapClient),
    projects: projectRows.map(mapProject),
    workOrders: workOrderRows.map((row) =>
      mapWorkOrder(
        row,
        acceptanceRows,
        evidenceRows,
        dependencyRows,
        commentRows,
        attachmentRows,
        workOrderCodeById
      )
    ),
    workOrderAssignments: assignmentRows.map((row) => ({
      id: row.id,
      workOrderId: row.work_order_id,
      profileId: row.profile_id,
      departmentId: row.department_id,
      assignedBy: row.assigned_by,
      assignedAt: row.assigned_at,
    })),
    deliverableSubmissions: submissionRows.map((row) => ({
      id: row.id,
      workOrderId: row.work_order_id,
      submittedBy: row.submitted_by,
      summary: row.summary,
      evidenceLinks: row.evidence_links,
      actualHours: Number(row.actual_hours),
      submittedAt: row.submitted_at,
      reviewDecision: row.review_decision ?? undefined,
      reviewedBy: row.reviewed_by ?? undefined,
      reviewNotes: row.review_notes ?? undefined,
      reviewedAt: row.reviewed_at ?? undefined,
    })),
    activityLogs: activityRows.map(mapActivity),
    meetings: meetingRows.map((row) =>
      mapMeeting(
        row,
        meetingObjectiveRows,
        meetingAgendaRows,
        meetingAttachmentRows,
        meetingParticipantRows
      )
    ),
    meetingMinutes: meetingMinuteRows.map((row) =>
      mapMeetingMinute(row, meetingMinuteDecisionRows)
    ),
    meetingActions: meetingActionRows.map(mapMeetingAction),
    contracts: contractRows.map(mapContract),
    invoices: invoiceRows.map(mapInvoice),
    payments: paymentRows.map(mapPayment),
    expenses: expenseRows.map(mapExpense),
    profiles: profileRows.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      shortName: row.short_name,
      email: row.email,
      roleId: row.role_id,
      roleKey: row.roles.key,
      departmentId: row.department_id,
      jobTitle: row.job_title,
      avatarUrl: row.avatar_url,
      isFoundingMember: row.is_founding_member,
      active: row.active,
      createdAt: row.created_at,
    })),
    objectives: objectiveRows.map((row) => ({
      id: row.id,
      parentObjectiveId: row.parent_objective_id ?? undefined,
      title: row.title,
      description: row.description,
      horizon: row.horizon,
      ownerId: row.owner_id,
      departmentId: row.department_id ?? undefined,
      targetDate: row.target_date,
      measurementCriteria: row.measurement_criteria,
      status: row.status,
      progress: row.progress,
      linkedWorkOrderIds: objectiveLinkedWorkOrderRows
        .filter((link) => link.objective_id === row.id)
        .map((link) => link.work_order_id),
      createdAt: row.created_at,
    })),
    objectiveMilestones: objectiveMilestoneRows.map((row) => ({
      id: row.id,
      objectiveId: row.objective_id,
      title: row.title,
      targetDate: row.target_date,
      status: row.status,
      progress: row.progress,
    })),
    documents: documentRows.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      fileName: row.file_name,
      fileFormat: row.file_format,
      ownerId: row.owner_id,
      departmentId: row.department_id,
      projectId: row.project_id ?? undefined,
      approvalStatus: row.approval_status,
      reviewDate: row.review_date,
      summary: row.summary,
      versions: documentVersionRows
        .filter((version) => version.document_id === row.id)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((version) => ({
          version: version.version,
          date: version.date,
          updatedBy: version.updated_by,
          note: version.note,
        })),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    notifications: notificationRows.map((row) => ({
      id: row.id,
      recipientId: row.recipient_profile_id ?? 'all',
      kind: row.kind,
      title: row.title,
      message: row.message,
      isCritical: row.is_critical,
      readBy: notificationReadRows
        .filter((read) => read.notification_id === row.id)
        .map((read) => read.profile_id),
      linkSection: row.link_section,
      createdAt: row.created_at,
    })),
  };
}

export async function createProject(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) {
  const row = await resolveSingle<ProjectRow>(
    supabase
      .from('projects')
      .insert({
        code: project.code,
        title: project.title,
        division: project.division,
        client_id: project.clientId ?? null,
        lead_department_id: project.leadDepartmentId,
        owner_id: project.ownerId,
        status: project.status,
        start_date: project.startDate,
        target_date: project.targetDate,
        summary: project.summary,
        budget_amount: project.budgetAmount,
        budget_currency: project.budgetCurrency,
        recorded_fx_rate_to_usd: project.recordedFxRateToUsd ?? null,
        progress: project.progress,
        is_product_venture: project.isProductVenture,
      })
      .select('*')
      .single()
  );
  return mapProject(row);
}

export async function createWorkOrder(
  workOrder: Omit<WorkOrder, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'comments' | 'attachments'>
) {
  const row = await resolveSingle<WorkOrderRow>(
    supabase
      .from('work_orders')
      .insert({
        code: '',
        title: workOrder.title,
        project_id: workOrder.projectId,
        department_id: workOrder.departmentId,
        assignee_id: workOrder.assigneeId,
        responsibility_owner_id: workOrder.responsibilityOwnerId,
        reviewer_id: workOrder.reviewerId,
        approver_id: workOrder.approverId,
        created_by: workOrder.createdBy,
        description: workOrder.description,
        expected_deliverable: workOrder.expectedDeliverable,
        priority: workOrder.priority,
        complexity: workOrder.complexity,
        estimated_hours: workOrder.estimatedHours,
        actual_hours: workOrder.actualHours,
        start_date: workOrder.startDate,
        due_date: workOrder.dueDate,
        status: workOrder.status,
        approval_status: workOrder.approvalStatus,
        external_blocker: workOrder.externalBlocker,
      })
      .select('*')
      .single()
  );

  if (workOrder.acceptanceCriteria.length > 0) {
    await resolveMutation(
      supabase.from('work_order_acceptance_criteria').insert(
        workOrder.acceptanceCriteria.map((criterion, position) => ({
          work_order_id: row.id,
          position,
          criterion,
        }))
      )
    );
  }

  let dependencyRows: Array<{ id: string; code: string }> = [];
  if (workOrder.dependencies.length > 0) {
    dependencyRows = await resolve(
      supabase
        .from('work_orders')
        .select('id,code')
        .in('code', workOrder.dependencies)
        .returns<Array<{ id: string; code: string }>>()
    );
    await resolveMutation(
      supabase.from('work_order_dependencies').insert(
        dependencyRows.map((dependency) => ({
          work_order_id: row.id,
          dependency_work_order_id: dependency.id,
        }))
      )
    );
  }

  return mapWorkOrder(
    row,
    workOrder.acceptanceCriteria.map((criterion, position) => ({
      work_order_id: row.id,
      position,
      criterion,
    })),
    [],
    dependencyRows.map((dependency) => ({
      work_order_id: row.id,
      dependency_work_order_id: dependency.id,
    })),
    [],
    [],
    new Map([
      [row.id, row.code],
      ...dependencyRows.map((dependency) => [dependency.id, dependency.code] as const),
    ])
  );
}

export async function updateWorkOrder(id: string, patch: Partial<WorkOrder>) {
  const update: Record<string, unknown> = {};
  const fieldMap: Record<string, string> = {
    title: 'title',
    projectId: 'project_id',
    departmentId: 'department_id',
    assigneeId: 'assignee_id',
    responsibilityOwnerId: 'responsibility_owner_id',
    reviewerId: 'reviewer_id',
    approverId: 'approver_id',
    description: 'description',
    expectedDeliverable: 'expected_deliverable',
    priority: 'priority',
    complexity: 'complexity',
    estimatedHours: 'estimated_hours',
    actualHours: 'actual_hours',
    startDate: 'start_date',
    dueDate: 'due_date',
    status: 'status',
    approvalStatus: 'approval_status',
    externalBlocker: 'external_blocker',
  };
  for (const [key, column] of Object.entries(fieldMap)) {
    if (key in patch) update[column] = patch[key as keyof WorkOrder];
  }
  const row = await resolveSingle<WorkOrderRow>(
    supabase
      .from('work_orders')
      .update(update)
      .eq('id', id)
      .select('*')
      .single()
  );
  return row;
}

export async function addWorkOrderComment(
  workOrderId: string,
  authorId: string,
  body: string,
  kind: WorkOrder['comments'][number]['kind']
) {
  await resolveMutation(
    supabase.from('work_order_comments').insert({
      work_order_id: workOrderId,
      author_id: authorId,
      body,
      kind,
    })
  );
}

export async function submitWorkOrderEvidence(
  workOrderId: string,
  evidence: string,
  actualHours: number,
  note: string,
  authorId: string,
  position: number
) {
  await resolveMutation(
    supabase
      .from('work_orders')
      .update({
        status: 'under_review',
        approval_status: 'pending',
        actual_hours: actualHours,
      })
      .eq('id', workOrderId)
  );
  await resolveMutation(
    supabase.from('work_order_completion_evidence').insert({
      work_order_id: workOrderId,
      position,
      evidence,
    })
  );
  await resolveMutation(
    supabase.from('work_order_comments').insert({
      work_order_id: workOrderId,
      author_id: authorId,
      body: note,
      kind: 'status_change',
    })
  );
}

export async function deleteWorkOrder(id: string) {
  await resolveMutation(supabase.from('work_orders').delete().eq('id', id));
}

export async function createActivity(entry: Omit<ActivityLog, 'id' | 'createdAt'>) {
  const row = await resolveSingle<ActivityLogRow>(
    supabase
      .from('activity_logs')
      .insert({
        profile_id: entry.profileId,
        department_id: entry.departmentId,
        date: entry.date,
        activity: entry.activity,
        project_id: entry.projectId ?? null,
        work_order_id: entry.workOrderId ?? null,
        hours_spent: entry.hoursSpent,
        outcome: entry.outcome,
        evidence: entry.evidence,
        challenges: entry.challenges,
        next_action: entry.nextAction,
        is_deliverable_completed: entry.isDeliverableCompleted,
      })
      .select('*')
      .single()
  );
  return mapActivity(row);
}

export async function createMeeting(meeting: Omit<Meeting, 'id' | 'createdAt'>) {
  const row = await resolveSingle<MeetingRow>(
    supabase
      .from('meetings')
      .insert({
        title: meeting.title,
        type: meeting.type,
        date: meeting.date,
        start_time: meeting.startTime,
        duration_minutes: meeting.durationMinutes,
        timezone: meeting.timezone,
        project_id: meeting.projectId ?? null,
        objective_id: meeting.objectiveId ?? null,
        recurring_rule: meeting.recurringRule ?? null,
        status: meeting.status,
        created_by: meeting.createdBy,
      })
      .select('*')
      .single()
  );
  await resolveMutation(
    supabase.from('meeting_objectives').insert(
      meeting.objectives.map((objective, position) => ({
        meeting_id: row.id,
        position,
        objective,
      }))
    )
  );
  await resolveMutation(
    supabase.from('meeting_agenda_items').insert(
      meeting.agenda.map((agendaItem, position) => ({
        meeting_id: row.id,
        position,
        agenda_item: agendaItem,
      }))
    )
  );
  await resolveMutation(
    supabase.from('meeting_attachment_names').insert(
      meeting.attachmentNames.map((attachmentName, position) => ({
        meeting_id: row.id,
        position,
        attachment_name: attachmentName,
      }))
    )
  );
  await resolveMutation(
    supabase.from('meeting_participants').insert(
      meeting.participants.map((participant) => ({
        meeting_id: row.id,
        profile_id: participant.profileId,
        attendance: participant.attendance,
      }))
    )
  );
  return mapMeeting(
    row,
    meeting.objectives.map((objective, position) => ({
      meeting_id: row.id,
      position,
      objective,
    })),
    meeting.agenda.map((agendaItem, position) => ({
      meeting_id: row.id,
      position,
      agenda_item: agendaItem,
    })),
    meeting.attachmentNames.map((attachmentName, position) => ({
      meeting_id: row.id,
      position,
      attachment_name: attachmentName,
    })),
    meeting.participants.map((participant) => ({
      meeting_id: row.id,
      profile_id: participant.profileId,
      attendance: participant.attendance,
    }))
  );
}

export async function toggleMeetingActionStatus(id: string, status: MeetingAction['status']) {
  await resolveMutation(supabase.from('meeting_actions').update({ status }).eq('id', id));
}

export async function createPayment(payment: Omit<Payment, 'id'>) {
  const row = await resolveSingle<PaymentRow>(
    supabase
      .from('payments')
      .insert({
        invoice_id: payment.invoiceId,
        client_id: payment.clientId,
        project_id: payment.projectId,
        amount: payment.amount,
        currency: payment.currency,
        recorded_fx_rate_to_usd: payment.recordedFxRateToUsd ?? null,
        fx_rate_date: payment.fxRateDate ?? null,
        received_date: payment.receivedDate,
        method: payment.method,
        reference: payment.reference,
      })
      .select('*')
      .single()
  );
  await resolveMutation(
    supabase.from('invoices').update({ status: 'paid' }).eq('id', payment.invoiceId)
  );
  return mapPayment(row);
}

export async function createExpense(expense: Omit<Expense, 'id'>) {
  const row = await resolveSingle<ExpenseRow>(
    supabase
      .from('expenses')
      .insert({
        title: expense.title,
        category: expense.category,
        department_id: expense.departmentId,
        project_id: expense.projectId ?? null,
        amount: expense.amount,
        currency: expense.currency,
        recorded_fx_rate_to_usd: expense.recordedFxRateToUsd ?? null,
        fx_rate_date: expense.fxRateDate ?? null,
        incurred_date: expense.incurredDate,
        vendor: expense.vendor,
        is_sensitive: expense.isSensitive,
      })
      .select('*')
      .single()
  );
  return mapExpense(row);
}

export async function createInvoice(invoice: Omit<Invoice, 'id'>) {
  const row = await resolveSingle<InvoiceRow>(
    supabase
      .from('invoices')
      .insert({
        number: invoice.number,
        contract_id: invoice.contractId,
        client_id: invoice.clientId,
        project_id: invoice.projectId,
        amount: invoice.amount,
        currency: invoice.currency,
        recorded_fx_rate_to_usd: invoice.recordedFxRateToUsd ?? null,
        fx_rate_date: invoice.fxRateDate ?? null,
        issue_date: invoice.issueDate,
        due_date: invoice.dueDate,
        status: invoice.status,
        description: invoice.description,
      })
      .select('*')
      .single()
  );
  return mapInvoice(row);
}

export async function addNotification(
  recipientId: string,
  kind: SFEDataStore['notifications'][number]['kind'],
  title: string,
  message: string,
  linkSection: SFEDataStore['notifications'][number]['linkSection'],
  isCritical: boolean
) {
  const row = await resolveSingle<NotificationRow>(
    supabase.from('notifications').insert({
      recipient_profile_id: recipientId === 'all' ? null : recipientId,
      kind,
      title,
      message,
      is_critical: isCritical,
      link_section: linkSection,
    }).select('*').single()
  );
  return row;
}

export async function markNotificationsRead(
  notificationIds: string[],
  profileId: string
) {
  if (notificationIds.length === 0) return;
  await resolveMutation(
    supabase.from('notification_reads').upsert(
      notificationIds.map((notificationId) => ({
        notification_id: notificationId,
        profile_id: profileId,
      })),
      { onConflict: 'notification_id,profile_id' }
    )
  );
}
