begin;

alter table public.profiles disable trigger enforce_profiles_settings_permissions;

insert into public.profiles (
  id,
  full_name,
  short_name,
  email,
  role_id,
  department_id,
  job_title,
  avatar_url,
  is_founding_member,
  active
)
select
  u.id,
  case
    when lower(u.email) = 'blessingsmwiwa099@gmail.com' then 'Blessings Mwiwa'
    else 'Ian Lonner Mwamlima'
  end,
  case
    when lower(u.email) = 'blessingsmwiwa099@gmail.com' then 'Blessings'
    else 'Ian'
  end,
  lower(u.email),
  r.id,
  d.id,
  case
    when lower(u.email) = 'blessingsmwiwa099@gmail.com' then 'Acquisition Director'
    else 'Administration Director'
  end,
  case
    when lower(u.email) = 'blessingsmwiwa099@gmail.com'
      then '/src/assets/images/avatar_blessings_acquisition_1797832273314.jpg'
    else '/src/assets/images/avatar_ian_administration_1797832272728.jpg'
  end,
  true,
  true
from auth.users u
join public.roles r
  on r.key = case
    when lower(u.email) = 'blessingsmwiwa099@gmail.com' then 'acquisition_director'
    else 'administration_director'
  end
join public.departments d
  on d.code = case
    when lower(u.email) = 'blessingsmwiwa099@gmail.com' then 'ACQ'
    else 'ADMIN'
  end
where lower(u.email) in (
  'blessingsmwiwa099@gmail.com',
  'lonnermwamlima@gmail.com'
)
on conflict (id) do update set
  full_name = excluded.full_name,
  short_name = excluded.short_name,
  email = excluded.email,
  role_id = excluded.role_id,
  department_id = excluded.department_id,
  job_title = excluded.job_title,
  avatar_url = excluded.avatar_url,
  is_founding_member = excluded.is_founding_member,
  active = excluded.active,
  updated_at = now();

alter table public.profiles enable trigger enforce_profiles_settings_permissions;

commit;
