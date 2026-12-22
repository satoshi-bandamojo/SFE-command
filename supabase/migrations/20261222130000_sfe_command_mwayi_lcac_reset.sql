begin;

alter table public.projects
  alter column start_date drop not null,
  alter column target_date drop not null;

truncate table
  public.clients,
  public.projects,
  public.work_orders,
  public.activity_logs,
  public.objectives,
  public.meetings,
  public.contracts,
  public.invoices,
  public.payments,
  public.expenses,
  public.documents,
  public.notifications,
  public.company_decisions,
  public.availability_blocks,
  public.performance_reviews
cascade;

delete from public.allowed_auth_emails
where email <> 'nickstanleychingaipe@gmail.com';

do $$
begin
  perform set_config(
    'request.jwt.claim.sub',
    '30000000-0000-4000-8000-000000000001',
    true
  );
  delete from public.profiles
  where email <> 'nickstanleychingaipe@gmail.com';
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

delete from auth.users
where email <> 'nickstanleychingaipe@gmail.com';

insert into public.clients (
  id,
  name,
  sector,
  country,
  contact_name,
  contact_email,
  status,
  estimated_opportunity_usd,
  notes
) values
  (
    'a0000000-0000-4000-8000-000000000001',
    'Mwayi Trust',
    'Educational NGO',
    'Malawi',
    'Sandra Trevethan',
    '',
    'active',
    0,
    'Paid; waiting to buy the domain. Domain purchase, production deployment, handover and operation are pending. Location: Chileka, Malawi. Website: mwayitrust.org.'
  ),
  (
    'a0000000-0000-4000-8000-000000000002',
    'Lilongwe Centre for Arts and Craft',
    'Arts and Culture',
    'Malawi',
    'Elwin Sichola',
    '',
    'active',
    0,
    'Paid MWK 250,000 of MWK 500,000; MWK 250,000 remains outstanding. Domain purchase, production deployment and client handover are pending.'
  );

insert into public.projects (
  id,
  code,
  title,
  division,
  client_id,
  lead_department_id,
  owner_id,
  status,
  start_date,
  target_date,
  summary,
  budget_amount,
  budget_currency,
  recorded_fx_rate_to_usd,
  progress,
  is_product_venture
) values
  (
    'b0000000-0000-4000-8000-000000000001',
    'SFE-DS-MWAYI',
    'Mwayi Trust Institutional Website',
    'digital_solutions',
    'a0000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'active',
    null,
    null,
    'Institutional NGO website. Domain purchase, production deployment, handover and operation are pending.',
    0,
    'USD',
    null,
    0,
    false
  ),
  (
    'b0000000-0000-4000-8000-000000000002',
    'SFE-DS-LCAC',
    'LCAC Institutional Website',
    'digital_solutions',
    'a0000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'active',
    null,
    null,
    'Institutional website for the Lilongwe Centre for Arts and Craft. Domain purchase, production deployment and client handover are pending.',
    500000,
    'MWK',
    null,
    0,
    false
  );

commit;
