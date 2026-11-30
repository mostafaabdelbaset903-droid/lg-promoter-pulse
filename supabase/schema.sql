-- LG PROMOTER PULSE | Supabase schema v2 | Run once in SQL Editor.
-- ISOLATION MODEL: tables have RLS on and NO anon policies (anon cannot read/write them).
-- All access goes through SECURITY DEFINER functions that re-verify the PIN on every call.
-- Prices/SKUs are placeholders; verify against the LG Egypt price list.
create extension if not exists pgcrypto;
create or replace function cairo_today() returns date language sql stable as $$ select (now() at time zone 'Africa/Cairo')::date $$;

create table if not exists stores (
  id uuid primary key default gen_random_uuid(), store_code text unique not null, name text not null,
  chain text not null check (chain in ('LG Brand Shop','Sharaf DG','B.TECH','Carrefour')));
create table if not exists promoters (
  id uuid primary key default gen_random_uuid(), store_id uuid not null references stores(id),
  full_name text not null, pin_code text not null check (pin_code ~ '^[0-9]{4}$'),
  is_active boolean not null default true, created_at timestamptz not null default now());
create table if not exists product_catalog (
  model_code text primary key, display_name text not null, price_egp numeric(12,2) not null check (price_egp >= 0));
create table if not exists shift_logs (
  id uuid primary key default gen_random_uuid(), promoter_id uuid not null references promoters(id) on delete cascade,
  shift_date date not null default cairo_today(),
  shoppers_engaged int not null default 0 check (shoppers_engaged >= 0), closed_deals int not null default 0 check (closed_deals >= 0),
  step_ups int not null default 0 check (step_ups >= 0), plus_ones int not null default 0 check (plus_ones >= 0),
  updated_at timestamptz not null default now(), unique (promoter_id, shift_date));
create table if not exists stock_waitlist (
  id uuid primary key default gen_random_uuid(), promoter_id uuid not null references promoters(id) on delete cascade,
  customer_name text not null, customer_phone text not null check (customer_phone ~ '^01[0125][0-9]{8}$'),
  model_code text not null references product_catalog(model_code),
  status text not null default 'waiting' check (status in ('waiting','matched','notified','sold','expired')),
  created_at timestamptz not null default now(), matched_at timestamptz);
create index if not exists idx_wl_promoter on stock_waitlist(promoter_id, status);

alter table stores enable row level security; alter table promoters enable row level security;
alter table product_catalog enable row level security; alter table shift_logs enable row level security;
alter table stock_waitlist enable row level security;
revoke all on stores, promoters, product_catalog, shift_logs, stock_waitlist from anon, authenticated;

-- Internal auth helpers (not callable by clients)
create or replace function _auth_p(p_id uuid, p_pin text) returns boolean language sql security definer set search_path = public as
$$ select exists (select 1 from promoters where id = p_id and pin_code = p_pin and is_active) $$;
create or replace function _auth_m(p_pin text) returns boolean language sql security definer set search_path = public as
$$ select p_pin = '2026' $$;
revoke execute on function _auth_p(uuid,text), _auth_m(text) from public, anon, authenticated;

-- Public (pre-login) lookups: no PINs, no customer data
create or replace function pub_stores() returns table(id uuid, name text, store_code text) language sql security definer set search_path = public as
$$ select id, name, store_code from stores order by name $$;
create or replace function pub_promoters(p_store uuid) returns table(id uuid, full_name text) language sql security definer set search_path = public as
$$ select id, full_name from promoters where store_id = p_store and is_active order by full_name $$;
create or replace function pub_catalog() returns table(model_code text, display_name text, price_egp numeric) language sql security definer set search_path = public as
$$ select model_code, display_name, price_egp from product_catalog order by price_egp desc $$;
create or replace function verify_promoter_pin(p_id uuid, p_pin text) returns boolean language sql security definer set search_path = public as $$ select _auth_p(p_id, p_pin) $$;
create or replace function verify_manager_pin(p_pin text) returns boolean language sql security definer set search_path = public as $$ select _auth_m(p_pin) $$;

