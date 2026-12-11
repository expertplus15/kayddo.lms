-- Kayddo LMS — Lot 2 : plans, modules inclus, quotas, prix, abonnements, factures, paiements,
-- coupons, compteurs d'usage, options, impersonation. Rien n'est codé en dur dans l'application.

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.plans (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z0-9_]+$'),
  mode        text not null check (mode in ('academic','formation')),
  label       jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  trial_days  int not null default 14 check (trial_days between 0 and 365),
  grace_days  int not null default 7 check (grace_days between 0 and 90),
  is_public   boolean not null default true,
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Modules inclus (clés des modules de l'application)
create table public.plan_features (
  plan_id    uuid not null references public.plans(id) on delete cascade,
  module_key text not null check (module_key ~ '^[a-z0-9-]+$'),
  primary key (plan_id, module_key)
);

-- Quotas : null = illimité
create table public.plan_limits (
  plan_id   uuid not null references public.plans(id) on delete cascade,
  limit_key text not null check (limit_key in ('max_users','max_courses','storage_gb','live_sessions_per_month','max_campuses')),
  value     int check (value is null or value >= 0),
  primary key (plan_id, limit_key)
);

create table public.prices (
  id          uuid primary key default gen_random_uuid(),
  plan_id     uuid not null references public.plans(id) on delete cascade,
  currency    text not null check (currency in ('USD','EUR','DJF')),
  interval    text not null check (interval in ('month','year')),
  amount      numeric(12,2) not null check (amount >= 0),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  constraint prices_unique unique (plan_id, currency, interval)
);
create index prices_plan_idx on public.prices(plan_id);

create table public.payment_providers (
  key        text primary key check (key ~ '^[a-z0-9_]+$'),
  label      text not null,
  is_enabled boolean not null default false,
  config     jsonb not null default '{}'::jsonb, -- réglages non secrets seulement ; les clés vont dans les secrets Supabase
  created_at timestamptz not null default now()
);

create table public.coupons (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique check (code = upper(code)),
  percent_off  numeric(5,2) check (percent_off > 0 and percent_off <= 100),
  amount_off   numeric(12,2) check (amount_off > 0),
  currency     text check (currency in ('USD','EUR','DJF')),
  valid_until  timestamptz,
  max_uses     int check (max_uses > 0),
  used_count   int not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  constraint coupons_one_kind check ((percent_off is null) <> (amount_off is null))
);

-- ---------------------------------------------------------------------------
-- Abonnements et facturation (par client)
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id                   uuid primary key default gen_random_uuid(),
  tenant_id            uuid not null references public.tenants(id) on delete cascade,
  plan_id              uuid not null references public.plans(id) on delete restrict,
  price_id             uuid references public.prices(id) on delete set null,
  status               text not null default 'trial' check (status in ('trial','active','grace','suspended','cancelled')),
  trial_ends_at        timestamptz,
  current_period_start timestamptz,
  current_period_end   timestamptz,
  grace_ends_at        timestamptz,
  cancelled_at         timestamptz,
  coupon_id            uuid references public.coupons(id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
-- un client peut avoir un abonnement Formation et un abonnement Académique
create index subscriptions_tenant_idx on public.subscriptions(tenant_id);
create index subscriptions_plan_idx on public.subscriptions(plan_id);
create index subscriptions_price_idx on public.subscriptions(price_id);
create index subscriptions_coupon_idx on public.subscriptions(coupon_id);

create table public.invoices (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references public.tenants(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  number          text not null unique,
  currency        text not null check (currency in ('USD','EUR','DJF')),
  amount          numeric(12,2) not null check (amount >= 0),
  status          text not null default 'open' check (status in ('draft','open','paid','void')),
  period_start    timestamptz,
  period_end      timestamptz,
  due_at          timestamptz,
  paid_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index invoices_tenant_idx on public.invoices(tenant_id);
create index invoices_subscription_idx on public.invoices(subscription_id);

create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants(id) on delete cascade,
  invoice_id    uuid references public.invoices(id) on delete set null,
  provider_key  text references public.payment_providers(key) on delete set null,
  provider_ref  text,
  currency      text not null check (currency in ('USD','EUR','DJF')),
  amount        numeric(12,2) not null check (amount >= 0),
  status        text not null default 'pending' check (status in ('pending','succeeded','failed','refunded')),
  created_at    timestamptz not null default now()
);
create index payments_tenant_idx on public.payments(tenant_id);
create index payments_invoice_idx on public.payments(invoice_id);
create index payments_provider_idx on public.payments(provider_key);

create table public.usage_counters (
  tenant_id  uuid not null references public.tenants(id) on delete cascade,
  limit_key  text not null,
  used       bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (tenant_id, limit_key)
);

-- Options : globales (tenant_id null) ou propres à un client
create table public.feature_flags (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid references public.tenants(id) on delete cascade,
  key        text not null check (key ~ '^[a-z0-9_.]+$'),
  enabled    boolean not null default false,
  created_at timestamptz not null default now(),
  constraint feature_flags_unique unique nulls not distinct (tenant_id, key)
);

create table public.impersonation_sessions (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid not null references auth.users(id) on delete cascade,
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  reason      text not null check (length(trim(reason)) >= 5),
  started_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '30 minutes',
  ended_at    timestamptz,
  constraint impersonation_max_duration check (expires_at <= started_at + interval '2 hours')
);
create index impersonation_admin_idx on public.impersonation_sessions(admin_id, ended_at);
create index impersonation_tenant_idx on public.impersonation_sessions(tenant_id);

create trigger plans_touch before update on public.plans
  for each row execute function private.touch_updated_at();
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function private.touch_updated_at();

alter table public.plans                  enable row level security;
alter table public.plan_features          enable row level security;
alter table public.plan_limits            enable row level security;
alter table public.prices                 enable row level security;
alter table public.payment_providers      enable row level security;
alter table public.coupons                enable row level security;
alter table public.subscriptions          enable row level security;
alter table public.invoices               enable row level security;
alter table public.payments               enable row level security;
alter table public.usage_counters         enable row level security;
alter table public.feature_flags          enable row level security;
alter table public.impersonation_sessions enable row level security;

revoke all on public.plans, public.plan_features, public.plan_limits, public.prices,
  public.payment_providers, public.coupons, public.subscriptions, public.invoices,
  public.payments, public.usage_counters, public.feature_flags, public.impersonation_sessions from anon;
