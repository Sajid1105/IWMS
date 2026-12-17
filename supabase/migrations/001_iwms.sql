create extension if not exists pgcrypto;
create type public.employee_role as enum ('admin','warehouse');
create type public.movement_type as enum ('IN','OUT','ADJUSTMENT','TRANSFER_IN','TRANSFER_OUT');

create table public.employee_profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 full_name text not null, role public.employee_role not null default 'warehouse',
 active boolean not null default true, created_at timestamptz not null default now()
);
create table public.racks (
 id uuid primary key default gen_random_uuid(), rack_code text not null unique,
 description text, active boolean not null default true, created_at timestamptz not null default now()
);
create table public.rack_locations (
 id uuid primary key default gen_random_uuid(),
 rack_id uuid not null references public.racks(id) on delete restrict,
 row_code text not null, active boolean not null default true,
 created_at timestamptz not null default now(), unique(rack_id,row_code)
);
create table public.materials (
 id uuid primary key default gen_random_uuid(), part_number text not null unique,
 material_name text not null, description text, base_unit text not null,
 active boolean not null default true, created_at timestamptz not null default now()
);
create table public.inventory_batches (
 id uuid primary key default gen_random_uuid(),
 material_id uuid not null references public.materials(id) on delete restrict,
 location_id uuid not null references public.rack_locations(id) on delete restrict,
 batch_number text not null, quantity numeric(14,3) not null default 0 check(quantity>=0),
 received_at timestamptz not null default now(), remarks text,
 created_by uuid not null references public.employee_profiles(id) on delete restrict,
 unique(material_id,batch_number,location_id)
);
create table public.dispatches (
 id uuid primary key default gen_random_uuid(), dispatch_reference text not null unique,
 delivery_reference text not null,
 created_by uuid not null references public.employee_profiles(id) on delete restrict,
 dispatched_at timestamptz not null default now(), remarks text
);
create table public.dispatch_lines (
 id uuid primary key default gen_random_uuid(),
 dispatch_id uuid not null references public.dispatches(id) on delete restrict,
 inventory_batch_id uuid not null references public.inventory_batches(id) on delete restrict,
 material_id uuid not null references public.materials(id) on delete restrict,
 part_number_snapshot text not null, batch_number_snapshot text not null,
 location_snapshot text not null, quantity numeric(14,3) not null check(quantity>0)
);
create table public.stock_movements (
 id uuid primary key default gen_random_uuid(),
 inventory_batch_id uuid not null references public.inventory_batches(id) on delete restrict,
 movement_type public.movement_type not null, quantity_delta numeric(14,3) not null,
 quantity_before numeric(14,3) not null check(quantity_before>=0),
 quantity_after numeric(14,3) not null check(quantity_after>=0),
 actor_id uuid not null references public.employee_profiles(id) on delete restrict,
 reference_type text not null, reference_id uuid, note text,
 created_at timestamptz not null default now(),
 check(quantity_after=quantity_before+quantity_delta)
);
create table public.stock_adjustments (
 id uuid primary key default gen_random_uuid(),
 inventory_batch_id uuid not null references public.inventory_batches(id) on delete restrict,
 quantity_delta numeric(14,3) not null check(quantity_delta<>0),
 reason text not null, created_by uuid not null references public.employee_profiles(id) on delete restrict,
 approved_by uuid references public.employee_profiles(id) on delete restrict,
 created_at timestamptz not null default now()
);
create table public.stock_transfers (
 id uuid primary key default gen_random_uuid(),
 inventory_batch_id uuid not null references public.inventory_batches(id) on delete restrict,
 source_location_id uuid not null references public.rack_locations(id) on delete restrict,
 destination_location_id uuid not null references public.rack_locations(id) on delete restrict,
 quantity numeric(14,3) not null check(quantity>0),
 created_by uuid not null references public.employee_profiles(id) on delete restrict,
 created_at timestamptz not null default now(),
 check(source_location_id<>destination_location_id)
);

create index batches_material_idx on public.inventory_batches(material_id);
create index batches_location_idx on public.inventory_batches(location_id);
create index batches_batch_idx on public.inventory_batches(batch_number);
create index movements_date_idx on public.stock_movements(created_at desc);

