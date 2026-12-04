-- Pedidos de BRILLÉA BEAUTY.
-- La clave anónima no puede leer ni escribir estas tablas.
-- El rol service_role (solo en Edge Functions) salta la RLS.
-- Un administrador entra con Supabase Auth y app_metadata.role = admin.

create extension if not exists pgcrypto;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_ref text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'cancelled', 'refund_requested', 'refunded')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'failed', 'refunded', 'partially_refunded')),
  payment_provider text,
  stripe_session_id text unique,
  stripe_payment_intent text,
  stripe_checkout_url text,
  amount_total_cents integer not null check (amount_total_cents >= 0),
  currency text not null default 'eur' check (currency = 'eur'),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  shipping jsonb not null,
  items jsonb not null,
  totals jsonb not null,
  idempotency_key text not null unique,
  supplier_status text not null default 'not_started'
    check (supplier_status in ('not_started', 'blocked', 'submitting', 'ready_manual', 'submitted', 'confirmed', 'confirmed_manual', 'failed')),
  supplier_reference text,
  supplier_response jsonb,
  tracking_number text,
  tracking_url text,
  fulfillment_status text not null default 'unfulfilled'
    check (fulfillment_status in ('unfulfilled', 'processing', 'shipped', 'cancelled', 'return_requested', 'returned')),
  admin_note text,
  paid_at timestamptz,
  marketing_opt_in boolean not null default false,
  ip_hash text
);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  created_at timestamptz not null default now(),
  actor text not null,
  action text not null,
  detail jsonb not null default '{}'::jsonb
);

create table public.lookup_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index orders_email_created_idx on public.orders (customer_email, created_at desc);
create index orders_payment_idx on public.orders (payment_status, created_at desc);
create index order_events_order_idx on public.order_events (order_id, created_at desc);
create index lookup_attempts_ip_idx on public.lookup_attempts (ip_hash, created_at desc);

create or replace function public.touch_order()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger orders_touch
before update on public.orders
for each row execute function public.touch_order();

create or replace function public.orders_guard()
returns trigger
language plpgsql
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;
  if not public.is_admin() then
    raise exception 'Solo un administrador puede modificar un pedido';
  end if;
  if new.payment_status is distinct from old.payment_status
    or new.supplier_status is distinct from old.supplier_status
    or new.items is distinct from old.items
    or new.totals is distinct from old.totals
    or new.amount_total_cents is distinct from old.amount_total_cents
    or new.stripe_session_id is distinct from old.stripe_session_id
    or new.stripe_payment_intent is distinct from old.stripe_payment_intent
    or new.public_ref is distinct from old.public_ref
    or new.id is distinct from old.id
    or new.idempotency_key is distinct from old.idempotency_key
    or new.created_at is distinct from old.created_at
    or new.paid_at is distinct from old.paid_at
    or new.status is distinct from old.status
  then
    raise exception 'Ese campo solo lo actualiza el servidor';
  end if;
  return new;
end;
$$;

create trigger orders_guard
before update on public.orders
for each row execute function public.orders_guard();

create or replace function public.log_order_admin_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;
  if new.fulfillment_status is distinct from old.fulfillment_status
    or new.tracking_number is distinct from old.tracking_number
    or new.tracking_url is distinct from old.tracking_url
    or new.admin_note is distinct from old.admin_note
  then
    insert into public.order_events (order_id, actor, action, detail)
    values (
      new.id,
      coalesce(auth.jwt() ->> 'email', 'admin'),
      'admin_update',
      jsonb_build_object(
        'fulfillment_status', new.fulfillment_status,
        'tracking_number', new.tracking_number
      )
    );
  end if;
  return new;
end;
$$;

create trigger orders_log_admin
after update on public.orders
for each row execute function public.log_order_admin_update();

alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.lookup_attempts enable row level security;

revoke all on public.orders from anon;
revoke all on public.order_events from anon;
revoke all on public.lookup_attempts from anon, authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_events to authenticated;

create policy orders_admin_select on public.orders
for select to authenticated
using (public.is_admin());

create policy orders_admin_update on public.orders
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy events_admin_select on public.order_events
for select to authenticated
using (public.is_admin());
