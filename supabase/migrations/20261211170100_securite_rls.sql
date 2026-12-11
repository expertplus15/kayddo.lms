-- Kayddo LMS — Lot 1 : fonctions de sécurité, RLS, audit, droits, données de départ.

-- ---------------------------------------------------------------------------
-- Fonctions d'accès (schéma privé, non exposé par l'API)
-- ---------------------------------------------------------------------------
create or replace function private.is_platform_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.platform_admins pa
    where pa.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_tenant_member(p_tenant uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tenant_members m
    where m.tenant_id = p_tenant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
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
  );
$$;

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
  );
$$;

create or replace function private.shares_tenant_with(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.tenant_members me
    join public.tenant_members other on other.tenant_id = me.tenant_id
    where me.user_id = (select auth.uid())
      and me.status = 'active'
      and other.user_id = p_user
  );
$$;

create or replace function private.role_tenant(p_role uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select r.tenant_id from public.roles r where r.id = p_role;
$$;

create or replace function private.role_is_system(p_role uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select r.is_system from public.roles r where r.id = p_role), false);
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Compte créé : profil + rattachement du super admin (adresse confirmée seulement)
-- ---------------------------------------------------------------------------
create or replace function private.handle_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(new.email), new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do update set email = excluded.email;

  if new.email_confirmed_at is not null then
    update public.platform_admins
       set user_id = new.id
     where email = lower(new.email)
       and (user_id is null or user_id = new.id);
  end if;
  return new;
end $$;
revoke all on function private.handle_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_auth_user();

create trigger on_auth_user_updated
  after update of email, email_confirmed_at on auth.users
  for each row execute function private.handle_auth_user();

-- ---------------------------------------------------------------------------
-- Journal d'audit
-- ---------------------------------------------------------------------------
create or replace function private.write_audit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_tenant uuid;
begin
  v_tenant := case
    when tg_table_name = 'tenants' then (v_row ->> 'id')::uuid
    when v_row ? 'tenant_id' then nullif(v_row ->> 'tenant_id', '')::uuid
    when tg_table_name = 'role_permissions' then private.role_tenant((v_row ->> 'role_id')::uuid)
  end;
  -- les jetons d'invitation ne sont jamais journalisés
  v_old := v_old - 'token_hash';
  v_new := v_new - 'token_hash';
  insert into public.audit_log (actor_id, actor_email, tenant_id, action, table_name, record_id, old_data, new_data)
  values (
    auth.uid(),
    nullif(auth.jwt() ->> 'email', ''),
    v_tenant,
    tg_op,
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'tenant_id', v_row ->> 'email', v_row ->> 'role_id'),
    v_old,
    v_new
  );
  return null;
end $$;
revoke all on function private.write_audit() from public, anon, authenticated;

create or replace function private.forbid_audit_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'audit_log est en ajout seul';
end $$;

create trigger audit_log_append_only
  before update or delete on public.audit_log
  for each row execute function private.forbid_audit_change();

do $$
declare t text;
begin
  foreach t in array array['platform_admins','tenants','tenant_domains','tenant_branding',
                           'roles','role_permissions','tenant_members','invitations']
  loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function private.write_audit()', t || '_audit', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Droits de base : rien pour anon, écriture limitée pour authenticated
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

revoke insert, update, delete, truncate on public.platform_admins from authenticated;
revoke insert, update, delete, truncate on public.audit_log from authenticated;
revoke insert, update, delete, truncate on public.permissions from authenticated;
revoke insert, delete, truncate on public.profiles from authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, locale) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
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

-- platform_admins : chacun voit seulement sa propre ligne ; aucune écriture par l'API
create policy platform_admins_select_self on public.platform_admins
  for select to authenticated using (user_id = (select auth.uid()));

-- tenants : lecture par ses membres ou le super admin ; écriture par le super admin
create policy tenants_select on public.tenants
  for select to authenticated
  using ((select private.is_platform_admin()) or (select private.is_tenant_member(id)));
create policy tenants_admin_insert on public.tenants
  for insert to authenticated with check ((select private.is_platform_admin()));
create policy tenants_admin_update on public.tenants
  for update to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
create policy tenants_admin_delete on public.tenants
  for delete to authenticated using ((select private.is_platform_admin()));

-- tenant_domains
create policy tenant_domains_select on public.tenant_domains
  for select to authenticated
  using ((select private.is_platform_admin()) or (select private.is_tenant_member(tenant_id)));
create policy tenant_domains_admin_insert on public.tenant_domains
  for insert to authenticated with check ((select private.is_platform_admin()));
create policy tenant_domains_admin_update on public.tenant_domains
  for update to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
create policy tenant_domains_admin_delete on public.tenant_domains
  for delete to authenticated using ((select private.is_platform_admin()));

-- tenant_branding : l'administrateur client règle son image
create policy tenant_branding_select on public.tenant_branding
  for select to authenticated
  using ((select private.is_platform_admin()) or (select private.is_tenant_member(tenant_id)));
