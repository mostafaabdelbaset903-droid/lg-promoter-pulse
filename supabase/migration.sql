-- =====================================================================
-- LG PROMOTER PULSE | migration v3 (idempotent: safe to run more than once)
-- Works on BOTH an existing v2 database and a brand-new one.
-- Changes: stores -> branches (+ branch_id everywhere), branch_stock table,
-- auto-match trigger, closed_won + 10-day follow-up, walk-in sales, locked statuses.
-- =====================================================================
create extension if not exists pgcrypto;
create or replace function cairo_today() returns date language sql stable as $$ select (now() at time zone 'Africa/Cairo')::date $$;

-- 1) rename stores -> branches (only if the old names still exist)
do $$ begin
  if to_regclass('public.branches') is null and to_regclass('public.stores') is not null then alter table stores rename to branches; end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='branches' and column_name='store_code') then alter table branches rename column store_code to branch_code; end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='promoters' and column_name='store_id') then alter table promoters rename column store_id to branch_id; end if;
end $$;
alter table if exists branches drop constraint if exists stores_chain_check;
alter table if exists branches drop constraint if exists branches_chain_check;

-- 2) drop v2 functions (signatures/param names changed); recreated below
drop function if exists pub_stores(); drop function if exists pub_promoters(uuid); drop function if exists pub_catalog();
drop function if exists verify_promoter_pin(uuid,text); drop function if exists verify_manager_pin(text);
drop function if exists p_today(uuid,text); drop function if exists p_submit_shift(uuid,text,int,int,int,int);
drop function if exists p_waitlist(uuid,text); drop function if exists p_add_wait(uuid,text,text,text,text);
drop function if exists p_set_status(uuid,text,uuid,text); drop function if exists m_overview(text);
drop function if exists m_waitlist(text); drop function if exists m_reset_pin(text,uuid,text); drop function if exists m_apply_stock(text,jsonb);

-- =====================================================================
-- TABLES  (add a branch later: insert into branches (branch_code,name,chain) values ('SDG-MAD','Sharaf DG Maadi','Sharaf DG');)
-- =====================================================================
create table if not exists branches (
  id uuid primary key default gen_random_uuid(), branch_code text unique not null, name text not null,
  chain text not null, city text default 'Cairo', is_active boolean not null default true);
create table if not exists promoters (
  id uuid primary key default gen_random_uuid(), branch_id uuid not null references branches(id),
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
  id uuid primary key default gen_random_uuid(),
  promoter_id uuid not null references promoters(id) on delete cascade,
  branch_id uuid not null references branches(id),
  customer_name text not null, customer_phone text not null check (customer_phone ~ '^01[0125][0-9]{8}$'),
  model_code text not null references product_catalog(model_code),
  status text not null default 'waiting',
  source text not null default 'waitlist' check (source in ('waitlist','walkin')),
  created_at timestamptz not null default now(), matched_at timestamptz,
  closed_at timestamptz, closed_value_egp numeric(12,2),
  followup_due_at timestamptz, followup_done boolean not null default false, followup_done_at timestamptz,
  constraint stock_waitlist_status_check check (status in ('waiting','matched','notified','closed_won','expired')));
create table if not exists branch_stock (
  branch_id uuid not null references branches(id) on delete cascade,
  model_code text not null references product_catalog(model_code),
  quantity int not null default 0 check (quantity >= 0), updated_at timestamptz not null default now(),
  primary key (branch_id, model_code));

-- =====================================================================
-- UPGRADE EXISTING v2 TABLES (no-ops on a fresh database)
-- =====================================================================
alter table stock_waitlist add column if not exists branch_id uuid references branches(id);
alter table stock_waitlist add column if not exists source text not null default 'waitlist';
alter table stock_waitlist add column if not exists closed_at timestamptz;
alter table stock_waitlist add column if not exists closed_value_egp numeric(12,2);
alter table stock_waitlist add column if not exists followup_due_at timestamptz;
alter table stock_waitlist add column if not exists followup_done boolean not null default false;
alter table stock_waitlist add column if not exists followup_done_at timestamptz;
update stock_waitlist w set branch_id = p.branch_id from promoters p where p.id = w.promoter_id and w.branch_id is null;
alter table stock_waitlist alter column branch_id set not null;
alter table stock_waitlist drop constraint if exists stock_waitlist_status_check;
update stock_waitlist set status = 'closed_won' where status = 'sold';
alter table stock_waitlist add constraint stock_waitlist_status_check check (status in ('waiting','matched','notified','closed_won','expired'));
alter table stock_waitlist drop constraint if exists stock_waitlist_source_check;
alter table stock_waitlist add constraint stock_waitlist_source_check check (source in ('waitlist','walkin'));
update stock_waitlist set closed_at = coalesce(matched_at, created_at), followup_due_at = coalesce(matched_at, created_at) + interval '10 days'
  where status = 'closed_won' and closed_at is null;