-- Promoter RPCs: every one verifies the PIN and filters by promoter_id
create or replace function p_today(p_id uuid, p_pin text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  return coalesce((select row_to_json(s) from (select shoppers_engaged, closed_deals, step_ups, plus_ones from shift_logs where promoter_id = p_id and shift_date = cairo_today()) s),
    '{"shoppers_engaged":0,"closed_deals":0,"step_ups":0,"plus_ones":0}'::json);
end $$;
create or replace function p_submit_shift(p_id uuid, p_pin text, p_e int, p_d int, p_u int, p_pl int) returns void language plpgsql security definer set search_path = public as $$
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  insert into shift_logs (promoter_id, shoppers_engaged, closed_deals, step_ups, plus_ones) values (p_id, p_e, p_d, p_u, p_pl)
  on conflict (promoter_id, shift_date) do update set shoppers_engaged = shift_logs.shoppers_engaged + excluded.shoppers_engaged,
    closed_deals = shift_logs.closed_deals + excluded.closed_deals, step_ups = shift_logs.step_ups + excluded.step_ups,
    plus_ones = shift_logs.plus_ones + excluded.plus_ones, updated_at = now();
end $$;
create or replace function p_waitlist(p_id uuid, p_pin text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select w.id, w.customer_name as name, w.customer_phone as phone, w.model_code as model, c.display_name as model_name, c.price_egp as price, w.status, w.created_at
    from stock_waitlist w join product_catalog c on c.model_code = w.model_code where w.promoter_id = p_id) x), '[]'::json);
end $$;
create or replace function p_add_wait(p_id uuid, p_pin text, p_name text, p_phone text, p_model text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  insert into stock_waitlist (promoter_id, customer_name, customer_phone, model_code) values (p_id, p_name, p_phone, p_model);
end $$;
create or replace function p_set_status(p_id uuid, p_pin text, p_wl uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  update stock_waitlist set status = p_status where id = p_wl and promoter_id = p_id;
end $$;

-- Area Manager RPCs (PIN 2026): full visibility, PIN reset, CSV stock matching
create or replace function m_overview(p_pin text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  return coalesce((select json_agg(r order by r.store, r.name) from (
    select p.id, p.full_name as name, s.name as store, s.id as store_id, p.pin_code as pin,
      coalesce(l.shoppers_engaged,0) as e, coalesce(l.closed_deals,0) as d, coalesce(l.step_ups,0) as u, coalesce(l.plus_ones,0) as pl,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.status in ('waiting','matched')) as open_wait,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.status = 'matched') as matched
    from promoters p join stores s on s.id = p.store_id
    left join shift_logs l on l.promoter_id = p.id and l.shift_date = cairo_today() where p.is_active) r), '[]'::json);
end $$;
create or replace function m_waitlist(p_pin text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select w.id, w.customer_name as name, w.customer_phone as phone, w.model_code as model, c.display_name as model_name, c.price_egp as price,
      w.status, w.created_at, w.promoter_id, p.full_name as promoter
    from stock_waitlist w join product_catalog c on c.model_code = w.model_code join promoters p on p.id = w.promoter_id) x), '[]'::json);