create or replace function public.is_active_employee()
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.employee_profiles where id=auth.uid() and active)
$$;
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.employee_profiles where id=auth.uid() and active and role='admin')
$$;

create or replace view public.inventory_view with (security_invoker=true) as
select b.id,m.material_name,m.part_number,b.batch_number,b.quantity,m.base_unit,
 r.rack_code,l.row_code,b.received_at,b.remarks
from public.inventory_batches b join public.materials m on m.id=b.material_id
join public.rack_locations l on l.id=b.location_id join public.racks r on r.id=l.rack_id
where b.quantity>0 and m.active and l.active and r.active;

create or replace view public.dashboard_summary_view with (security_invoker=true) as
select
 (select count(*) from public.rack_locations where active) total_locations,
 (select count(distinct location_id) from public.inventory_batches where quantity>0) occupied_locations,
 (select count(*) from public.rack_locations x where active and not exists
  (select 1 from public.inventory_batches b where b.location_id=x.id and b.quantity>0)) empty_locations,
 (select coalesce(sum(quantity),0) from public.inventory_batches) total_units;

create or replace view public.movement_history_view with (security_invoker=true) as
select sm.id,sm.movement_type,sm.quantity_delta,sm.quantity_before,sm.quantity_after,
 sm.created_at,p.full_name actor_name,m.part_number,b.batch_number
from public.stock_movements sm join public.employee_profiles p on p.id=sm.actor_id
join public.inventory_batches b on b.id=sm.inventory_batch_id
join public.materials m on m.id=b.material_id;

alter table public.employee_profiles enable row level security;
alter table public.racks enable row level security;
alter table public.rack_locations enable row level security;
alter table public.materials enable row level security;
alter table public.inventory_batches enable row level security;
alter table public.dispatches enable row level security;
alter table public.dispatch_lines enable row level security;
alter table public.stock_movements enable row level security;
alter table public.stock_adjustments enable row level security;
alter table public.stock_transfers enable row level security;

create policy profile_read on public.employee_profiles for select to authenticated
 using(id=auth.uid() or public.is_admin());
create policy profile_admin on public.employee_profiles for all to authenticated
 using(public.is_admin()) with check(public.is_admin());
create policy racks_read on public.racks for select to authenticated using(public.is_active_employee());
create policy racks_admin on public.racks for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy locations_read on public.rack_locations for select to authenticated using(public.is_active_employee());
create policy locations_admin on public.rack_locations for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy materials_read on public.materials for select to authenticated using(public.is_active_employee());
create policy materials_admin on public.materials for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy batches_read on public.inventory_batches for select to authenticated using(public.is_active_employee());
create policy batches_admin on public.inventory_batches for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy dispatch_read on public.dispatches for select to authenticated using(public.is_active_employee());
create policy lines_read on public.dispatch_lines for select to authenticated using(public.is_active_employee());
create policy movements_read on public.stock_movements for select to authenticated using(public.is_active_employee());
create policy adjustments_admin_read on public.stock_adjustments for select to authenticated using(public.is_admin());
create policy transfers_read on public.stock_transfers for select to authenticated using(public.is_active_employee());

grant select on public.employee_profiles,public.racks,public.rack_locations,public.materials,
 public.inventory_batches,public.dispatches,public.dispatch_lines,public.stock_movements,
 public.stock_adjustments,public.stock_transfers to authenticated;
grant select on public.inventory_view,public.dashboard_summary_view,public.movement_history_view to authenticated;
revoke insert,update,delete on public.inventory_batches,public.stock_movements,
 public.dispatches,public.dispatch_lines from anon,authenticated;