create policy tenant_branding_insert on public.tenant_branding
  for insert to authenticated with check ((select private.is_platform_admin()));
create policy tenant_branding_update on public.tenant_branding
  for update to authenticated
  using ((select private.is_platform_admin()) or (select private.has_tenant_role(tenant_id, array['client_admin'])))
  with check ((select private.is_platform_admin()) or (select private.has_tenant_role(tenant_id, array['client_admin'])));
create policy tenant_branding_delete on public.tenant_branding
  for delete to authenticated using ((select private.is_platform_admin()));

-- profiles : soi-même, le super admin, ou une personne du même client
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid())
         or (select private.is_platform_admin())
         or private.shares_tenant_with(id));
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- permissions : catalogue en lecture
create policy permissions_select on public.permissions
  for select to authenticated using (true);

-- roles : modèles de la plateforme lisibles par tous ; rôles d'un client par ses membres
create policy roles_select on public.roles
  for select to authenticated
  using (tenant_id is null
         or (select private.is_platform_admin())
         or (select private.is_tenant_member(tenant_id)));
create policy roles_insert on public.roles
  for insert to authenticated
  with check ((select private.is_platform_admin())
              or (tenant_id is not null and not is_system
                  and (select private.has_tenant_role(tenant_id, array['client_admin']))));
create policy roles_update on public.roles
  for update to authenticated
  using ((select private.is_platform_admin())
         or (tenant_id is not null and not is_system
             and (select private.has_tenant_role(tenant_id, array['client_admin']))))
  with check ((select private.is_platform_admin())
              or (tenant_id is not null and not is_system
                  and (select private.has_tenant_role(tenant_id, array['client_admin']))));
create policy roles_delete on public.roles
  for delete to authenticated
  using ((select private.is_platform_admin())
         or (tenant_id is not null and not is_system
             and (select private.has_tenant_role(tenant_id, array['client_admin']))));

-- role_permissions : suivent la visibilité et la propriété du rôle
create policy role_permissions_select on public.role_permissions
  for select to authenticated
  using (private.role_tenant(role_id) is null
         or (select private.is_platform_admin())
         or private.is_tenant_member(private.role_tenant(role_id)));
create policy role_permissions_insert on public.role_permissions
  for insert to authenticated
  with check ((select private.is_platform_admin())
              or (private.role_tenant(role_id) is not null
                  and not private.role_is_system(role_id)
                  and private.has_tenant_role(private.role_tenant(role_id), array['client_admin'])));
create policy role_permissions_delete on public.role_permissions
  for delete to authenticated
  using ((select private.is_platform_admin())
         or (private.role_tenant(role_id) is not null
             and not private.role_is_system(role_id)
             and private.has_tenant_role(private.role_tenant(role_id), array['client_admin'])));

-- tenant_members : soi-même, l'administrateur client, le coordinateur, le super admin
create policy tenant_members_select on public.tenant_members
  for select to authenticated
  using (user_id = (select auth.uid())
         or (select private.is_platform_admin())
         or (select private.has_tenant_role(tenant_id, array['client_admin','coordinator'])));
-- un rôle attribué doit être un modèle de la plateforme ou un rôle du même client
create policy tenant_members_insert on public.tenant_members
  for insert to authenticated
  with check (((select private.is_platform_admin())
               or (select private.has_tenant_role(tenant_id, array['client_admin'])))
              and coalesce(private.role_tenant(role_id), tenant_id) = tenant_id);
create policy tenant_members_update on public.tenant_members
  for update to authenticated
  using ((select private.is_platform_admin())
         or (select private.has_tenant_role(tenant_id, array['client_admin'])))
  with check (((select private.is_platform_admin())
               or (select private.has_tenant_role(tenant_id, array['client_admin'])))
              and coalesce(private.role_tenant(role_id), tenant_id) = tenant_id);
create policy tenant_members_delete on public.tenant_members
  for delete to authenticated
  using ((select private.is_platform_admin())
         or (select private.has_tenant_role(tenant_id, array['client_admin'])));

-- invitations : administrateur client et super admin
create policy invitations_select on public.invitations
  for select to authenticated
  using ((select private.is_platform_admin())
         or (select private.has_tenant_role(tenant_id, array['client_admin'])));
create policy invitations_insert on public.invitations
  for insert to authenticated
  with check (((select private.is_platform_admin())
               or (select private.has_tenant_role(tenant_id, array['client_admin'])))
              and coalesce(private.role_tenant(role_id), tenant_id) = tenant_id);
create policy invitations_delete on public.invitations
  for delete to authenticated
  using ((select private.is_platform_admin())
         or (select private.has_tenant_role(tenant_id, array['client_admin'])));

-- audit_log : le super admin voit tout, l'administrateur client voit son client
create policy audit_log_select on public.audit_log
  for select to authenticated
  using ((select private.is_platform_admin())
         or (tenant_id is not null and (select private.has_tenant_role(tenant_id, array['client_admin']))));