end $$;
create or replace function m_reset_pin(p_pin text, p_id uuid, p_new text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  if p_new !~ '^[0-9]{4}$' then raise exception 'PIN must be 4 digits'; end if;
  update promoters set pin_code = p_new where id = p_id;
end $$;
create or replace function m_apply_stock(p_pin text, p_rows jsonb) returns json language plpgsql security definer set search_path = public as $$
declare r jsonb; n int; tot int := 0; bad text[] := '{}'; sid uuid; mc text;
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    mc := upper(trim(r->>'model_code'));
    select id into sid from stores where store_code = upper(trim(r->>'store_code'));
    if sid is null or not exists (select 1 from product_catalog where model_code = mc) then bad := bad || coalesce(r->>'store_code','?'); continue; end if;
    update stock_waitlist set status = 'matched', matched_at = now() where id in (
      select w.id from stock_waitlist w join promoters p on p.id = w.promoter_id
      where p.store_id = sid and w.model_code = mc and w.status = 'waiting' order by w.created_at limit coalesce((r->>'qty_available')::int, 0));
    get diagnostics n = row_count; tot := tot + n;
  end loop;
  return json_build_object('matched', tot, 'bad', bad, 'rows', jsonb_array_length(p_rows));
end $$;
grant execute on function pub_stores(), pub_promoters(uuid), pub_catalog(), verify_promoter_pin(uuid,text), verify_manager_pin(text),
  p_today(uuid,text), p_submit_shift(uuid,text,int,int,int,int), p_waitlist(uuid,text), p_add_wait(uuid,text,text,text,text), p_set_status(uuid,text,uuid,text),
  m_overview(text), m_waitlist(text), m_reset_pin(text,uuid,text), m_apply_stock(text,jsonb) to anon;

-- SEED: 4 stores, 9 promoters (PINs from roster), catalog, demo shifts + waitlist
insert into stores (store_code, name, chain) values ('LGBS','LG Brand Shop','LG Brand Shop'),('SDG','Sharaf DG','Sharaf DG'),('BT','B.TECH','B.TECH'),('CRF','Carrefour','Carrefour') on conflict (store_code) do nothing;
insert into promoters (store_id, full_name, pin_code)
select s.id, v.n, v.p from (values ('LGBS','Mohamed Amin','1101'),('LGBS','Walid Alaa','1102'),('SDG','Mohamed Yehia','2201'),('SDG','Ezzat','2202'),('SDG','Amgad','2203'),
  ('SDG','Walid El-Mawardy','2204'),('BT','Haitham Samy','3301'),('CRF','Ahmed Morsy','4401'),('CRF','Shika','4402')) v(sc, n, p)
join stores s on s.store_code = v.sc where not exists (select 1 from promoters x where x.full_name = v.n);
insert into product_catalog values ('OLED65C46LA','LG OLED evo C4 65"',98000),('75QNED86T6A','LG QNED86 75"',62000),('55UT80006LA','LG UHD 55"',24500),('43UT80006LA','LG UHD 43"',16500),
  ('GN-B422SQCL','LG Top-Mount Fridge 423 L',38000),('F4V5VYP2T','LG AI DD Washer 9 kg',31500),('S4-Q18KL3QA','LG Dual Inverter AC 1.5 HP',27500),('S75Q','LG Soundbar S75Q',14500) on conflict do nothing;
insert into shift_logs (promoter_id, shoppers_engaged, closed_deals, step_ups, plus_ones)
select id, 18 + rn * 4, 5 + (rn % 4) * 2, 2 + rn % 3, 1 + rn % 2 from (select id, (row_number() over (order by pin_code))::int - 1 as rn from promoters) t on conflict do nothing;
insert into stock_waitlist (promoter_id, customer_name, customer_phone, model_code, status)
select p.id, v.c, v.ph, v.m, v.st from (values ('Mohamed Amin','Tarek Mahmoud','01001112233','OLED65C46LA','matched'),('Mohamed Amin','Dina Farouk','01113334455','55UT80006LA','waiting'),
  ('Mohamed Yehia','Aya Mansour','01113332211','75QNED86T6A','matched'),('Ezzat','Hossam Gamal','01225556677','F4V5VYP2T','waiting'),('Amgad','Rania Sherif','01007778899','S4-Q18KL3QA','notified'),
  ('Haitham Samy','Mahmoud Nabil','01550001122','75QNED86T6A','matched'),('Ahmed Morsy','Karim Adel','01229998877','GN-B422SQCL','waiting'),('Shika','Mona Zaki','01008889900','S75Q','waiting')) v(pn,c,ph,m,st)
join promoters p on p.full_name = v.pn;
