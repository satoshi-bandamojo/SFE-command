begin;

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  invited_at,
  confirmation_token,
  confirmation_sent_at,
  recovery_token,
  recovery_sent_at,
  email_change_token_new,
  email_change,
  email_change_sent_at,
  last_sign_in_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  created_at,
  updated_at,
  phone,
  phone_confirmed_at,
  phone_change,
  phone_change_token,
  phone_change_sent_at,
  email_change_token_current,
  email_change_confirm_status,
  banned_until,
  reauthentication_token,
  reauthentication_sent_at,
  is_sso_user,
  deleted_at,
  is_anonymous
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'nickstanleychingaipe@gmail.com',
    null,
    now(),
    null,
    '',
    null,
    '',
    null,
    '',
    '',
    null,
    null,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Nick Stanley Chingaipe","short_name":"Nick"}'::jsonb,
    false,
    now(),
    now(),
    null,
    null,
    '',
    '',
    null,
    '',
    0,
    null,
    '',
    null,
    false,
    null,
    false
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'lonnermwamlima@gmail.com',
    null,
    now(),
    null,
    '',
    null,
    '',
    null,
    '',
    '',
    null,
    null,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Ian Lonner Mwamlima","short_name":"Ian"}'::jsonb,
    false,
    now(),
    now(),
    null,
    null,
    '',
    '',
    null,
    '',
    0,
    null,
    '',
    null,
    false,
    null,
    false
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000003',
    'authenticated',
    'authenticated',
    'blessingsmwiwa099@gmail.com',
    null,
    now(),
    null,
    '',
    null,
    '',
    null,
    '',
    '',
    null,
    null,
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Blessings Mwiwa","short_name":"Blessings"}'::jsonb,
    false,
    now(),
    now(),
    null,
    null,
    '',
    '',
    null,
    '',
    0,
    null,
    '',
    null,
    false,
    null,
    false
  )
on conflict (id) do update set
  email = excluded.email,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at,
  id
) values
  (
    'nickstanleychingaipe@gmail.com',
    '30000000-0000-4000-8000-000000000001',
    '{"sub":"30000000-0000-4000-8000-000000000001","email":"nickstanleychingaipe@gmail.com","email_verified":true,"phone_verified":false}'::jsonb,
    'email',
    null,
    now(),
    now(),
    '40000000-0000-4000-8000-000000000001'
  ),
  (
    'lonnermwamlima@gmail.com',
    '30000000-0000-4000-8000-000000000002',
    '{"sub":"30000000-0000-4000-8000-000000000002","email":"lonnermwamlima@gmail.com","email_verified":true,"phone_verified":false}'::jsonb,
    'email',
    null,
    now(),
    now(),
    '40000000-0000-4000-8000-000000000002'
  ),
  (
    'blessingsmwiwa099@gmail.com',
    '30000000-0000-4000-8000-000000000003',
    '{"sub":"30000000-0000-4000-8000-000000000003","email":"blessingsmwiwa099@gmail.com","email_verified":true,"phone_verified":false}'::jsonb,
    'email',
    null,
    now(),
    now(),
    '40000000-0000-4000-8000-000000000003'
  )
on conflict (provider_id, provider) do update set
  user_id = excluded.user_id,
  identity_data = excluded.identity_data,
  updated_at = now();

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
) values
  (
    '30000000-0000-4000-8000-000000000001',
    'Nick Stanley Chingaipe',
    'Nick',
    'nickstanleychingaipe@gmail.com',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'Technical Director & Systems Architect',
    '',
    true,
    true
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    'Ian Lonner Mwamlima',
    'Ian',
    'lonnermwamlima@gmail.com',
    '10000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000003',
    'Administration Director',
    '',
    true,
    true
  ),
  (
    '30000000-0000-4000-8000-000000000003',
    'Blessings Mwiwa',
    'Blessings',
    'blessingsmwiwa099@gmail.com',
    '10000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000002',
    'Acquisition Director',
    '',
    true,
    true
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

alter table public.departments disable trigger enforce_departments_settings_permissions;

update public.departments
set leader_profile_id = '30000000-0000-4000-8000-000000000001'
where code = 'TECH';

update public.departments
set leader_profile_id = '30000000-0000-4000-8000-000000000002'
where code = 'ADMIN';

update public.departments
set leader_profile_id = '30000000-0000-4000-8000-000000000003'
where code = 'ACQ';

alter table public.departments enable trigger enforce_departments_settings_permissions;

commit;
