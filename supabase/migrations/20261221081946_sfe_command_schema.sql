begin;

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key in (
    'technical_director',
    'acquisition_director',
    'administration_director',
    'staff'
  )),
  title text not null,
  description text not null,
  can_publish_cross_department boolean not null default false,
  can_approve_deliverables boolean not null default false,
  can_view_all_finance boolean not null default false,
  can_manage_settings boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  leader_profile_id uuid,
  summary text not null,
  responsibilities text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  short_name text not null,
  email text not null unique,
  role_id uuid not null references public.roles(id),
  department_id uuid not null references public.departments(id),
  job_title text not null,
  avatar_url text not null default '',
  is_founding_member boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.departments
  add constraint departments_leader_profile_id_fkey
  foreign key (leader_profile_id) references public.profiles(id)
  on delete set null;

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sector text not null,
  country text not null default 'Malawi',
  contact_name text not null default '',
  contact_email text not null default '',
  status text not null default 'prospect'
    check (status in ('prospect', 'active', 'retainer', 'inactive')),
  estimated_opportunity_usd numeric(14,2) not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  division text not null
    check (division in ('digital_solutions', 'products_innovation')),
  client_id uuid references public.clients(id) on delete set null,
  lead_department_id uuid not null references public.departments(id),
  owner_id uuid not null references public.profiles(id),
  status text not null
    check (status in ('pipeline', 'active', 'on_hold', 'completed', 'archived')),
  start_date date not null,
  target_date date not null,
  summary text not null,
  budget_amount numeric(14,2) not null default 0 check (budget_amount >= 0),
  budget_currency text not null default 'USD' check (budget_currency in ('USD', 'MWK')),
  recorded_fx_rate_to_usd numeric(14,4) check (
    recorded_fx_rate_to_usd is null or recorded_fx_rate_to_usd > 0
  ),
  progress integer not null default 0 check (progress between 0 and 100),
  is_product_venture boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  project_id uuid not null references public.projects(id) on delete restrict,
  department_id uuid not null references public.departments(id),
  assignee_id uuid not null references public.profiles(id),
  reviewer_id uuid not null references public.profiles(id),
  created_by uuid not null references public.profiles(id),
  description text not null,
  expected_deliverable text not null,
  priority text not null
    check (priority in ('critical', 'high', 'medium', 'low')),
  complexity text not null
    check (complexity in ('standard', 'moderate', 'high', 'critical')),
  estimated_hours numeric(10,2) not null default 0 check (estimated_hours >= 0),
  actual_hours numeric(10,2) not null default 0 check (actual_hours >= 0),
  start_date date not null,
  due_date date not null,
  status text not null default 'draft'
    check (status in (
      'draft',
      'assigned',
      'accepted',
      'in_progress',
      'under_review',
      'revision_required',
      'completed',
      'blocked',
      'cancelled'
    )),
  approval_status text not null default 'not_submitted'
    check (approval_status in ('pending', 'approved', 'revision_required', 'not_submitted')),
  external_blocker boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.work_order_acceptance_criteria (
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  position integer not null check (position >= 0),
  criterion text not null,
  primary key (work_order_id, position)
);

create table public.work_order_completion_evidence (
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  position integer not null check (position >= 0),
  evidence text not null,
  primary key (work_order_id, position)
);

create table public.work_order_dependencies (
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  dependency_work_order_id uuid not null references public.work_orders(id) on delete cascade,
  primary key (work_order_id, dependency_work_order_id),
  check (work_order_id <> dependency_work_order_id)
);

create table public.work_order_comments (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  body text not null,
  kind text not null
    check (kind in ('comment', 'revision_request', 'approval', 'status_change')),
  created_at timestamptz not null default now()
);

