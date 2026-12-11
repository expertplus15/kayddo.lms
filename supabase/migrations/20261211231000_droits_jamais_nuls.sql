-- Kayddo LMS — Lot 3, correctif : les fonctions de droits rendaient NULL (et non faux) hors impersonation.
-- En RLS cela vaut refus, mais dans une fonction « if not ... » cela laisserait passer.
-- Elles rendent désormais toujours vrai ou faux.
create or replace function private.has_permission(p_tenant uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.tenant_members m
    join public.role_permissions rp on rp.role_id = m.role_id
    where m.tenant_id = p_tenant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and rp.permission_key = p_permission
  ) or coalesce(p_tenant = private.impersonated_tenant() and exists (
    select 1 from public.role_permissions rp
    join public.roles r on r.id = rp.role_id
    where r.tenant_id is null and r.key = 'client_admin' and rp.permission_key = p_permission
  ), false);
$$;

create or replace function private.has_tenant_role(p_tenant uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.tenant_members m
    join public.roles r on r.id = m.role_id
    where m.tenant_id = p_tenant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and r.key = any (p_roles)
  ) or coalesce('client_admin' = any (p_roles) and p_tenant = private.impersonated_tenant(), false);
$$;

create or replace function private.is_tenant_member(p_tenant uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tenant_members m
    where m.tenant_id = p_tenant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  ) or coalesce(p_tenant = private.impersonated_tenant(), false);
$$;

create or replace function private.can_manage(p_tenant uuid, p_permission text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.is_platform_admin() or private.has_permission(p_tenant, p_permission), false);
$$;