-- rename the 4 stores to real branches
update branches set branch_code='LGBS-ALM', name='LG Brand Shop Almaza', chain='LG Brand Shop' where branch_code in ('LGBS','LGBS-ALM');
update branches set branch_code='SDG-ALM',  name='Sharaf DG Almaza',     chain='Sharaf DG'     where branch_code in ('SDG','SDG-ALM');
update branches set branch_code='BT-ALM',   name='B.TECH Almaza',        chain='B.TECH'        where branch_code in ('BT','BT-ALM');
update branches set branch_code='CRF-ALM',  name='Carrefour Almaza',     chain='Carrefour'     where branch_code in ('CRF','CRF-ALM');

-- =====================================================================
-- INDEXES + ROW LEVEL SECURITY (tables are closed to the browser; only the RPCs below can touch them)
-- =====================================================================
create index if not exists idx_wl_promoter on stock_waitlist(promoter_id, status);
create index if not exists idx_wl_branch_model on stock_waitlist(branch_id, model_code, status);
create index if not exists idx_wl_followup on stock_waitlist(followup_due_at) where status = 'closed_won' and not followup_done;
alter table branches enable row level security; alter table promoters enable row level security;
alter table product_catalog enable row level security; alter table shift_logs enable row level security;
alter table stock_waitlist enable row level security; alter table branch_stock enable row level security;
revoke all on branches, promoters, product_catalog, shift_logs, stock_waitlist, branch_stock from anon, authenticated;

-- internal helpers (not callable by clients)
create or replace function _auth_p(p_id uuid, p_pin text) returns boolean language sql security definer set search_path = public as
$$ select exists (select 1 from promoters where id = p_id and pin_code = p_pin and is_active) $$;
create or replace function _auth_m(p_pin text) returns boolean language sql security definer set search_path = public as $$ select p_pin = '2026' $$;
create or replace function _pbranch(p_id uuid) returns uuid language sql security definer set search_path = public as $$ select branch_id from promoters where id = p_id $$;

-- AUTO-MATCH: alert waiting customers of THAT branch + model, oldest first, never beyond free stock
create or replace function _match_stock(p_branch uuid, p_model text) returns void language plpgsql security definer set search_path = public as $$
declare q int; held int;
begin
  select quantity into q from branch_stock where branch_id = p_branch and model_code = p_model;
  if coalesce(q, 0) <= 0 then return; end if;
  select count(*) into held from stock_waitlist where branch_id = p_branch and model_code = p_model and status = 'matched';
  if q - held <= 0 then return; end if;
  update stock_waitlist set status = 'matched', matched_at = now() where id in (
    select id from stock_waitlist where branch_id = p_branch and model_code = p_model and status = 'waiting' order by created_at limit q - held);
end $$;
create or replace function _trg_stock() returns trigger language plpgsql security definer set search_path = public as $$
begin perform _match_stock(new.branch_id, new.model_code); return new; end $$;
drop trigger if exists trg_branch_stock on branch_stock;
create trigger trg_branch_stock after insert or update of quantity on branch_stock for each row execute function _trg_stock();
revoke execute on function _auth_p(uuid,text), _auth_m(text), _pbranch(uuid), _match_stock(uuid,text), _trg_stock() from public, anon, authenticated;

-- public (pre-login): no PINs, no customer data
create or replace function pub_branches() returns table(id uuid, name text, branch_code text) language sql security definer set search_path = public as
$$ select id, name, branch_code from branches where is_active order by name $$;
create or replace function pub_promoters(p_branch uuid) returns table(id uuid, full_name text) language sql security definer set search_path = public as
$$ select id, full_name from promoters where branch_id = p_branch and is_active order by full_name $$;
create or replace function pub_catalog() returns table(model_code text, display_name text, price_egp numeric) language sql security definer set search_path = public as
$$ select model_code, display_name, price_egp from product_catalog order by price_egp desc $$;
create or replace function verify_promoter_pin(p_id uuid, p_pin text) returns boolean language sql security definer set search_path = public as $$ select _auth_p(p_id, p_pin) $$;
create or replace function verify_manager_pin(p_pin text) returns boolean language sql security definer set search_path = public as $$ select _auth_m(p_pin) $$;

