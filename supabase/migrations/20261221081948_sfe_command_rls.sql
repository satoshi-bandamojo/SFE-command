begin;

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid();
$$;

create or replace function public.can_manage_settings()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    where p.id = auth.uid()
      and r.can_manage_settings
  );
$$;

create or replace function public.can_publish_cross_department()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    where p.id = auth.uid()
      and r.can_publish_cross_department
  );
$$;

create or replace function public.can_approve_deliverables()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    where p.id = auth.uid()
      and r.can_approve_deliverables
  );
$$;

create or replace function public.can_view_all_finance()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    where p.id = auth.uid()
      and r.can_view_all_finance
  );
$$;

alter table public.roles enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.work_orders enable row level security;
alter table public.work_order_acceptance_criteria enable row level security;
alter table public.work_order_completion_evidence enable row level security;
alter table public.work_order_dependencies enable row level security;
alter table public.work_order_comments enable row level security;
alter table public.work_order_attachments enable row level security;
alter table public.work_order_assignments enable row level security;
alter table public.deliverable_submissions enable row level security;
alter table public.activity_logs enable row level security;
alter table public.performance_reviews enable row level security;
alter table public.performance_review_scores enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_objectives enable row level security;
alter table public.meeting_agenda_items enable row level security;
alter table public.meeting_attachment_names enable row level security;
alter table public.meeting_participants enable row level security;
alter table public.meeting_minutes enable row level security;
alter table public.meeting_minute_decisions enable row level security;
alter table public.meeting_actions enable row level security;
alter table public.objectives enable row level security;
alter table public.objective_milestones enable row level security;
alter table public.objective_linked_work_orders enable row level security;
alter table public.contracts enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.documents enable row level security;
alter table public.document_versions enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_reads enable row level security;
alter table public.company_decisions enable row level security;
alter table public.company_decision_approvers enable row level security;
alter table public.availability_blocks enable row level security;
alter table public.company_settings enable row level security;
alter table public.recurring_schedules enable row level security;
alter table public.performance_weights enable row level security;

create policy "roles_read_authenticated"
on public.roles for select to authenticated using (true);

create policy "roles_manage_settings"
on public.roles for all to authenticated
using (public.can_manage_settings())
with check (public.can_manage_settings());

create policy "departments_read_authenticated"
on public.departments for select to authenticated using (true);

create policy "departments_manage_settings"
on public.departments for all to authenticated
using (public.can_manage_settings())
with check (public.can_manage_settings());

create policy "profiles_read_authenticated"
on public.profiles for select to authenticated using (true);

create policy "profiles_update_own_or_manager"
on public.profiles for update to authenticated
using (id = public.current_profile_id() or public.can_manage_settings())
with check (id = public.current_profile_id() or public.can_manage_settings());

create policy "profiles_insert_manager"
on public.profiles for insert to authenticated
with check (public.can_manage_settings());

create policy "profiles_delete_manager"
on public.profiles for delete to authenticated
using (public.can_manage_settings());

create policy "clients_authenticated_all"
on public.clients for all to authenticated using (true) with check (true);

create policy "projects_authenticated_all"
on public.projects for all to authenticated using (true) with check (true);

create policy "work_orders_authenticated_read"
on public.work_orders for select to authenticated using (true);

create policy "work_orders_authenticated_insert"
on public.work_orders for insert to authenticated
with check (
  public.can_publish_cross_department()
  or department_id = (
    select p.department_id
    from public.profiles p
    where p.id = public.current_profile_id()
  )
);

create policy "work_orders_authenticated_update"
on public.work_orders for update to authenticated
using (true)
with check (true);

create policy "work_orders_delete_cross_department"
on public.work_orders for delete to authenticated
using (public.can_publish_cross_department());

create policy "work_order_acceptance_criteria_authenticated_all"
on public.work_order_acceptance_criteria for all to authenticated
using (true) with check (true);

create policy "work_order_completion_evidence_authenticated_all"
on public.work_order_completion_evidence for all to authenticated
using (true) with check (true);

create policy "work_order_dependencies_authenticated_all"
on public.work_order_dependencies for all to authenticated
using (true) with check (true);

create policy "work_order_comments_authenticated_all"
on public.work_order_comments for all to authenticated
using (true) with check (true);

create policy "work_order_attachments_authenticated_all"
on public.work_order_attachments for all to authenticated
using (true) with check (true);

create policy "work_order_assignments_authenticated_all"
on public.work_order_assignments for all to authenticated
using (true) with check (true);

create policy "deliverable_submissions_authenticated_all"
on public.deliverable_submissions for all to authenticated
using (true) with check (true);

create policy "activity_logs_authenticated_all"
on public.activity_logs for all to authenticated
using (true) with check (true);

create policy "performance_reviews_authenticated_all"
on public.performance_reviews for all to authenticated
using (true) with check (true);

create policy "performance_review_scores_authenticated_all"
on public.performance_review_scores for all to authenticated
using (true) with check (true);

