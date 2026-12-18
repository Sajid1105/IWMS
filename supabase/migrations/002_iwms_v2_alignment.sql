-- 002_iwms_v2_alignment.sql
-- Aligns Supabase schema with Receive Stock v2, Rack A/B/C/D only,
-- automatic employee profile creation on signup, and enriched movement history.

-- 1. Ensure only Racks A, B, C, D are active (deactivate any other racks and their locations)
update public.racks
set active = false
where upper(trim(rack_code)) not in ('A', 'B', 'C', 'D');

update public.rack_locations l
set active = false
from public.racks r
where r.id = l.rack_id
  and upper(trim(r.rack_code)) not in ('A', 'B', 'C', 'D');

-- Ensure Racks A, B, C, D exist and are active
insert into public.racks (rack_code, description, active)
values
  ('A', 'Rack A', true),
  ('B', 'Rack B', true),
  ('C', 'Rack C', true),
  ('D', 'Rack D', true)
on conflict (rack_code) do update
set active = true;

-- 2. Automatically create employee_profiles row when a new user signs up via Supabase Auth
create or replace function public.handle_new_employee_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Warehouse Employee'
  );

  insert into public.employee_profiles (id, full_name, role, active)
  values (new.id, derived_name, 'warehouse', true)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_employee_user();

-- 3. Update dispatch_batch to include column_code in location_snapshot
create or replace function public.dispatch_batch(
  p_batch_id uuid,
  p_quantity numeric,
  p_delivery_reference text,
  p_remarks text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  b inventory_batches%rowtype;
  did uuid;
  part text;
  loc text;
begin
  if actor is null or not public.is_active_employee() then
    raise exception 'Active employee required';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Quantity must be positive';
  end if;
  if trim(coalesce(p_delivery_reference, '')) = '' then
    raise exception 'Delivery reference required';
  end if;

  select * into b from inventory_batches where id = p_batch_id for update;
  if not found then
    raise exception 'Batch not found';
  end if;
  if b.quantity < p_quantity then
    raise exception 'Insufficient stock: available %, requested %', b.quantity, p_quantity;
  end if;

  select part_number into part from materials where id = b.material_id;
  select r.rack_code || '/' || l.row_code || '/' || l.column_code
  into loc
  from rack_locations l
  join racks r on r.id = l.rack_id
  where l.id = b.location_id;

  insert into dispatches(dispatch_reference, delivery_reference, created_by, remarks)
  values(
    'DSP-' || to_char(now(), 'YYYYMMDD-HH24MISS') || '-' || substr(gen_random_uuid()::text, 1, 8),
    trim(p_delivery_reference),
    actor,
    p_remarks
  )
  returning id into did;

  insert into dispatch_lines(
    dispatch_id, inventory_batch_id, material_id,
    part_number_snapshot, batch_number_snapshot, location_snapshot, quantity
  )
  values(did, b.id, b.material_id, part, b.batch_number, loc, p_quantity);

  update inventory_batches set quantity = quantity - p_quantity where id = b.id;

  insert into stock_movements(
    inventory_batch_id, movement_type, quantity_delta,
    quantity_before, quantity_after, actor_id, reference_type, reference_id, note
  )
  values(b.id, 'OUT', -p_quantity, b.quantity, b.quantity - p_quantity, actor, 'DISPATCH', did, p_remarks);

  return did;
end;
$$;
