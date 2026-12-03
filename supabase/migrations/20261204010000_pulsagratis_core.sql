-- PULSAGRATIS CORE DATABASE
-- New tables only. Existing application tables are untouched.

create extension if not exists pgcrypto;

create table if not exists public.agent_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  agent_code text unique default (
    'PG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  ),
  status text not null default 'active'
    check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  category text not null
    check (category in ('pulsa', 'data', 'pln', 'game')),
  operator text,
  nominal text not null,
  selling_price numeric(14,2) not null check (selling_price > 0),
  provider_cost numeric(14,2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique default (
    'PGO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
  ),
  agent_id uuid not null references public.agent_profiles(user_id),
  product_id uuid not null references public.products(id),
  product_name text not null,
  product_sku text not null,
  target_number text not null,
  selling_price numeric(14,2) not null,
  status text not null default 'pending_payment'
    check (status in (
      'pending_payment',
      'paid',
      'processing',
      'success',
      'failed',
      'cancelled',
      'refunded'
    )),
  payment_provider text,
  payment_reference text,
  payment_url text,
  paid_at timestamptz,
  supplier_reference text,
  failure_reason text,
  fulfilled_at timestamptz,
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_agent_created_idx
  on public.orders(agent_id, created_at desc);

create index if not exists orders_status_idx
  on public.orders(status);

create index if not exists products_category_active_idx
  on public.products(category, is_active);

-- Automatically create an agent profile when a user registers.
create or replace function public.handle_new_agent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.agent_profiles(user_id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_agent on auth.users;

create trigger on_auth_user_created_agent
after insert on auth.users
for each row execute function public.handle_new_agent();

-- Public catalog can only show active products.
alter table public.products enable row level security;

drop policy if exists "Anyone can view active products" on public.products;
create policy "Anyone can view active products"
on public.products for select
using (is_active = true);

-- Agents can read only their own profile and orders.
alter table public.agent_profiles enable row level security;

drop policy if exists "Agents view own profile" on public.agent_profiles;
create policy "Agents view own profile"
on public.agent_profiles for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Agents update own profile" on public.agent_profiles;
create policy "Agents update own profile"
on public.agent_profiles for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

alter table public.orders enable row level security;

drop policy if exists "Agents view own orders" on public.orders;
create policy "Agents view own orders"
on public.orders for select
to authenticated
using (agent_id = (select auth.uid()));

-- Order creation must happen through the server-side RPC.
revoke insert, update, delete on public.orders from anon, authenticated;

create or replace function public.create_agent_order(
  p_product_id uuid,
  p_target_number text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_product public.products%rowtype;
  v_order_id uuid;
begin
  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if length(trim(coalesce(p_target_number, ''))) < 5 then
    raise exception 'Invalid destination number';
  end if;

  if not exists (
    select 1
    from public.agent_profiles
    where user_id = v_user_id
      and status = 'active'
  ) then
    raise exception 'Agent account is not active';
  end if;

  select *
  into v_product
  from public.products
  where id = p_product_id
    and is_active = true;

  if not found then
    raise exception 'Product is unavailable';
  end if;

  insert into public.orders (
    agent_id,
    product_id,
    product_name,
    product_sku,
    target_number,
    selling_price
  )
  values (
    v_user_id,
    v_product.id,
    v_product.name,
    v_product.sku,
    trim(p_target_number),
    v_product.selling_price
  )
  returning id into v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.create_agent_order(uuid, text) from public;
grant execute on function public.create_agent_order(uuid, text) to authenticated;

-- Initial demo catalog. These are not live supplier prices.
insert into public.products
  (sku, name, category, operator, nominal, selling_price)
values
  ('DEMO-TSEL-10', 'Telkomsel Pulsa', 'pulsa', 'Telkomsel', '10.000', 10700),
  ('DEMO-TSEL-25', 'Telkomsel Pulsa', 'pulsa', 'Telkomsel', '25.000', 25700),
  ('DEMO-XL-10', 'XL Pulsa', 'pulsa', 'XL', '10.000', 10800),
  ('DEMO-ISAT-10', 'Indosat Pulsa', 'pulsa', 'Indosat', '10.000', 10700),
  ('DEMO-TSEL-DATA-5', 'Telkomsel Data', 'data', 'Telkomsel', '5 GB / 30 Hari', 28500),
  ('DEMO-XL-DATA-5', 'XL Data', 'data', 'XL', '5 GB / 30 Hari', 22000),
  ('DEMO-PLN-20', 'Token PLN', 'pln', 'PLN', '20.000', 20500),
  ('DEMO-PLN-50', 'Token PLN', 'pln', 'PLN', '50.000', 50500),
  ('DEMO-GPLAY-50', 'Google Play', 'game', 'Google Play', '50.000', 55000),
  ('DEMO-GAME-86', 'Voucher Game', 'game', 'Game', '86 Diamonds', 16500)
on conflict (sku) do nothing;
