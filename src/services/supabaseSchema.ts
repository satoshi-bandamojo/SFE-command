/**
 * Reference PostgreSQL / Supabase schema mapping for SFE Command.
 * Designed so the current local repository (dataService.ts) can be
 * replaced by Supabase queries with Row Level Security (RLS) without
 * modifying React UI components.
 */
export const SUPABASE_REFERENCE_SCHEMA = `-- SFE Command — Supabase PostgreSQL Schema Blueprint
-- Default timezone: Africa/Blantyre

create table roles (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  title text not null,
  can_publish_cross_department boolean default false,
  can_approve_deliverables boolean default false,
  can_view_all_finance boolean default false,
  can_manage_settings boolean default false
);

create table departments (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  leader_profile_id uuid,
  summary text not null,
  responsibilities jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  short_name text not null,
  email text unique not null,
  role_id uuid references roles(id) not null,
  department_id uuid references departments(id) not null,
  job_title text not null,
  avatar_url text,
  is_founding_member boolean default false,
  active boolean default true,
  created_at timestamptz default now()
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sector text not null,
  country text not null default 'Malawi',
  contact_name text,
  contact_email text,
  status text check (status in ('prospect','active','retainer','inactive')) default 'prospect',
  estimated_opportunity_usd numeric(14,2) default 0,
  notes text,
  created_at timestamptz default now()
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  division text check (division in ('digital_solutions','products_innovation')) not null,
  client_id uuid references clients(id),
  lead_department_id uuid references departments(id) not null,
  owner_id uuid references profiles(id) not null,
  status text not null,
  start_date date not null,
  target_date date not null,
  summary text not null,
  budget_amount numeric(14,2) not null default 0,
  budget_currency text check (budget_currency in ('USD','MWK')) not null default 'USD',
  recorded_fx_rate_to_usd numeric(14,4),
  progress integer check (progress between 0 and 100) default 0,
  is_product_venture boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Core tables also defined in TypeScript store:
-- work_orders, work_order_assignments, deliverable_submissions,
-- activity_logs, performance_reviews, performance_metrics,
-- meetings, meeting_participants, meeting_minutes, meeting_actions,
-- objectives, objective_milestones,
-- contracts, invoices, payments, expenses,
-- documents, notifications, company_decisions, company_settings.

-- RLS principle:
-- 1. Enable RLS on every table.
-- 2. Never grant legal board-director or equity rights via app roles.
-- 3. Restrict compensation and sensitive expenses to leadership roles.
-- 4. Store explicit fx_rate_to_usd on every non-USD financial row.
`;