create or replace function public.receive_stock(
 p_part_number text,p_material_name text,p_description text,p_batch_number text,
 p_quantity numeric,p_unit text,p_rack_code text,p_row_code text,p_remarks text default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare actor uuid:=auth.uid(); mat uuid; loc uuid; bid uuid; old_qty numeric(14,3);
begin
 if actor is null or not public.is_active_employee() then raise exception 'Active employee required'; end if;
 if p_quantity is null or p_quantity<=0 then raise exception 'Quantity must be positive'; end if;
 if trim(coalesce(p_part_number,''))='' or trim(coalesce(p_batch_number,''))='' then
  raise exception 'Part and batch are required'; end if;
 select id into mat from materials where part_number=trim(p_part_number) for update;
 if mat is null then
  insert into materials(part_number,material_name,description,base_unit)
  values(trim(p_part_number),trim(p_material_name),p_description,trim(p_unit)) returning id into mat;
 end if;
 select l.id into loc from rack_locations l join racks r on r.id=l.rack_id
 where r.rack_code=trim(p_rack_code) and l.row_code=trim(p_row_code) and r.active and l.active;
 if loc is null then raise exception 'Rack/row not found or inactive'; end if;
 select id,quantity into bid,old_qty from inventory_batches
 where material_id=mat and batch_number=trim(p_batch_number) and location_id=loc for update;
 if bid is null then
  insert into inventory_batches(material_id,location_id,batch_number,quantity,remarks,created_by)
  values(mat,loc,trim(p_batch_number),p_quantity,p_remarks,actor) returning id into bid;
  old_qty:=0;
 else
  update inventory_batches set quantity=quantity+p_quantity,remarks=coalesce(p_remarks,remarks) where id=bid;
 end if;
 insert into stock_movements(inventory_batch_id,movement_type,quantity_delta,quantity_before,
 quantity_after,actor_id,reference_type,reference_id,note)
 values(bid,'IN',p_quantity,old_qty,old_qty+p_quantity,actor,'RECEIPT',bid,p_remarks);
 return bid;
end $$;

create or replace function public.dispatch_batch(
 p_batch_id uuid,p_quantity numeric,p_delivery_reference text,p_remarks text default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare actor uuid:=auth.uid(); b inventory_batches%rowtype; did uuid; part text; loc text;
begin
 if actor is null or not public.is_active_employee() then raise exception 'Active employee required'; end if;
 if p_quantity is null or p_quantity<=0 then raise exception 'Quantity must be positive'; end if;
 if trim(coalesce(p_delivery_reference,''))='' then raise exception 'Delivery reference required'; end if;
 select * into b from inventory_batches where id=p_batch_id for update;
 if not found then raise exception 'Batch not found'; end if;
 if b.quantity<p_quantity then raise exception 'Insufficient stock: available %, requested %',b.quantity,p_quantity; end if;
 select part_number into part from materials where id=b.material_id;
 select r.rack_code||'/'||l.row_code into loc from rack_locations l join racks r on r.id=l.rack_id where l.id=b.location_id;
 insert into dispatches(dispatch_reference,delivery_reference,created_by,remarks)
 values('DSP-'||to_char(now(),'YYYYMMDD-HH24MISS')||'-'||substr(gen_random_uuid()::text,1,8),
 trim(p_delivery_reference),actor,p_remarks) returning id into did;
 insert into dispatch_lines(dispatch_id,inventory_batch_id,material_id,part_number_snapshot,
 batch_number_snapshot,location_snapshot,quantity)
 values(did,b.id,b.material_id,part,b.batch_number,loc,p_quantity);
 update inventory_batches set quantity=quantity-p_quantity where id=b.id;
 insert into stock_movements(inventory_batch_id,movement_type,quantity_delta,quantity_before,
 quantity_after,actor_id,reference_type,reference_id,note)
 values(b.id,'OUT',-p_quantity,b.quantity,b.quantity-p_quantity,actor,'DISPATCH',did,p_remarks);
 return did;
end $$;

revoke all on function public.receive_stock(text,text,text,text,numeric,text,text,text,text) from public;
revoke all on function public.dispatch_batch(uuid,numeric,text,text) from public;
grant execute on function public.receive_stock(text,text,text,text,numeric,text,text,text,text) to authenticated;
grant execute on function public.dispatch_batch(uuid,numeric,text,text) to authenticated;

create or replace function public.reject_ledger_mutation()
returns trigger language plpgsql as $$
begin raise exception 'Stock movement history is immutable'; end $$;
create trigger stock_movements_immutable before update or delete on public.stock_movements
for each row execute function public.reject_ledger_mutation();