create table public.work_order_attachments (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  name text not null,
  url text not null,
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.work_order_assignments (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  profile_id uuid not null references public.profiles(id),
  department_id uuid not null references public.departments(id),
  assigned_by uuid not null references public.profiles(id),
  assigned_at timestamptz not null default now()
);

create table public.deliverable_submissions (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id),
  summary text not null,
  evidence_links text[] not null default '{}',
  actual_hours numeric(10,2) not null default 0 check (actual_hours >= 0),
  submitted_at timestamptz not null default now(),
  review_decision text check (review_decision in ('approved', 'revision_required')),
  reviewed_by uuid references public.profiles(id),
  review_notes text,
  reviewed_at timestamptz
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id),
  department_id uuid not null references public.departments(id),
  date date not null,
  activity text not null,
  project_id uuid references public.projects(id) on delete set null,
  work_order_id uuid references public.work_orders(id) on delete set null,
  hours_spent numeric(10,2) not null default 0 check (hours_spent >= 0),
  outcome text not null,
  evidence text not null,
  challenges text not null,
  next_action text not null,
  is_deliverable_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id),
  reviewer_id uuid not null references public.profiles(id),
  period text not null
    check (period in ('weekly', 'monthly', 'quarterly', 'annual')),
  period_label text not null,
  review_date date not null,
  self_summary text not null,
  reviewer_feedback text not null,
  strengths text not null,
  improvement_areas text not null,
  commercial_or_operational_value text not null,
  dependency_note text not null,
  challenge_note text,
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'reviewed', 'acknowledged', 'challenged')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.performance_review_scores (
  review_id uuid not null references public.performance_reviews(id) on delete cascade,
  dimension text not null check (dimension in (
    'workCompletion',
    'deliverableQuality',
    'timeliness',
    'ownership',
    'initiative',
    'collaboration',
    'objectiveContribution',
    'reportingConsistency'
  )),
  self_score numeric(3,2) not null check (self_score between 0 and 5),
  reviewer_score numeric(3,2) not null check (reviewer_score between 0 and 5),
  primary key (review_id, dimension)
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null check (type in (
    'executive',
    'weekly_planning',
    'weekly_performance',
    'monthly_management',
    'quarterly_strategy',
    'client',
    'department',
    'annual_review'
  )),
  date date not null,
  start_time time not null,
  duration_minutes integer not null check (duration_minutes > 0),
  timezone text not null,
  project_id uuid references public.projects(id) on delete set null,
  objective_id uuid,
  recurring_rule text,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'completed', 'cancelled')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meeting_objectives (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  position integer not null check (position >= 0),
  objective text not null,
  primary key (meeting_id, position)
);

create table public.meeting_agenda_items (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  position integer not null check (position >= 0),
  agenda_item text not null,
  primary key (meeting_id, position)
);

create table public.meeting_attachment_names (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  position integer not null check (position >= 0),
  attachment_name text not null,
  primary key (meeting_id, position)
);

create table public.meeting_participants (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  profile_id uuid not null references public.profiles(id),
  attendance text not null default 'invited'
    check (attendance in ('invited', 'confirmed', 'attended', 'absent')),
  primary key (meeting_id, profile_id)
);

create table public.meeting_minutes (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null unique references public.meetings(id) on delete cascade,
  prepared_by uuid not null references public.profiles(id),
  discussion_notes text not null,
  approved_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.meeting_minute_decisions (
  meeting_minute_id uuid not null references public.meeting_minutes(id) on delete cascade,
  position integer not null check (position >= 0),
  decision text not null,
  primary key (meeting_minute_id, position)
);

create table public.meeting_actions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  title text not null,
  owner_id uuid not null references public.profiles(id),
  due_date date not null,
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'done'))
);

