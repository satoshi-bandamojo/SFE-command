begin;

create table public.allowed_auth_emails (
  email text primary key check (email = lower(email)),
  full_name text not null,
  short_name text not null,
  role_key text not null references public.roles(key),
  department_code text not null references public.departments(code),
  job_title text not null,
  created_at timestamptz not null default now()
);

alter table public.allowed_auth_emails enable row level security;
revoke all on public.allowed_auth_emails from anon, authenticated;

create or replace function public.enforce_allowed_auth_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.allowed_auth_emails
    where email = lower(new.email)
  ) then
    raise exception 'Email is not authorized for SFE Command';
  end if;
  return new;
end;
$$;

create trigger enforce_allowed_auth_email
before insert on auth.users
for each row execute function public.enforce_allowed_auth_email();

insert into public.roles (
  id,
  key,
  title,
  description,
  can_publish_cross_department,
  can_approve_deliverables,
  can_view_all_finance,
  can_manage_settings,
  notes
) values
  (
    '10000000-0000-4000-8000-000000000001',
    'technical_director',
    'Technical Director',
    'Overall technical leadership, cross-department work order allocation, deliverable approval, and executive operational visibility.',
    true,
    true,
    true,
    true,
    'Application role grants operational access only; not legal board-director status or equity ownership.'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'acquisition_director',
    'Acquisition Director',
    'Commercial department leadership covering client acquisition, proposals, partnerships, sales pipeline, and revenue reporting.',
    false,
    false,
    true,
    false,
    'Application role grants operational access only; not legal board-director status or equity ownership.'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'administration_director',
    'Administration Director',
    'Administrative department leadership covering documentation standards, project briefs, compliance drafts, minutes, QA coordination, and handovers.',
    false,
    false,
    true,
    false,
    'Application role grants operational access only; not legal board-director status or equity ownership.'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'staff',
    'Team Member',
    'Department contributor access for assigned work orders, daily activities, and shared documentation.',
    false,
    false,
    false,
    false,
    null
  )
on conflict (id) do update set
  key = excluded.key,
  title = excluded.title,
  description = excluded.description,
  can_publish_cross_department = excluded.can_publish_cross_department,
  can_approve_deliverables = excluded.can_approve_deliverables,
  can_view_all_finance = excluded.can_view_all_finance,
  can_manage_settings = excluded.can_manage_settings,
  notes = excluded.notes;

insert into public.departments (
  id,
  code,
  name,
  leader_profile_id,
  summary,
  responsibilities
) values
  (
    '20000000-0000-4000-8000-000000000001',
    'TECH',
    'Technical Department',
    null,
    'Leads software architecture, platform engineering, infrastructure, technical QA, estimation, and proprietary product builds.',
    array[
      'Software architecture & database design',
      'Frontend and backend development',
      'System integrations & deployment',
      'Technical research & product development',
      'Technical QA & estimation',
      'Technical documentation review'
    ]
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'ACQ',
    'Acquisition Department',
    null,
    'Drives measurable client acquisition, commercial partnerships, proposal follow-ups, client communication, and recurring revenue growth.',
    array[
      'Prospect research & lead generation',
      'Client acquisition & relationship management',
      'Partnership & business development',
      'Proposals & commercial negotiations',
      'Sales pipeline & revenue reporting'
    ]
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'ADMIN',
    'Administration Department',
    null,
    'Ensures documentation discipline, client document analysis, project briefs, policy drafts, minutes, QA checklists, and complete handovers.',
    array[
      'Research & client PDF/document analysis',
      'Project briefs, user manuals & handover packs',
      'Terms of use & privacy policy drafting',
      'Company records & meeting minutes',
      'QA coordination & administrative tracking'
    ]
  )
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  summary = excluded.summary,
  responsibilities = excluded.responsibilities;

insert into public.allowed_auth_emails (
  email,
  full_name,
  short_name,
  role_key,
  department_code,
  job_title
) values
  (
    'nickstanleychingaipe@gmail.com',
    'Nick Stanley Chingaipe',
    'Nick',
    'technical_director',
    'TECH',
    'Technical Director & Systems Architect'
  ),
  (
    'lonnermwamlima@gmail.com',
    'Ian Lonner Mwamlima',
    'Ian',
    'administration_director',
    'ADMIN',
    'Administration Director'
  ),
  (
    'blessingsmwiwa099@gmail.com',
    'Blessings Mwiwa',
    'Blessings',
    'acquisition_director',
    'ACQ',
    'Acquisition Director'
  )
on conflict (email) do update set
  full_name = excluded.full_name,
  short_name = excluded.short_name,
  role_key = excluded.role_key,
  department_code = excluded.department_code,
  job_title = excluded.job_title;

commit;
