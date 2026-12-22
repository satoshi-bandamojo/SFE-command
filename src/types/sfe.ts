export type NavSection =
  | 'overview'
  | 'projects'
  | 'work-orders'
  | 'departments'
  | 'performance'
  | 'reports'
  | 'meetings'
  | 'calendar'
  | 'finance'
  | 'documents'
  | 'objectives'
  | 'settings';

export type CurrencyCode = 'USD' | 'MWK';

export type DivisionType = 'digital_solutions' | 'products_innovation';

export type RoleKey = 'technical_director' | 'acquisition_director' | 'administration_director' | 'staff';

export type TargetMeasurementBasis = 'collected' | 'invoiced' | 'contracted';

export type WorkOrderStatus =
  | 'draft'
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'under_review'
  | 'revision_required'
  | 'completed'
  | 'blocked'
  | 'cancelled';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';

export type ProjectStatus = 'pipeline' | 'active' | 'on_hold' | 'completed' | 'archived';

export type PerformancePeriod = 'weekly' | 'monthly' | 'quarterly' | 'annual';

export type MeetingType =
  | 'executive'
  | 'weekly_planning'
  | 'weekly_performance'
  | 'monthly_management'
  | 'quarterly_strategy'
  | 'client'
  | 'department'
  | 'annual_review';

export type DocumentCategory =
  | 'company_policy'
  | 'company_agreement'
  | 'client_contract'
  | 'project_brief'
  | 'user_manual'
  | 'terms_of_use'
  | 'privacy_policy'
  | 'technical_doc'
  | 'research'
  | 'meeting_minutes'
  | 'financial_record'
  | 'proposal'
  | 'template'
  | 'handover';

export interface Role {
  id: string;
  key: RoleKey;
  title: string;
  description: string;
  canPublishCrossDepartment: boolean;
  canApproveDeliverables: boolean;
  canViewAllFinance: boolean;
  canManageSettings: boolean;
  notes?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  leaderProfileId: string;
  summary: string;
  responsibilities: string[];
  createdAt: string;
}

export interface Profile {
  id: string;
  fullName: string;
  shortName: string;
  email: string;
  roleId: string;
  roleKey: RoleKey;
  departmentId: string;
  jobTitle: string;
  avatarUrl: string;
  isFoundingMember: boolean;
  active: boolean;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  sector: string;
  country: string;
  contactName: string;
  contactEmail: string;
  status: 'prospect' | 'active' | 'retainer' | 'inactive';
  estimatedOpportunityUsd: number;
  notes: string;
  createdAt: string;
}

