begin;

create sequence if not exists public.work_order_code_seq
  start with 111
  increment by 1;

select setval(
  'public.work_order_code_seq',
  greatest(
    110,
    coalesce(
      (
        select max(substring(code from '^WO-(\\d+)$')::integer)
        from public.work_orders
      ),
      110
    )
  ),
  true
);

create or replace function public.assign_work_order_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.code is null or btrim(new.code) = '' then
    new.code := 'WO-' || nextval('public.work_order_code_seq')::text;
  end if;
  return new;
end;
$$;

create trigger assign_work_order_code
before insert on public.work_orders
for each row execute function public.assign_work_order_code();

commit;
