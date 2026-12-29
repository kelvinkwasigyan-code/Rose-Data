-- Rose Data PostgreSQL / Supabase Schema

create table if not exists public.bundles (
  id text primary key,
  network text not null check (network in ('MTN', 'Telecel', 'AT')),
  volume text not null,
  wholesale_cost_ghs numeric(10, 2) not null default 0,
  price_ghs numeric(10, 2) not null check (price_ghs > 0),
  validity text not null,
  tagline text not null,
  in_stock boolean not null default true,
  popular boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  tracking_code text unique not null,
  network text not null check (network in ('MTN', 'Telecel', 'AT')),
  bundle_id text not null,
  bundle_volume text not null,
  wholesale_cost_ghs numeric(10, 2) not null default 0,
  price_ghs numeric(10, 2) not null check (price_ghs > 0),
  recipient_phone text not null,
  recipient_name text,
  gift_note text,
  payment_method text not null check (payment_method in ('MoMo', 'Paystack', 'Wallet')),
  payment_reference text,
  provider_reference text,
  supplier text not null default 'Bundle Server',
  admin_note text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'processing', 'placed', 'confirmed', 'dispatched', 'delivered', 'failed', 'refunded')),
  estimated_delivery text not null default 'Arriving in ~45 seconds',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percent', 'flat')),
  discount_value numeric(10, 2) not null check (discount_value > 0),
  active boolean not null default true,
  expires_at date,
  usage_limit integer,
  used_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id text primary key default 'default',
  marquee_text text not null default 'Instant delivery on most orders • MTN, Telecel & AT non-expiry bundles • Pay easily with MoMo or Paystack • Live RD tracking with every purchase • Automated top-ups 24/7',
  marquee_enabled boolean not null default true,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'We are performing brief scheduled maintenance. Order tracking remains online.',
  paystack_fee_mode text not null default 'absorb' check (paystack_fee_mode in ('absorb', 'pass_to_customer')),
  telegram_chat_id text,
  alert_email text,
  alert_new_paid boolean not null default true,
  alert_failed boolean not null default true,
  alert_security boolean not null default true,
  alert_low_stock boolean not null default true,
  dispatch_locked boolean not null default false,
  dispatch_lock_reason text not null default 'Fulfillment temporarily paused for maintenance.',
  admin_password_hash text,
  admin_pin_hash text,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  action text not null,
  target text not null,
  details text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.webhook_logs (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('paystack', 'bundle-server')),
  event text not null,
  reference text not null,
  tracking_code text,
  status text not null,
  outcome text not null,
  payload_summary text,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_sessions (
  id text primary key,
  actor_email text not null,
  ip_address text not null default 'local',
  user_agent text not null default 'Browser',
  revoked boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists orders_tracking_code_idx on public.orders (tracking_code);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

create table if not exists public.network_statuses (
  network text primary key check (network in ('MTN', 'Telecel', 'AT')),
  status text not null default 'Fast' check (status in ('Fast', 'Normal', 'Delayed', 'Paused')),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  priority text not null default 'info' check (priority in ('info', 'important')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 1,
  reset_at timestamptz not null
);

-- Enable Row Level Security on all tables
alter table public.bundles enable row level security;
alter table public.orders enable row level security;
alter table public.network_statuses enable row level security;
alter table public.announcements enable row level security;
alter table public.promo_codes enable row level security;
alter table public.store_settings enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.webhook_logs enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.rate_limits enable row level security;

-- Grant privileges to Supabase API roles
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on all tables in schema public to postgres, service_role;
grant all privileges on all sequences in schema public to postgres, service_role;
grant select on public.bundles, public.network_statuses, public.announcements to anon, authenticated;

-- Public read policies (bundles, network_statuses, active announcements)
drop policy if exists "Public can read active bundles" on public.bundles;
create policy "Public can read active bundles"
  on public.bundles for select
  using (active = true);

drop policy if exists "Public can read network statuses" on public.network_statuses;
create policy "Public can read network statuses"
  on public.network_statuses for select
  using (true);

drop policy if exists "Public can read active announcements" on public.announcements;
create policy "Public can read active announcements"
  on public.announcements for select
  using (active = true);

-- Seed default network statuses
insert into public.network_statuses (network, status)
values
  ('MTN', 'Fast'),
  ('Telecel', 'Normal'),
  ('AT', 'Delayed')
on conflict (network) do nothing;

-- Idempotent upgrades for existing databases
alter table public.bundles
  add column if not exists wholesale_cost_ghs numeric(10, 2) not null default 0;

alter table public.bundles
  add column if not exists in_stock boolean not null default true;

alter table public.store_settings
  add column if not exists admin_pin_hash text;

alter table public.network_statuses
  drop constraint if exists network_statuses_status_check;

alter table public.network_statuses
  add constraint network_statuses_status_check
  check (status in ('Fast', 'Normal', 'Delayed', 'Paused'));

-- Seed curated Rose Data bundles
insert into public.bundles (id, network, volume, price_ghs, validity, tagline, popular)
values
  ('mtn-1gb', 'MTN', '1 GB', 6.00, '90 Days', 'Light browsing, WhatsApp & daily essentials', false),
  ('mtn-3gb', 'MTN', '3 GB', 16.50, '90 Days', 'Smooth social feeds, music & video calls', false),
  ('mtn-5gb', 'MTN', '5 GB', 25.00, '90 Days', 'Our best-selling everyday MTN data pack', true),
  ('mtn-10gb', 'MTN', '10 GB', 46.00, '90 Days', 'Heavy streaming, remote work & cloud sync', false),
  ('telecel-2gb', 'Telecel', '2 GB', 11.00, '30 Days', 'Reliable everyday browsing on Telecel', false),
  ('telecel-5gb', 'Telecel', '5 GB', 24.00, '30 Days', 'High-speed reels, FaceTime & downloads', true),
  ('telecel-12gb', 'Telecel', '12 GB', 52.00, '30 Days', 'Extended monthly data for creators & study', false),
  ('at-2gb', 'AT', '2 GB', 9.50, '90 Days', 'Crisp value pack with zero expiry pressure', false),
  ('at-5gb', 'AT', '5 GB', 21.00, '90 Days', 'Effortless streaming & weekend bingeing', true),
  ('at-15gb', 'AT', '15 GB', 56.00, '90 Days', 'Generous high-capacity bundle for power users', false)
on conflict (id) do nothing;