export interface Project {
  id: string;
  code: string;
  title: string;
  division: DivisionType;
  clientId?: string;
  leadDepartmentId: string;
  ownerId: string;
  status: ProjectStatus;
  startDate: string | null;
  targetDate: string | null;
  summary: string;
  budgetAmount: number;
  budgetCurrency: CurrencyCode;
  recordedFxRateToUsd?: number;
  progress: number;
  isProductVenture: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkOrderComment {
  id: string;
  authorId: string;
  body: string;
  kind: 'comment' | 'revision_request' | 'approval' | 'status_change';
  createdAt: string;
}

export interface WorkOrderAttachment {
  id: string;
  name: string;
  url: string;
  uploadedBy: string;
  createdAt: string;
}

export interface DeliverableSubmission {
  id: string;
  workOrderId: string;
  submittedBy: string;
  summary: string;
  evidenceLinks: string[];
  actualHours: number;
  submittedAt: string;
  reviewDecision?: 'approved' | 'revision_required';
  reviewedBy?: string;
  reviewNotes?: string;
  reviewedAt?: string;
}

export interface WorkOrderAssignment {
  id: string;
  workOrderId: string;
  profileId: string;
  departmentId: string;
  assignedBy: string;
  assignedAt: string;
}

export interface WorkOrder {
  id: string;
  code: string;
  title: string;
  projectId: string;
  departmentId: string;
  assigneeId: string;
  responsibilityOwnerId: string;
  reviewerId: string;
  approverId: string;
  createdBy: string;
  description: string;
  expectedDeliverable: string;
  priority: PriorityLevel;
  complexity: 'standard' | 'moderate' | 'high' | 'critical';
  estimatedHours: number;
  actualHours: number;
  startDate: string;
  dueDate: string;
  dependencies: string[];
  acceptanceCriteria: string[];
  status: WorkOrderStatus;
  approvalStatus: 'pending' | 'approved' | 'revision_required' | 'not_submitted';
  completionEvidence: string[];
  attachments: WorkOrderAttachment[];
  comments: WorkOrderComment[];
  externalBlocker: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  profileId: string;
  departmentId: string;
  date: string;
  activity: string;
  projectId?: string;
  workOrderId?: string;
  hoursSpent: number;
  outcome: string;
  evidence: string;
  challenges: string;
  nextAction: string;
  isDeliverableCompleted: boolean;
  createdAt: string;
}

export type PerformanceDimensionKey =
  | 'workCompletion'
  | 'deliverableQuality'
  | 'timeliness'
  | 'ownership'
  | 'initiative'
  | 'collaboration'
  | 'objectiveContribution'
  | 'reportingConsistency';

export interface PerformanceMetricConfig {
  key: PerformanceDimensionKey;
  label: string;
  description: string;
  weightPercent: number;
}

export interface PerformanceReview {
  id: string;
  profileId: string;
  reviewerId: string;
  period: PerformancePeriod;
  periodLabel: string;
  reviewDate: string;
  selfScores: Record<PerformanceDimensionKey, number>;
  reviewerScores: Record<PerformanceDimensionKey, number>;
  selfSummary: string;
  reviewerFeedback: string;
  strengths: string;
  improvementAreas: string;
  commercialOrOperationalValue: string;
  dependencyNote: string;
  challengeNote?: string;
  status: 'draft' | 'submitted' | 'reviewed' | 'acknowledged' | 'challenged';
  createdAt: string;
  updatedAt: string;
}

export interface MeetingParticipant {
  profileId: string;
  attendance: 'invited' | 'confirmed' | 'attended' | 'absent';
}

export interface MeetingMinute {
  id: string;
  meetingId: string;
  preparedBy: string;
  discussionNotes: string;
  decisionsMade: string[];
  approvedAt?: string;
  updatedAt: string;
}

export interface MeetingAction {
  id: string;
  meetingId: string;
  title: string;
  ownerId: string;
  dueDate: string;
  status: 'open' | 'in_progress' | 'done';
}

export interface Meeting {
  id: string;
  title: string;
  type: MeetingType;
  date: string;
  startTime: string;
  durationMinutes: number;
  timezone: string;
  projectId?: string;
  objectiveId?: string;
  recurringRule?: string;
  objectives: string[];
  agenda: string[];
  participants: MeetingParticipant[];
  attachmentNames: string[];
  status: 'scheduled' | 'completed' | 'cancelled';
  createdBy: string;
  createdAt: string;
}

export interface ObjectiveMilestone {
  id: string;
  objectiveId: string;
  title: string;
  targetDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  progress: number;
}

export interface Objective {
  id: string;
  parentObjectiveId?: string;
  title: string;
  description: string;
  horizon: 'annual' | 'quarterly' | 'monthly' | 'weekly';
  ownerId: string;
  departmentId?: string;
  targetDate: string;
  measurementCriteria: string;
  status: 'on_track' | 'at_risk' | 'behind' | 'completed';
  progress: number;
  linkedWorkOrderIds: string[];
  createdAt: string;
}

export interface Contract {
  id: string;
  code: string;
  clientId: string;
  projectId: string;
  title: string;
  status: 'opportunity' | 'proposal_sent' | 'signed' | 'completed' | 'lost';
  valueAmount: number;
  currency: CurrencyCode;
  recordedFxRateToUsd?: number;
  fxRateDate?: string;
  paymentSchedule: string;
  isRecurring: boolean;
  signedDate?: string;
  createdAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  contractId: string;
  clientId: string;
  projectId: string;
  amount: number;
  currency: CurrencyCode;
  recordedFxRateToUsd?: number;
  fxRateDate?: string;
  issueDate: string;
  dueDate: string;
  status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue';
  description: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  clientId: string;
  projectId: string;
  amount: number;
  currency: CurrencyCode;
  recordedFxRateToUsd?: number;
  fxRateDate?: string;
  receivedDate: string;
  method: string;
  reference: string;
}

export interface Expense {
  id: string;
  title: string;
  category: 'infrastructure' | 'operations' | 'legal_admin' | 'sales' | 'equipment' | 'compensation';
  departmentId: string;
  projectId?: string;
  amount: number;
  currency: CurrencyCode;
  recordedFxRateToUsd?: number;
  fxRateDate?: string;
  incurredDate: string;
  vendor: string;
  isSensitive: boolean;
}

export interface DocumentVersion {
  version: string;
  date: string;
  updatedBy: string;
  note: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  fileName: string;
  fileFormat: 'PDF' | 'DOCX' | 'XLSX' | 'MD' | 'FIG' | 'LINK';
  ownerId: string;
  departmentId: string;
  projectId?: string;
  approvalStatus: 'draft' | 'under_review' | 'approved' | 'archived';
  reviewDate: string;
  summary: string;
  versions: DocumentVersion[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string; // 'all' or profile id
  kind:
    | 'assignment'
    | 'deadline'
    | 'overdue'
    | 'review_needed'
    | 'revision'
    | 'meeting'
    | 'report_reminder'
    | 'approved'
    | 'announcement';
  title: string;
  message: string;
  isCritical: boolean;
  readBy: string[];
  linkSection: NavSection;
  createdAt: string;
}

export interface CompanyDecision {
  id: string;
  code: string;
  title: string;
  summary: string;
  category: 'governance' | 'financial' | 'compensation' | 'operations' | 'product';
  approvedByIds: string[];
  decisionDate: string;
  meetingId?: string;
  rationale: string;
  effectiveDate: string;
}

export interface AvailabilityBlock {
  id: string;
  profileId: string;
  date: string;
  label: string;
  type: 'available' | 'focus' | 'client_visit' | 'unavailable';
}

export interface CompanySettings {
  companyName: string;
  operatingYear: number;
  timezone: string;
  annualTargetUsd: number;
  targetDeadlineDate: string;
  targetMeasurementBasis: TargetMeasurementBasis;
  defaultDisplayCurrency: CurrencyCode;
  referenceFxRateNote: string;
  equalCompensationPolicyNote: string;
  notificationPrefs: {
    reportingReminders: boolean;
    meetingReminders: boolean;
    announcements: boolean;
  };
  recurringSchedule: Array<{
    id: string;
    cadence: string;
    title: string;
    type: MeetingType;
    defaultTime: string;
  }>;
  performanceWeights: PerformanceMetricConfig[];
}

export interface SFEDataStore {
  version: number;
  isDemoData: boolean;
  roles: Role[];
  departments: Department[];
  profiles: Profile[];
  clients: Client[];
  projects: Project[];
  workOrders: WorkOrder[];
  workOrderAssignments: WorkOrderAssignment[];
  deliverableSubmissions: DeliverableSubmission[];
  activityLogs: ActivityLog[];
  performanceReviews: PerformanceReview[];
  meetings: Meeting[];
  meetingMinutes: MeetingMinute[];
  meetingActions: MeetingAction[];
  objectives: Objective[];
  objectiveMilestones: ObjectiveMilestone[];
  contracts: Contract[];
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  documents: DocumentRecord[];
  notifications: NotificationItem[];
  companyDecisions: CompanyDecision[];
  availabilityBlocks: AvailabilityBlock[];
  settings: CompanySettings;
}