-- ---------------------------------------------------------------------------
-- Avant connexion : retrouver un client par son adresse (image publique seulement)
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
    and t.status <> 'cancelled'
  limit 1;
$$;
revoke all on function public.resolve_tenant(text) from public;
grant execute on function public.resolve_tenant(text) to anon, authenticated;

-- Ce que l'utilisateur connecté peut faire (pour l'interface)
create or replace function public.my_access()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'is_platform_admin', private.is_platform_admin(),
    'memberships', coalesce((
      select jsonb_agg(jsonb_build_object(
               'tenant_id', t.id, 'slug', t.slug, 'name', t.name,
               'role', r.key, 'status', m.status) order by t.name, r.key)
      from public.tenant_members m
      join public.tenants t on t.id = m.tenant_id
      join public.roles r on r.id = m.role_id
      where m.user_id = (select auth.uid())
    ), '[]'::jsonb)
  );
$$;
revoke all on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;

-- ---------------------------------------------------------------------------
-- Données de départ
-- ---------------------------------------------------------------------------
insert into public.platform_admins (email) values ('expertplus15@gmail.com');

insert into public.permissions (key, label) values
  ('tenant.settings.manage', '{"fr":"Gérer les réglages de l''espace","en":"Manage workspace settings","ar":"إدارة إعدادات المساحة"}'),
  ('tenant.branding.manage', '{"fr":"Gérer l''image de l''espace","en":"Manage branding","ar":"إدارة الهوية البصرية"}'),
  ('members.read',           '{"fr":"Voir les utilisateurs","en":"View users","ar":"عرض المستخدمين"}'),
  ('members.manage',         '{"fr":"Gérer les utilisateurs","en":"Manage users","ar":"إدارة المستخدمين"}'),
  ('roles.manage',           '{"fr":"Gérer les rôles","en":"Manage roles","ar":"إدارة الأدوار"}'),
  ('audit.read',             '{"fr":"Lire le journal d''audit","en":"Read audit log","ar":"قراءة سجل التدقيق"}'),
  ('academic.structure.manage', '{"fr":"Gérer la structure académique","en":"Manage academic structure","ar":"إدارة الهيكل الأكاديمي"}'),
  ('academic.courses.teach', '{"fr":"Enseigner ses cours","en":"Teach own courses","ar":"تدريس المقررات"}'),
  ('academic.grades.read_own', '{"fr":"Voir ses notes","en":"View own grades","ar":"عرض الدرجات الخاصة"}'),
  ('academic.children.read', '{"fr":"Suivre ses enfants","en":"Follow own children","ar":"متابعة الأبناء"}'),
  ('formation.catalog.manage', '{"fr":"Gérer ses formations","en":"Manage own courses","ar":"إدارة الدورات"}'),
  ('formation.learn',        '{"fr":"Suivre des formations","en":"Take courses","ar":"متابعة الدورات"}'),
  ('formation.sales.manage', '{"fr":"Gérer produits, prix et commandes","en":"Manage products, prices and orders","ar":"إدارة المنتجات والأسعار والطلبات"}');

insert into public.roles (tenant_id, key, label, mode, is_system) values
  (null, 'client_admin',  '{"fr":"Administrateur client","en":"Client administrator","ar":"مسؤول العميل"}', 'both', true),
  (null, 'coordinator',   '{"fr":"Coordinateur","en":"Coordinator","ar":"منسق"}', 'academic', true),
  (null, 'teacher',       '{"fr":"Enseignant","en":"Teacher","ar":"أستاذ"}', 'academic', true),
  (null, 'student',       '{"fr":"Étudiant","en":"Student","ar":"طالب"}', 'academic', true),
  (null, 'parent',        '{"fr":"Parent","en":"Parent","ar":"ولي أمر"}', 'academic', true),
  (null, 'trainer',       '{"fr":"Formateur","en":"Trainer","ar":"مدرب"}', 'formation', true),
  (null, 'learner',       '{"fr":"Apprenant","en":"Learner","ar":"متعلم"}', 'formation', true),
  (null, 'sales_manager', '{"fr":"Gestionnaire commercial","en":"Sales manager","ar":"مسؤول المبيعات"}', 'formation', true);

insert into public.role_permissions (role_id, permission_key)
select r.id, p.key
from public.roles r
join (values
  ('client_admin','tenant.settings.manage'), ('client_admin','tenant.branding.manage'),
  ('client_admin','members.read'), ('client_admin','members.manage'),
  ('client_admin','roles.manage'), ('client_admin','audit.read'),
  ('coordinator','members.read'), ('coordinator','academic.structure.manage'),
  ('teacher','academic.courses.teach'),
  ('student','academic.grades.read_own'),
  ('parent','academic.children.read'),
  ('trainer','formation.catalog.manage'),
  ('learner','formation.learn'),
  ('sales_manager','formation.sales.manage')
) as p0(role_key, key) on p0.role_key = r.key and r.tenant_id is null
join public.permissions p on p.key = p0.key;