create table public.objectives (
  id uuid primary key default gen_random_uuid(),
  parent_objective_id uuid references public.objectives(id) on delete set null,
  title text not null,
  description text not null,
  horizon text not null
    check (horizon in ('annual', 'quarterly', 'monthly', 'weekly')),
  owner_id uuid not null references public.profiles(id),
  department_id uuid references public.departments(id),
  target_date date not null,
  measurement_criteria text not null,
  status text not null default 'on_track'
    check (status in ('on_track', 'at_risk', 'behind', 'completed')),
  progress integer not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.objective_milestones (
  id uuid primary key default gen_random_uuid(),
  objective_id uuid not null references public.objectives(id) on delete cascade,
  title text not null,
  target_date date not null,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed')),
  progress integer not null default 0 check (progress between 0 and 100)
);

create table public.objective_linked_work_orders (
  objective_id uuid not null references public.objectives(id) on delete cascade,
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  primary key (objective_id, work_order_id)
);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  client_id uuid not null references public.clients(id),
  project_id uuid not null references public.projects(id),
  title text not null,
  status text not null
    check (status in ('opportunity', 'proposal_sent', 'signed', 'completed', 'lost')),
  value_amount numeric(14,2) not null default 0 check (value_amount >= 0),
  currency text not null default 'USD' check (currency in ('USD', 'MWK')),
  recorded_fx_rate_to_usd numeric(14,4) check (
    recorded_fx_rate_to_usd is null or recorded_fx_rate_to_usd > 0
  ),
  fx_rate_date date,
  payment_schedule text not null,
  is_recurring boolean not null default false,
  signed_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  contract_id uuid not null references public.contracts(id),
  client_id uuid not null references public.clients(id),
  project_id uuid not null references public.projects(id),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  currency text not null default 'USD' check (currency in ('USD', 'MWK')),
  recorded_fx_rate_to_usd numeric(14,4) check (
    recorded_fx_rate_to_usd is null or recorded_fx_rate_to_usd > 0
  ),
  fx_rate_date date,
  issue_date date not null,
  due_date date not null,
  status text not null default 'draft'
    check (status in ('draft', 'issued', 'partially_paid', 'paid', 'overdue')),
  description text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id),
  client_id uuid not null references public.clients(id),
  project_id uuid not null references public.projects(id),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  currency text not null default 'USD' check (currency in ('USD', 'MWK')),
  recorded_fx_rate_to_usd numeric(14,4) check (
    recorded_fx_rate_to_usd is null or recorded_fx_rate_to_usd > 0
  ),
  fx_rate_date date,
  received_date date not null,
  method text not null,
  reference text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in (
    'infrastructure',
    'operations',
    'legal_admin',
    'sales',
    'equipment',
    'compensation'
  )),
  department_id uuid not null references public.departments(id),
  project_id uuid references public.projects(id) on delete set null,
  amount numeric(14,2) not null default 0 check (amount >= 0),
  currency text not null default 'USD' check (currency in ('USD', 'MWK')),
  recorded_fx_rate_to_usd numeric(14,4) check (
    recorded_fx_rate_to_usd is null or recorded_fx_rate_to_usd > 0
  ),
  fx_rate_date date,
  incurred_date date not null,
  vendor text not null,
  is_sensitive boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in (
    'company_policy',
    'company_agreement',
    'client_contract',
    'project_brief',
    'user_manual',
    'terms_of_use',
    'privacy_policy',
    'technical_doc',
    'research',
    'meeting_minutes',
    'financial_record',
    'proposal',
    'template',
    'handover'
  )),
  file_name text not null,
  file_format text not null check (file_format in ('PDF', 'DOCX', 'XLSX', 'MD', 'FIG', 'LINK')),
  owner_id uuid not null references public.profiles(id),
  department_id uuid not null references public.departments(id),
  project_id uuid references public.projects(id) on delete set null,
  approval_status text not null default 'draft'
    check (approval_status in ('draft', 'under_review', 'approved', 'archived')),
  review_date date not null,
  summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version text not null,
  date date not null,
  updated_by uuid not null references public.profiles(id),
  note text not null,
  unique (document_id, version)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_profile_id uuid references public.profiles(id) on delete cascade,
  kind text not null check (kind in (
    'assignment',
    'deadline',
    'overdue',
    'review_needed',
    'revision',
    'meeting',
    'report_reminder',
    'approved',
    'announcement'
  )),
  title text not null,
  message text not null,
  is_critical boolean not null default false,
  link_section text not null check (link_section in (
    'overview',
    'projects',
    'work-orders',
    'departments',
    'performance',
    'reports',
    'meetings',
    'calendar',
    'finance',
    'documents',
    'objectives',
    'settings'
  )),
  created_at timestamptz not null default now()
);

