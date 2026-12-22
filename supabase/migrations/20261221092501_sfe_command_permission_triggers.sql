begin;

create or replace function public.enforce_work_order_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_department_id uuid;
begin
  select department_id
  into profile_department_id
  from public.profiles
  where id = auth.uid();

  if tg_op = 'INSERT' then
    if not public.can_publish_cross_department()
      and new.department_id is distinct from profile_department_id then
      raise exception 'Cannot publish a work order outside your department';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.department_id is distinct from old.department_id
      and not public.can_publish_cross_department() then
      raise exception 'Cannot move a work order outside your department';
    end if;

    if new.approval_status is distinct from old.approval_status
      and new.approval_status in ('approved', 'revision_required')
      and not public.can_approve_deliverables() then
      raise exception 'Your role cannot approve or request revisions';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' and not public.can_publish_cross_department() then
    raise exception 'Your role cannot delete work orders';
  end if;
  return old;
end;
$$;

create trigger enforce_work_order_permissions
before insert or update or delete on public.work_orders
for each row execute function public.enforce_work_order_permissions();

create or replace function public.enforce_settings_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_settings() then
    raise exception 'Your role cannot manage system settings';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger enforce_roles_settings_permissions
before insert or update or delete on public.roles
for each row execute function public.enforce_settings_permissions();

create trigger enforce_departments_settings_permissions
before insert or update or delete on public.departments
for each row execute function public.enforce_settings_permissions();

create trigger enforce_profiles_settings_permissions
before insert or update or delete on public.profiles
for each row execute function public.enforce_settings_permissions();

create trigger enforce_company_settings_permissions
before insert or update or delete on public.company_settings
for each row execute function public.enforce_settings_permissions();

create trigger enforce_recurring_schedules_permissions
before insert or update or delete on public.recurring_schedules
for each row execute function public.enforce_settings_permissions();

create trigger enforce_performance_weights_permissions
before insert or update or delete on public.performance_weights
for each row execute function public.enforce_settings_permissions();

create or replace function public.enforce_sensitive_expense_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  record_is_sensitive boolean;
begin
  record_is_sensitive := case
    when tg_op = 'DELETE' then old.is_sensitive or old.category = 'compensation'
    else new.is_sensitive or new.category = 'compensation'
  end;

  if record_is_sensitive and not public.can_view_all_finance() then
    raise exception 'Your role cannot manage sensitive financial records';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger enforce_sensitive_expense_permissions
before insert or update or delete on public.expenses
for each row execute function public.enforce_sensitive_expense_permissions();

commit;
