-- Kayddo LMS — Lot 1 : socle multi-client (plateforme + socle commun)
-- Isolation stricte : chaque table métier porte tenant_id, la base filtre par RLS.
-- Super admin unique : expertplus15@gmail.com (table platform_admins, modifiable par migration seulement).

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Plateforme
-- ---------------------------------------------------------------------------
create table public.platform_admins (
  email      text primary key check (email = lower(email)),
  user_id    uuid unique references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.platform_admins is
  'Super admin de la plateforme. Modifiable uniquement par migration (aucune politique d''écriture).';

create table public.tenants (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{0,48}[a-z0-9])?$'),
  name              text not null check (length(name) between 2 and 160),
  short_name        text,
  status            text not null default 'trial'
                      check (status in ('trial','active','grace','suspended','cancelled')),
  default_locale    text not null default 'fr' check (default_locale in ('fr','en','ar')),
  formation_enabled boolean not null default false,
  academic_enabled  boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on table public.tenants is 'Clients (établissements) de Kayddo LMS. Modes Formation et Académique activés par client.';

create table public.tenant_domains (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  hostname    text not null unique check (hostname = lower(hostname) and hostname ~ '^[a-z0-9.-]+$'),
  is_primary  boolean not null default false,
  verified_at timestamptz,
  created_at  timestamptz not null default now()
);
create index tenant_domains_tenant_idx on public.tenant_domains(tenant_id);
create unique index tenant_domains_one_primary on public.tenant_domains(tenant_id) where is_primary;

create table public.tenant_branding (
  tenant_id       uuid primary key references public.tenants(id) on delete cascade,
  logo_url        text,
  accent_color    text not null default '#14A37F' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  login_photo_url text,
  login_tagline   jsonb not null default '{}'::jsonb,
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Socle commun : profils, rôles, permissions, membres, invitations
-- ---------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  full_name  text,
  avatar_url text,
  locale     text check (locale in ('fr','en','ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.permissions (
  key         text primary key check (key ~ '^[a-z_]+(\.[a-z_]+)*$'),
  label       jsonb not null default '{}'::jsonb
);

create table public.roles (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid references public.tenants(id) on delete cascade, -- null = rôle modèle de la plateforme
  key        text not null check (key ~ '^[a-z_]+$'),
  label      jsonb not null default '{}'::jsonb,
  mode       text not null default 'both' check (mode in ('both','academic','formation')),
  is_system  boolean not null default false,
  created_at timestamptz not null default now(),
  constraint roles_tenant_key_unique unique nulls not distinct (tenant_id, key)
);
create index roles_tenant_idx on public.roles(tenant_id);

create table public.role_permissions (
  role_id        uuid not null references public.roles(id) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_id, permission_key)
);

create table public.tenant_members (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references public.tenants(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role_id    uuid not null references public.roles(id) on delete restrict,
  status     text not null default 'active' check (status in ('invited','active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tenant_members_unique unique (tenant_id, user_id, role_id)
);
create index tenant_members_user_idx on public.tenant_members(user_id);
create index tenant_members_tenant_idx on public.tenant_members(tenant_id);
create index tenant_members_role_idx on public.tenant_members(role_id);

create table public.invitations (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  email       text not null check (email = lower(email)),
  role_id     uuid not null references public.roles(id) on delete cascade,
  token_hash  text not null unique,
  invited_by  uuid references auth.users(id) on delete set null,
  expires_at  timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  created_at  timestamptz not null default now()
);
create index invitations_tenant_idx on public.invitations(tenant_id);
create index invitations_role_idx on public.invitations(role_id);
create index invitations_invited_by_idx on public.invitations(invited_by);

-- ---------------------------------------------------------------------------
-- Journal d'audit (ajout seul)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id              bigint generated always as identity primary key,
  occurred_at     timestamptz not null default now(),
  actor_id        uuid,
  actor_email     text,
  impersonated_by uuid,
  tenant_id       uuid,
  action          text not null check (action in ('INSERT','UPDATE','DELETE')),
  table_name      text not null,
  record_id       text,
  old_data        jsonb,
  new_data        jsonb
);
create index audit_log_tenant_idx on public.audit_log(tenant_id, occurred_at desc);

-- updated_at
create trigger tenants_touch before update on public.tenants
  for each row execute function private.touch_updated_at();
create trigger tenant_branding_touch before update on public.tenant_branding
  for each row execute function private.touch_updated_at();
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger tenant_members_touch before update on public.tenant_members
  for each row execute function private.touch_updated_at();

-- RLS activée dès la création ; politiques dans la migration suivante
alter table public.platform_admins  enable row level security;
alter table public.tenants          enable row level security;
alter table public.tenant_domains   enable row level security;
alter table public.tenant_branding  enable row level security;
alter table public.profiles         enable row level security;
alter table public.permissions      enable row level security;
alter table public.roles            enable row level security;
alter table public.role_permissions enable row level security;
alter table public.tenant_members   enable row level security;
alter table public.invitations      enable row level security;
alter table public.audit_log        enable row level security;