create policy "meetings_authenticated_all"
on public.meetings for all to authenticated
using (true) with check (true);

create policy "meeting_objectives_authenticated_all"
on public.meeting_objectives for all to authenticated
using (true) with check (true);

create policy "meeting_agenda_items_authenticated_all"
on public.meeting_agenda_items for all to authenticated
using (true) with check (true);

create policy "meeting_attachment_names_authenticated_all"
on public.meeting_attachment_names for all to authenticated
using (true) with check (true);

create policy "meeting_participants_authenticated_all"
on public.meeting_participants for all to authenticated
using (true) with check (true);

create policy "meeting_minutes_authenticated_all"
on public.meeting_minutes for all to authenticated
using (true) with check (true);

create policy "meeting_minute_decisions_authenticated_all"
on public.meeting_minute_decisions for all to authenticated
using (true) with check (true);

create policy "meeting_actions_authenticated_all"
on public.meeting_actions for all to authenticated
using (true) with check (true);

create policy "objectives_authenticated_all"
on public.objectives for all to authenticated
using (true) with check (true);

create policy "objective_milestones_authenticated_all"
on public.objective_milestones for all to authenticated
using (true) with check (true);

create policy "objective_linked_work_orders_authenticated_all"
on public.objective_linked_work_orders for all to authenticated
using (true) with check (true);

create policy "contracts_authenticated_all"
on public.contracts for all to authenticated
using (true) with check (true);

create policy "invoices_authenticated_all"
on public.invoices for all to authenticated
using (true) with check (true);

create policy "payments_authenticated_all"
on public.payments for all to authenticated
using (true) with check (true);

create policy "expenses_authenticated_read"
on public.expenses for select to authenticated
using (
  (not is_sensitive and category <> 'compensation')
  or public.can_view_all_finance()
);

create policy "expenses_authenticated_insert"
on public.expenses for insert to authenticated
with check (
  (not is_sensitive and category <> 'compensation')
  or public.can_view_all_finance()
);

create policy "expenses_authenticated_update"
on public.expenses for update to authenticated
using (
  (not is_sensitive and category <> 'compensation')
  or public.can_view_all_finance()
)
with check (
  (not is_sensitive and category <> 'compensation')
  or public.can_view_all_finance()
);

create policy "expenses_authenticated_delete"
on public.expenses for delete to authenticated
using (public.can_manage_settings());

create policy "documents_authenticated_all"
on public.documents for all to authenticated
using (true) with check (true);

create policy "document_versions_authenticated_all"
on public.document_versions for all to authenticated
using (true) with check (true);

create policy "notifications_authenticated_read"
on public.notifications for select to authenticated
using (
  recipient_profile_id is null
  or recipient_profile_id = public.current_profile_id()
);

create policy "notifications_authenticated_insert"
on public.notifications for insert to authenticated
with check (true);

create policy "notification_reads_own"
on public.notification_reads for all to authenticated
using (profile_id = public.current_profile_id())
with check (profile_id = public.current_profile_id());

create policy "company_decisions_authenticated_read"
on public.company_decisions for select to authenticated using (true);

create policy "company_decisions_manage_settings"
on public.company_decisions for all to authenticated
using (public.can_manage_settings())
with check (public.can_manage_settings());

create policy "company_decision_approvers_authenticated_read"
on public.company_decision_approvers for select to authenticated using (true);

create policy "company_decision_approvers_manage_settings"
on public.company_decision_approvers for all to authenticated
using (public.can_manage_settings())
with check (public.can_manage_settings());

create policy "availability_blocks_authenticated_read"
on public.availability_blocks for select to authenticated using (true);

create policy "availability_blocks_own_write"
on public.availability_blocks for all to authenticated
using (
  profile_id = public.current_profile_id()
  or public.can_manage_settings()
)
with check (
  profile_id = public.current_profile_id()
  or public.can_manage_settings()
);

create policy "company_settings_authenticated_read"
on public.company_settings for select to authenticated using (true);

create policy "company_settings_manage"
on public.company_settings for all to authenticated
using (public.can_manage_settings())
with check (public.can_manage_settings());

create policy "recurring_schedules_authenticated_read"
on public.recurring_schedules for select to authenticated using (true);

create policy "recurring_schedules_manage"
on public.recurring_schedules for all to authenticated
using (public.can_manage_settings())
with check (public.can_manage_settings());

create policy "performance_weights_authenticated_read"
on public.performance_weights for select to authenticated using (true);

create policy "performance_weights_manage"
on public.performance_weights for all to authenticated
using (public.can_manage_settings())
with check (public.can_manage_settings());

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.current_profile_id() to authenticated;
grant execute on function public.can_manage_settings() to authenticated;
grant execute on function public.can_publish_cross_department() to authenticated;
grant execute on function public.can_approve_deliverables() to authenticated;
grant execute on function public.can_view_all_finance() to authenticated;

commit;