-- promoter RPCs: PIN verified on every call; rows filtered by promoter_id AND branch_id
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
    select w.id, w.customer_name as name, w.customer_phone as phone, w.model_code as model, c.display_name as model_name, c.price_egp as price,
      w.status, w.source, w.created_at, w.closed_at, w.followup_due_at, w.followup_done
    from stock_waitlist w join product_catalog c on c.model_code = w.model_code
    where w.promoter_id = p_id and w.branch_id = _pbranch(p_id)) x), '[]'::json);
end $$;
create or replace function p_add_wait(p_id uuid, p_pin text, p_name text, p_phone text, p_model text) returns void language plpgsql security definer set search_path = public as $$
declare b uuid := _pbranch(p_id);
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  insert into stock_waitlist (promoter_id, branch_id, customer_name, customer_phone, model_code) values (p_id, b, p_name, p_phone, p_model);
  perform _match_stock(b, p_model);   -- already in stock at this branch? alert immediately
end $$;
-- promoters may only mark 'notified' / 'expired'. 'matched' is set by stock only; 'closed_won' by p_close_won.
create or replace function p_set_status(p_id uuid, p_pin text, p_wl uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  if p_status not in ('notified','expired') then raise exception 'status not allowed'; end if;
  update stock_waitlist set status = p_status where id = p_wl and promoter_id = p_id and status in ('waiting','matched','notified');
end $$;
create or replace function p_close_won(p_id uuid, p_pin text, p_wl uuid) returns void language plpgsql security definer set search_path = public as $$
declare prev text; b uuid; m text; v numeric;
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  select w.status, w.branch_id, w.model_code, c.price_egp into prev, b, m, v from stock_waitlist w join product_catalog c on c.model_code = w.model_code
    where w.id = p_wl and w.promoter_id = p_id for update of w;
  if prev is null or prev not in ('waiting','matched','notified') then raise exception 'lead not open'; end if;
  update stock_waitlist set status = 'closed_won', closed_at = now(), followup_due_at = now() + interval '10 days', followup_done = false, closed_value_egp = v where id = p_wl;
  if prev = 'matched' then update branch_stock set quantity = greatest(quantity - 1, 0), updated_at = now() where branch_id = b and model_code = m; end if;
end $$;
create or replace function p_walkin_sale(p_id uuid, p_pin text, p_name text, p_phone text, p_model text) returns void language plpgsql security definer set search_path = public as $$
declare b uuid := _pbranch(p_id);
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  insert into stock_waitlist (promoter_id, branch_id, customer_name, customer_phone, model_code, status, source, closed_at, followup_due_at, closed_value_egp)
    select p_id, b, p_name, p_phone, p_model, 'closed_won', 'walkin', now(), now() + interval '10 days', price_egp from product_catalog where model_code = p_model;
  update branch_stock set quantity = greatest(quantity - 1, 0), updated_at = now() where branch_id = b and model_code = p_model;
end $$;
create or replace function p_followup_done(p_id uuid, p_pin text, p_wl uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not _auth_p(p_id, p_pin) then raise exception 'unauthorized'; end if;
  update stock_waitlist set followup_done = true, followup_done_at = now() where id = p_wl and promoter_id = p_id and status = 'closed_won';
end $$;

-- manager RPCs (PIN 2026): all branches, recovery, stock, PIN reset
create or replace function m_overview(p_pin text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  return coalesce((select json_agg(r order by r.branch, r.name) from (
    select p.id, p.full_name as name, b.name as branch, b.id as branch_id, p.pin_code as pin,
      coalesce(l.shoppers_engaged,0) as e, coalesce(l.closed_deals,0) as d, coalesce(l.step_ups,0) as u, coalesce(l.plus_ones,0) as pl,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.status in ('waiting','matched','notified')) as open_wait,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.status = 'matched') as matched,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.source = 'waitlist') as leads,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.source = 'waitlist' and w.status = 'closed_won') as recovered,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.source = 'walkin') as walkins,
      (select count(*) from stock_waitlist w where w.promoter_id = p.id and w.status = 'closed_won' and not w.followup_done and w.followup_due_at <= now()) as fu_due
    from promoters p join branches b on b.id = p.branch_id
    left join shift_logs l on l.promoter_id = p.id and l.shift_date = cairo_today() where p.is_active) r), '[]'::json);
