-- Kayddo LMS — Lot 3 : espace client.
-- Contexte du client (image, modules du plan, droits), réglages par l'administrateur client,
-- invitations avec lien, acceptation, garde du dernier administrateur, domaines personnalisés,
-- fichiers d'image (logo, photo de connexion). Tout reste isolé par client.

-- ---------------------------------------------------------------------------
-- Adresses réservées : jamais attribuées à un client
-- ---------------------------------------------------------------------------
alter table public.tenants add constraint tenants_slug_reserved
  check (slug not in ('console','www','api','admin','app','mail','static','auth','status','docs'));

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function private.try_uuid(p text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return p::uuid;
exception when others then
  return null;
end $$;

create or replace function private.current_plan(p_tenant uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select s.plan_id from public.subscriptions s
  where s.tenant_id = p_tenant and s.status <> 'cancelled'
  order by s.created_at desc limit 1;
$$;

create or replace function private.can_manage(p_tenant uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_platform_admin() or private.has_permission(p_tenant, p_permission);
$$;

revoke all on function private.try_uuid(text), private.current_plan(uuid), private.can_manage(uuid, text) from public, anon;
grant execute on function private.try_uuid(text), private.current_plan(uuid), private.can_manage(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Avant connexion : seuls les domaines vérifiés mènent à un client
-- ---------------------------------------------------------------------------
create or replace function public.resolve_tenant(p_hostname text)
returns table (
  slug text, name text, short_name text, default_locale text,
  formation_enabled boolean, academic_enabled boolean,
  logo_url text, accent_color text, login_photo_url text, login_tagline jsonb
)
language sql stable security definer set search_path = '' as $$
  select t.slug, t.name, t.short_name, t.default_locale,
         t.formation_enabled, t.academic_enabled,
         b.logo_url, coalesce(b.accent_color, '#14A37F'), b.login_photo_url,
         coalesce(b.login_tagline, '{}'::jsonb)
  from public.tenant_domains d
  join public.tenants t on t.id = d.tenant_id
  left join public.tenant_branding b on b.tenant_id = t.id
  where d.hostname = lower(p_hostname)
    and d.verified_at is not null
    and t.status <> 'cancelled'
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Contexte d'un client pour l'interface (membres, ou super admin)
-- ---------------------------------------------------------------------------
create or replace function public.tenant_context(p_tenant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_plan uuid;
  v_admin boolean;
  v_result jsonb;
begin
  if not (private.is_platform_admin() or private.is_tenant_member(p_tenant)) then
    raise exception 'Accès refusé à ce client' using errcode = '42501';
  end if;
  v_plan := private.current_plan(p_tenant);
  v_admin := private.is_platform_admin() or private.has_tenant_role(p_tenant, array['client_admin']);

  select jsonb_build_object(
    'tenant', jsonb_build_object(
      'id', t.id, 'slug', t.slug, 'name', t.name, 'short_name', t.short_name, 'status', t.status,
      'default_locale', t.default_locale,
      'formation_enabled', t.formation_enabled, 'academic_enabled', t.academic_enabled),
    'branding', jsonb_build_object(
      'logo_url', b.logo_url, 'accent_color', coalesce(b.accent_color, '#14A37F'),
      'login_photo_url', b.login_photo_url, 'login_tagline', coalesce(b.login_tagline, '{}'::jsonb)),
    'plan', (select jsonb_build_object('id', p.id, 'key', p.key, 'mode', p.mode, 'label', p.label)
             from public.plans p where p.id = v_plan),
    'modules', coalesce((select jsonb_agg(f.module_key order by f.module_key)
                         from public.plan_features f where f.plan_id = v_plan), '[]'::jsonb),
    'roles', coalesce((select jsonb_agg(distinct r.key)
                       from public.tenant_members m join public.roles r on r.id = m.role_id
                       where m.tenant_id = p_tenant and m.user_id = (select auth.uid()) and m.status = 'active'),
                      '[]'::jsonb),
    'permissions', case when v_admin then
                     coalesce((select jsonb_agg(rp.permission_key order by rp.permission_key)
                               from public.role_permissions rp join public.roles r on r.id = rp.role_id
                               where r.tenant_id is null and r.key = 'client_admin'), '[]'::jsonb)
                   else
                     coalesce((select jsonb_agg(distinct rp.permission_key)
                               from public.tenant_members m join public.role_permissions rp on rp.role_id = m.role_id
                               where m.tenant_id = p_tenant and m.user_id = (select auth.uid()) and m.status = 'active'),
                              '[]'::jsonb)
                   end,
    'is_admin', v_admin
  ) into v_result
  from public.tenants t
  left join public.tenant_branding b on b.tenant_id = t.id
  where t.id = p_tenant;

  -- abonnement, quotas et consommation : réservés à l'administrateur
  if v_admin then
    v_result := v_result || jsonb_build_object(
      'subscription', (select jsonb_build_object(
                         'id', s.id, 'status', s.status, 'trial_ends_at', s.trial_ends_at,
                         'current_period_end', s.current_period_end, 'grace_ends_at', s.grace_ends_at)
                       from public.subscriptions s where s.tenant_id = p_tenant and s.status <> 'cancelled'
                       order by s.created_at desc limit 1),
      'limits', coalesce((select jsonb_object_agg(l.limit_key, l.value)
                          from public.plan_limits l where l.plan_id = v_plan), '{}'::jsonb),
      'usage', coalesce((select jsonb_object_agg(u.limit_key, u.used)
                         from public.usage_counters u where u.tenant_id = p_tenant), '{}'::jsonb),
      'pending_invitations', (select count(*) from public.invitations i
                              where i.tenant_id = p_tenant and i.accepted_at is null and i.expires_at > now())
    );
  end if;
  return v_result;
end $$;
revoke all on function public.tenant_context(uuid) from public, anon;
grant execute on function public.tenant_context(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Réglages de l'établissement par l'administrateur client
-- (nom, nom court, langue par défaut ; les modes et le statut restent à la console)
-- ---------------------------------------------------------------------------
create or replace function public.client_update_tenant(
  p_tenant uuid, p_name text, p_short_name text, p_default_locale text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_manage(p_tenant, 'tenant.settings.manage') then
    raise exception 'Réservé à l''administrateur du client' using errcode = '42501';
  end if;
  if p_default_locale not in ('fr','en','ar') then
    raise exception 'Langue inconnue';
  end if;
  update public.tenants
     set name = trim(p_name),
         short_name = nullif(trim(p_short_name), ''),
         default_locale = p_default_locale
   where id = p_tenant;
end $$;
revoke all on function public.client_update_tenant(uuid, text, text, text) from public, anon;
grant execute on function public.client_update_tenant(uuid, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Invitations : lien à partager, quota vérifié dès l'invitation
-- ---------------------------------------------------------------------------
create or replace function public.invite_member(p_tenant uuid, p_email text, p_role uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
  v_role_tenant uuid;
  v_limit int;
  v_used int;
  v_token text;
begin
  if not private.can_manage(p_tenant, 'members.manage') then
    raise exception 'Réservé à l''administrateur du client' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'INVALID_EMAIL: adresse invalide';
  end if;
  select r.tenant_id into v_role_tenant from public.roles r where r.id = p_role;
  if not found or coalesce(v_role_tenant, p_tenant) <> p_tenant then
    raise exception 'Rôle inconnu pour ce client' using errcode = '42501';
  end if;
  if exists (select 1 from public.tenant_members m join public.profiles pr on pr.id = m.user_id
             where m.tenant_id = p_tenant and pr.email = v_email and m.role_id = p_role) then
    raise exception 'ALREADY_MEMBER: cette personne a déjà ce rôle';
  end if;

  -- quota : membres actuels + invitations en attente pour de nouvelles personnes
  v_limit := private.tenant_limit(p_tenant, 'max_users');
  if v_limit is not null
     and not exists (select 1 from public.tenant_members m join public.profiles pr on pr.id = m.user_id
                     where m.tenant_id = p_tenant and pr.email = v_email) then
    select (select count(distinct m.user_id) from public.tenant_members m where m.tenant_id = p_tenant)
         + (select count(distinct i.email) from public.invitations i
            where i.tenant_id = p_tenant and i.accepted_at is null and i.expires_at > now() and i.email <> v_email
              and not exists (select 1 from public.tenant_members m join public.profiles pr on pr.id = m.user_id
                              where m.tenant_id = p_tenant and pr.email = i.email))
      into v_used;
    if v_used >= v_limit then
      raise exception 'QUOTA_MAX_USERS: limite de % utilisateurs atteinte pour ce plan', v_limit;
    end if;
  end if;

  -- une seule invitation en attente par adresse et par rôle : la nouvelle remplace l'ancienne
  delete from public.invitations
   where tenant_id = p_tenant and email = v_email and role_id = p_role and accepted_at is null;

  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.invitations (tenant_id, email, role_id, token_hash, invited_by)
  values (p_tenant, v_email, p_role, encode(extensions.digest(v_token, 'sha256'), 'hex'), auth.uid());
  return v_token;
end $$;
revoke all on function public.invite_member(uuid, text, uuid) from public, anon;
grant execute on function public.invite_member(uuid, text, uuid) to authenticated;

-- Aperçu d'une invitation à partir du lien (avant connexion)
create or replace function public.invitation_preview(p_token text)
returns table (tenant_name text, tenant_slug text, email text, role_label jsonb, expired boolean, accepted boolean)
language sql stable security definer set search_path = '' as $$
  select t.name, t.slug, i.email, r.label, i.expires_at <= now(), i.accepted_at is not null
  from public.invitations i
  join public.tenants t on t.id = i.tenant_id
  join public.roles r on r.id = i.role_id
  where i.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and t.status <> 'cancelled'
  limit 1;
$$;
revoke all on function public.invitation_preview(text) from public;
grant execute on function public.invitation_preview(text) to anon, authenticated;

-- Accepter une invitation : le lien ET l'adresse confirmée du compte doivent correspondre
create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_inv record;
  v_email text;
  v_confirmed timestamptz;
begin
  select lower(u.email), u.email_confirmed_at into v_email, v_confirmed
  from auth.users u where u.id = auth.uid();
  if v_email is null then
    raise exception 'Connexion requise' using errcode = '42501';
  end if;

  select i.* into v_inv from public.invitations i
   where i.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if not found or v_inv.expires_at <= now() then
    raise exception 'INVITATION_INVALID: lien inconnu ou expiré';
  end if;
  if v_inv.email <> v_email then
    raise exception 'INVITATION_EMAIL_MISMATCH: cette invitation est pour une autre adresse';
  end if;
  if v_confirmed is null then
    raise exception 'EMAIL_UNCONFIRMED: confirmez d''abord votre adresse';
  end if;
  if v_inv.accepted_at is null then
    insert into public.tenant_members (tenant_id, user_id, role_id)
    values (v_inv.tenant_id, auth.uid(), v_inv.role_id)
    on conflict (tenant_id, user_id, role_id) do nothing;
    update public.invitations set accepted_at = now() where id = v_inv.id;
  end if;
  return v_inv.tenant_id;
end $$;
revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- À la connexion : accepter les invitations en attente pour son adresse confirmée
create or replace function public.accept_my_invitations()
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_inv record;
  v_email text;
  v_n int := 0;
begin
  select lower(u.email) into v_email from auth.users u
   where u.id = auth.uid() and u.email_confirmed_at is not null;
  if v_email is null then return 0; end if;
  for v_inv in
    select i.id, i.tenant_id, i.role_id from public.invitations i
     where i.email = v_email and i.accepted_at is null and i.expires_at > now()
  loop
    begin
      insert into public.tenant_members (tenant_id, user_id, role_id)
      values (v_inv.tenant_id, auth.uid(), v_inv.role_id)
      on conflict (tenant_id, user_id, role_id) do nothing;
      update public.invitations set accepted_at = now() where id = v_inv.id;
      v_n := v_n + 1;
    exception when others then
      null; -- quota atteint : l'invitation reste en attente
    end;
  end loop;
  return v_n;
end $$;
revoke all on function public.accept_my_invitations() from public, anon;
grant execute on function public.accept_my_invitations() to authenticated;

-- ---------------------------------------------------------------------------
-- Garde : un client garde toujours au moins un administrateur actif
-- (le super admin peut passer outre ; la suppression d'un client entier reste possible)
-- ---------------------------------------------------------------------------
create or replace function private.keep_last_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_admin_role uuid;
begin
  if private.is_platform_admin() and private.impersonated_tenant() is distinct from old.tenant_id then
    return coalesce(new, old);
  end if;
  if not exists (select 1 from public.tenants where id = old.tenant_id) then
    return coalesce(new, old);
  end if;
  select id into v_admin_role from public.roles where tenant_id is null and key = 'client_admin';
  if old.role_id <> v_admin_role or old.status <> 'active' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.role_id = v_admin_role and new.status = 'active' then
    return new;
  end if;
  if not exists (select 1 from public.tenant_members m
                 where m.tenant_id = old.tenant_id and m.role_id = v_admin_role
                   and m.status = 'active' and m.id <> old.id) then
    raise exception 'LAST_ADMIN: un client doit garder au moins un administrateur actif';
  end if;
  return coalesce(new, old);
end $$;
revoke all on function private.keep_last_admin() from public, anon, authenticated;

create trigger tenant_members_keep_admin
  before update or delete on public.tenant_members
  for each row execute function private.keep_last_admin();

-- ---------------------------------------------------------------------------
-- Domaines personnalisés : demandés par le client, vérifiés par le super admin
-- ---------------------------------------------------------------------------
create or replace function public.request_custom_domain(p_tenant uuid, p_hostname text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_host text := lower(trim(p_hostname));
  v_id uuid;
begin
  if not private.can_manage(p_tenant, 'tenant.settings.manage') then
    raise exception 'Réservé à l''administrateur du client' using errcode = '42501';
  end if;
  if v_host !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$' then
    raise exception 'INVALID_DOMAIN: adresse invalide';
  end if;
  if v_host = 'kayddo.com' or v_host like '%.kayddo.com' then
    raise exception 'RESERVED_DOMAIN: les adresses kayddo.com sont attribuées par Kayddo';
  end if;
  insert into public.tenant_domains (tenant_id, hostname, is_primary, verified_at)
  values (p_tenant, v_host, false, null)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.request_custom_domain(uuid, text) from public, anon;
grant execute on function public.request_custom_domain(uuid, text) to authenticated;

create or replace function public.remove_custom_domain(p_domain uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_row public.tenant_domains;
begin
  select * into v_row from public.tenant_domains where id = p_domain;
  if not found or not private.can_manage(v_row.tenant_id, 'tenant.settings.manage') then
    raise exception 'Réservé à l''administrateur du client' using errcode = '42501';
  end if;
  if v_row.is_primary or v_row.hostname like '%.kayddo.com' then
    raise exception 'Cette adresse est gérée par Kayddo';
  end if;
  delete from public.tenant_domains where id = p_domain;
end $$;
revoke all on function public.remove_custom_domain(uuid) from public, anon;
grant execute on function public.remove_custom_domain(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Fichiers d'image du client : dossier <tenant_id>/ dans le stockage « tenant-assets »
-- Lecture publique (logo affiché avant connexion), écriture par l'administrateur du client.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tenant-assets', 'tenant-assets', true, 2097152,
        array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do nothing;

create policy tenant_assets_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'tenant-assets'
              and private.can_manage(private.try_uuid((storage.foldername(name))[1]), 'tenant.branding.manage'));
create policy tenant_assets_update on storage.objects
  for update to authenticated
  using (bucket_id = 'tenant-assets'
         and private.can_manage(private.try_uuid((storage.foldername(name))[1]), 'tenant.branding.manage'))
  with check (bucket_id = 'tenant-assets'
              and private.can_manage(private.try_uuid((storage.foldername(name))[1]), 'tenant.branding.manage'));
create policy tenant_assets_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'tenant-assets'
         and private.can_manage(private.try_uuid((storage.foldername(name))[1]), 'tenant.branding.manage'));