create table public.notification_reads (
  notification_id uuid not null references public.notifications(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notification_id, profile_id)
);

create table public.company_decisions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  summary text not null,
  category text not null check (category in (
    'governance',
    'financial',
    'compensation',
    'operations',
    'product'
  )),
  decision_date date not null,
  meeting_id uuid references public.meetings(id) on delete set null,
  rationale text not null,
  effective_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_decision_approvers (
  decision_id uuid not null references public.company_decisions(id) on delete cascade,
  profile_id uuid not null references public.profiles(id),
  primary key (decision_id, profile_id)
);

create table public.availability_blocks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  label text not null,
  type text not null check (type in ('available', 'focus', 'client_visit', 'unavailable')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_settings (
  id boolean primary key default true check (id),
  company_name text not null,
  operating_year integer not null,
  timezone text not null,
  annual_target_usd numeric(14,2) not null default 0 check (annual_target_usd >= 0),
  target_deadline_date date not null,
  target_measurement_basis text not null default 'collected'
    check (target_measurement_basis in ('collected', 'invoiced', 'contracted')),
  default_display_currency text not null default 'USD'
    check (default_display_currency in ('USD', 'MWK')),
  reference_fx_rate_note text not null,
  equal_compensation_policy_note text not null,
  reporting_reminders boolean not null default true,
  meeting_reminders boolean not null default true,
  announcements boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recurring_schedules (
  id uuid primary key default gen_random_uuid(),
  settings_id boolean not null default true references public.company_settings(id) on delete cascade,
  cadence text not null,
  title text not null,
  type text not null check (type in (
    'executive',
    'weekly_planning',
    'weekly_performance',
    'monthly_management',
    'quarterly_strategy',
    'client',
    'department',
    'annual_review'
  )),
  default_time time not null
);

create table public.performance_weights (
  settings_id boolean not null default true references public.company_settings(id) on delete cascade,
  dimension text not null check (dimension in (
    'workCompletion',
    'deliverableQuality',
    'timeliness',
    'ownership',
    'initiative',
    'collaboration',
    'objectiveContribution',
    'reportingConsistency'
  )),
  label text not null,
  description text not null,
  weight_percent numeric(5,2) not null default 0
    check (weight_percent between 0 and 100),
  primary key (settings_id, dimension)
);

alter table public.meetings
  add constraint meetings_objective_id_fkey
  foreign key (objective_id) references public.objectives(id)
  on delete set null;

create trigger roles_set_updated_at
before update on public.roles
for each row execute function public.set_updated_at();

create trigger departments_set_updated_at
before update on public.departments
for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_updated_at();

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

create trigger work_orders_set_updated_at
before update on public.work_orders
for each row execute function public.set_updated_at();

create trigger performance_reviews_set_updated_at
before update on public.performance_reviews
for each row execute function public.set_updated_at();

create trigger meetings_set_updated_at
before update on public.meetings
for each row execute function public.set_updated_at();

create trigger meeting_minutes_set_updated_at
before update on public.meeting_minutes
for each row execute function public.set_updated_at();

create trigger objectives_set_updated_at
before update on public.objectives
for each row execute function public.set_updated_at();

create trigger contracts_set_updated_at
before update on public.contracts
for each row execute function public.set_updated_at();

create trigger invoices_set_updated_at
before update on public.invoices
for each row execute function public.set_updated_at();

create trigger payments_set_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

create trigger expenses_set_updated_at
before update on public.expenses
for each row execute function public.set_updated_at();

create trigger documents_set_updated_at
before update on public.documents
for each row execute function public.set_updated_at();

create trigger company_decisions_set_updated_at
before update on public.company_decisions
for each row execute function public.set_updated_at();

create trigger availability_blocks_set_updated_at
before update on public.availability_blocks
for each row execute function public.set_updated_at();

create trigger company_settings_set_updated_at
before update on public.company_settings
for each row execute function public.set_updated_at();

commit;