end $$;
create or replace function m_waitlist(p_pin text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select w.id, w.customer_name as name, w.customer_phone as phone, w.model_code as model, c.display_name as model_name, c.price_egp as price,
      w.status, w.source, w.created_at, w.closed_at, w.followup_due_at, w.followup_done, w.promoter_id, p.full_name as promoter, w.branch_id, b.name as branch
    from stock_waitlist w join product_catalog c on c.model_code = w.model_code join promoters p on p.id = w.promoter_id join branches b on b.id = w.branch_id) x), '[]'::json);
end $$;
create or replace function m_branch_stock(p_pin text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  return coalesce((select json_agg(x order by x.branch, x.model_name) from (
    select s.branch_id, b.name as branch, s.model_code as model, c.display_name as model_name, s.quantity from branch_stock s
    join branches b on b.id = s.branch_id join product_catalog c on c.model_code = s.model_code) x), '[]'::json);
end $$;
create or replace function m_set_stock(p_pin text, p_branch uuid, p_model text, p_qty int) returns json language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  if p_qty is null or p_qty < 0 then raise exception 'quantity must be 0 or more'; end if;
  insert into branch_stock (branch_id, model_code, quantity) values (p_branch, p_model, p_qty)
    on conflict (branch_id, model_code) do update set quantity = excluded.quantity, updated_at = now();   -- trigger auto-matches
  select count(*) into n from stock_waitlist where branch_id = p_branch and model_code = p_model and matched_at = now();
  return json_build_object('matched', n);
end $$;
create or replace function m_apply_stock(p_pin text, p_rows jsonb) returns json language plpgsql security definer set search_path = public as $$
declare r jsonb; tot int := 0; n int; bad text[] := '{}'; bid uuid; mc text; q int; raw text;
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    mc := upper(trim(r->>'model_code')); raw := trim(coalesce(r->>'quantity', r->>'qty_available', ''));
    select id into bid from branches where branch_code = upper(trim(r->>'branch_code')) or id::text = trim(r->>'branch_id') limit 1;
    if bid is null or raw !~ '^[0-9]+$' or not exists (select 1 from product_catalog where model_code = mc) then bad := bad || coalesce(r->>'branch_code', r->>'branch_id', '?'); continue; end if;
    q := raw::int;
    insert into branch_stock (branch_id, model_code, quantity) values (bid, mc, q)
      on conflict (branch_id, model_code) do update set quantity = excluded.quantity, updated_at = now();
    select count(*) into n from stock_waitlist where branch_id = bid and model_code = mc and matched_at = now(); tot := tot + n;
  end loop;
  return json_build_object('matched', tot, 'bad', bad, 'rows', jsonb_array_length(p_rows));
end $$;
create or replace function m_reset_pin(p_pin text, p_id uuid, p_new text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not _auth_m(p_pin) then raise exception 'unauthorized'; end if;
  if p_new !~ '^[0-9]{4}$' then raise exception 'PIN must be 4 digits'; end if;
  update promoters set pin_code = p_new where id = p_id;
end $$;
grant execute on function pub_branches(), pub_promoters(uuid), pub_catalog(), verify_promoter_pin(uuid,text), verify_manager_pin(text),
  p_today(uuid,text), p_submit_shift(uuid,text,int,int,int,int), p_waitlist(uuid,text), p_add_wait(uuid,text,text,text,text), p_set_status(uuid,text,uuid,text),
  p_close_won(uuid,text,uuid), p_walkin_sale(uuid,text,text,text,text), p_followup_done(uuid,text,uuid),
  m_overview(text), m_waitlist(text), m_branch_stock(text), m_set_stock(text,uuid,text,int), m_apply_stock(text,jsonb), m_reset_pin(text,uuid,text) to anon;

-- =====================================================================
-- SEED (safe to re-run): 4 Almaza branches, 9 promoters, catalog, demo leads/stock
-- =====================================================================
insert into branches (branch_code, name, chain) values ('LGBS-ALM','LG Brand Shop Almaza','LG Brand Shop'),('SDG-ALM','Sharaf DG Almaza','Sharaf DG'),
  ('BT-ALM','B.TECH Almaza','B.TECH'),('CRF-ALM','Carrefour Almaza','Carrefour') on conflict (branch_code) do nothing;
insert into promoters (branch_id, full_name, pin_code)
select b.id, v.n, v.p from (values ('LGBS-ALM','Mohamed Amin','1101'),('LGBS-ALM','Walid Alaa','1102'),('SDG-ALM','Mohamed Yehia','2201'),('SDG-ALM','Ezzat','2202'),('SDG-ALM','Amgad','2203'),
  ('SDG-ALM','Walid El-Mawardy','2204'),('BT-ALM','Haitham Samy','3301'),('CRF-ALM','Ahmed Morsy','4401'),('CRF-ALM','Shika','4402')) v(bc, n, p)
join branches b on b.branch_code = v.bc where not exists (select 1 from promoters x where x.full_name = v.n);
insert into product_catalog values ('OLED65C46LA','LG OLED evo C4 65"',98000),('75QNED86T6A','LG QNED86 75"',62000),('55UT80006LA','LG UHD 55"',24500),('43UT80006LA','LG UHD 43"',16500),
  ('GN-B422SQCL','LG Top-Mount Fridge 423 L',38000),('F4V5VYP2T','LG AI DD Washer 9 kg',31500),('S4-Q18KL3QA','LG Dual Inverter AC 1.5 HP',27500),('S75Q','LG Soundbar S75Q',14500) on conflict do nothing;
insert into shift_logs (promoter_id, shoppers_engaged, closed_deals, step_ups, plus_ones)
select id, 18 + rn * 4, 5 + (rn % 4) * 2, 2 + rn % 3, 1 + rn % 2 from (select id, (row_number() over (order by pin_code))::int - 1 as rn from promoters) t on conflict do nothing;
-- demo leads only when the table is empty (h = hours since created, d = days since closed)
insert into stock_waitlist (promoter_id, branch_id, customer_name, customer_phone, model_code, status, source, created_at, matched_at, closed_at, closed_value_egp, followup_due_at)
select p.id, p.branch_id, v.cu, v.ph, v.m, v.st, v.src, now() - make_interval(hours => v.h),
  case when v.st = 'matched' then now() - make_interval(hours => v.h / 2) end,
  case when v.st = 'closed_won' then now() - make_interval(days => v.d) end,
  case when v.st = 'closed_won' then c.price_egp end,
  case when v.st = 'closed_won' then now() - make_interval(days => v.d) + interval '10 days' end
from (values ('Mohamed Amin','Tarek Mahmoud','01001112233','OLED65C46LA','matched','waitlist',3,null),('Mohamed Amin','Dina Farouk','01113334455','55UT80006LA','waiting','waitlist',48,null),
  ('Walid Alaa','Hany Selim','01009990011','S75Q','closed_won','walkin',300,11),('Mohamed Yehia','Aya Mansour','01113332211','75QNED86T6A','matched','waitlist',6,null),
  ('Ezzat','Hossam Gamal','01225556677','F4V5VYP2T','waiting','waitlist',70,null),('Amgad','Rania Sherif','01007778899','S4-Q18KL3QA','closed_won','waitlist',200,12),
  ('Walid El-Mawardy','Sara Ali','01114445566','43UT80006LA','closed_won','walkin',100,3),('Haitham Samy','Mahmoud Nabil','01550001122','75QNED86T6A','matched','waitlist',10,null),
  ('Ahmed Morsy','Karim Adel','01229998877','GN-B422SQCL','waiting','waitlist',90,null),('Shika','Mona Zaki','01008889900','S75Q','closed_won','waitlist',120,5)) v(pn, cu, ph, m, st, src, h, d)
join promoters p on p.full_name = v.pn join product_catalog c on c.model_code = v.m
where not exists (select 1 from stock_waitlist);
insert into branch_stock (branch_id, model_code, quantity)
select b.id, v.m, v.q from (values ('LGBS-ALM','OLED65C46LA',2),('LGBS-ALM','55UT80006LA',0),('SDG-ALM','75QNED86T6A',1),('SDG-ALM','F4V5VYP2T',0),
  ('BT-ALM','75QNED86T6A',1),('CRF-ALM','GN-B422SQCL',0),('CRF-ALM','S75Q',4)) v(bc, m, q) join branches b on b.branch_code = v.bc on conflict do nothing;
