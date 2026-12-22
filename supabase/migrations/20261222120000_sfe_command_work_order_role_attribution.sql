begin;

alter table public.work_orders
  add column responsibility_owner_id uuid references public.profiles(id),
  add column approver_id uuid references public.profiles(id);

update public.work_orders
set
  responsibility_owner_id = created_by,
  approver_id = reviewer_id
where
  responsibility_owner_id is null
  or approver_id is null;

alter table public.work_orders
  alter column responsibility_owner_id set not null,
  alter column approver_id set not null;

create index work_orders_responsibility_owner_id_idx
  on public.work_orders (responsibility_owner_id);

create index work_orders_approver_id_idx
  on public.work_orders (approver_id);

commit;
