-- Kayddo LMS — Lot 2 : impersonation, cycle d'abonnement, quotas, fonctions de la console, RLS, données de départ.

-- ---------------------------------------------------------------------------
-- Impersonation : le super admin agit dans un client comme administrateur client,
-- pour une durée limitée, avec un motif, et chaque action est marquée dans le journal.
-- ---------------------------------------------------------------------------
create or replace function private.impersonated_tenant()
returns uuid language sql stable security definer set search_path = '' as $$
  select s.tenant_id
  from public.impersonation_sessions s
  join public.platform_admins pa on pa.user_id = s.admin_id
  where s.admin_id = (select auth.uid())
    and s.ended_at is null
    and s.expires_at > now()
  order by s.started_at desc
  limit 1;
$$;

create or replace function private.is_tenant_member(p_tenant uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tenant_members m
    where m.tenant_id = p_tenant
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  ) or p_tenant = private.impersonated_tenant();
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
  ) or ('client_admin' = any (p_roles) and p_tenant = private.impersonated_tenant());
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
  ) or (p_tenant = private.impersonated_tenant() and exists (
    select 1 from public.role_permissions rp
    join public.roles r on r.id = rp.role_id
    where r.tenant_id is null and r.key = 'client_admin' and rp.permission_key = p_permission
  ));
$$;

revoke all on function private.impersonated_tenant() from public, anon;
grant execute on function private.impersonated_tenant() to authenticated;

-- Journal : marque les actions faites sous impersonation
create or replace function private.write_audit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_tenant uuid;
  v_imp uuid;
begin
  v_tenant := case
    when tg_table_name = 'tenants' then (v_row ->> 'id')::uuid
    when v_row ? 'tenant_id' then nullif(v_row ->> 'tenant_id', '')::uuid
    when tg_table_name = 'role_permissions' then private.role_tenant((v_row ->> 'role_id')::uuid)
  end;
  v_imp := private.impersonated_tenant();
  v_old := v_old - 'token_hash' - 'config';
  v_new := v_new - 'token_hash' - 'config';
  insert into public.audit_log (actor_id, actor_email, impersonated_by, tenant_id, action, table_name, record_id, old_data, new_data)
  values (
    auth.uid(),
    nullif(auth.jwt() ->> 'email', ''),
    case when v_imp is not null and v_imp = v_tenant then auth.uid() end,
    v_tenant,
    tg_op,
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'key', v_row ->> 'tenant_id', v_row ->> 'plan_id', v_row ->> 'email', v_row ->> 'role_id'),
    v_old,
    v_new
  );
  return null;
end $$;
revoke all on function private.write_audit() from public, anon, authenticated;

create or replace function public.start_impersonation(p_tenant uuid, p_reason text, p_minutes int default 30)
returns public.impersonation_sessions
language plpgsql security definer set search_path = '' as $$
declare v_row public.impersonation_sessions;
begin
  if not private.is_platform_admin() then
    raise exception 'Réservé au super admin' using errcode = '42501';
  end if;
  if p_minutes < 5 or p_minutes > 120 then
    raise exception 'Durée entre 5 et 120 minutes';
  end if;
  update public.impersonation_sessions set ended_at = now()
   where admin_id = auth.uid() and ended_at is null;
  insert into public.impersonation_sessions (admin_id, tenant_id, reason, expires_at)
  values (auth.uid(), p_tenant, trim(p_reason), now() + make_interval(mins => p_minutes))
  returning * into v_row;
  return v_row;
end $$;

create or replace function public.stop_impersonation()
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.impersonation_sessions set ended_at = now()
   where admin_id = auth.uid() and ended_at is null;
end $$;

revoke all on function public.start_impersonation(uuid, text, int) from public, anon;
revoke all on function public.stop_impersonation() from public, anon;
grant execute on function public.start_impersonation(uuid, text, int) to authenticated;
grant execute on function public.stop_impersonation() to authenticated;

-- my_access : ajoute le statut des clients et l'impersonation en cours
create or replace function public.my_access()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'is_platform_admin', private.is_platform_admin(),
    'memberships', coalesce((
      select jsonb_agg(jsonb_build_object(
               'tenant_id', t.id, 'slug', t.slug, 'name', t.name, 'tenant_status', t.status,
               'role', r.key, 'status', m.status) order by t.name, r.key)
      from public.tenant_members m
      join public.tenants t on t.id = m.tenant_id
      join public.roles r on r.id = m.role_id
      where m.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'impersonation', (
      select jsonb_build_object('tenant_id', t.id, 'slug', t.slug, 'name', t.name,
                                'reason', s.reason, 'expires_at', s.expires_at)
      from public.impersonation_sessions s
      join public.tenants t on t.id = s.tenant_id
      where s.admin_id = (select auth.uid()) and s.ended_at is null and s.expires_at > now()
        and private.is_platform_admin()
      order by s.started_at desc limit 1
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Abonnements : statut du client aligné sur son abonnement, cycle quotidien
-- ---------------------------------------------------------------------------
create or replace function private.sync_tenant_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.tenants set status = new.status
   where id = new.tenant_id and status is distinct from new.status;
  return null;
end $$;
revoke all on function private.sync_tenant_status() from public, anon, authenticated;

create trigger subscriptions_sync_tenant
  after insert or update of status on public.subscriptions
  for each row execute function private.sync_tenant_status();

create or replace function private.advance_subscriptions()
returns int language plpgsql security definer set search_path = '' as $$
declare n int := 0; k int;
begin
  -- essai terminé, ou période payée échue : délai de grâce
  update public.subscriptions s
     set status = 'grace', grace_ends_at = now() + make_interval(days => p.grace_days)
    from public.plans p
   where p.id = s.plan_id
     and ((s.status = 'trial' and s.trial_ends_at <= now())
       or (s.status = 'active' and s.current_period_end <= now()));
  get diagnostics k = row_count; n := n + k;
  -- délai de grâce dépassé : suspendu
  update public.subscriptions
     set status = 'suspended'
   where status = 'grace' and grace_ends_at <= now();
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;
revoke all on function private.advance_subscriptions() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('kayddo-abonnements-quotidien', '15 5 * * *', 'select private.advance_subscriptions()');

-- Changer le statut d'un abonnement depuis la console (dates calculées ici)
create or replace function public.admin_set_subscription_status(p_subscription uuid, p_status text, p_extend_days int default null)
returns public.subscriptions
language plpgsql security definer set search_path = '' as $$
declare v_sub public.subscriptions; v_interval text; v_grace int;
begin
  if not private.is_platform_admin() then
    raise exception 'Réservé au super admin' using errcode = '42501';
  end if;
  select coalesce(pr.interval, 'month'), pl.grace_days into v_interval, v_grace
    from public.subscriptions s
    join public.plans pl on pl.id = s.plan_id
    left join public.prices pr on pr.id = s.price_id
   where s.id = p_subscription;
  if not found then raise exception 'Abonnement introuvable'; end if;

  update public.subscriptions s set
    status = p_status,
    trial_ends_at = case when p_status = 'trial'
                         then greatest(coalesce(s.trial_ends_at, now()), now()) + make_interval(days => coalesce(p_extend_days, 14))
                         else s.trial_ends_at end,
    current_period_start = case when p_status = 'active' then now() else s.current_period_start end,
    current_period_end = case when p_status = 'active'
                              then now() + case v_interval when 'year' then interval '1 year' else interval '1 month' end
                              else s.current_period_end end,
    grace_ends_at = case when p_status = 'grace' then now() + make_interval(days => v_grace) else s.grace_ends_at end,
    cancelled_at = case when p_status = 'cancelled' then now() else null end
  where s.id = p_subscription
  returning * into v_sub;
  return v_sub;
end $$;
revoke all on function public.admin_set_subscription_status(uuid, text, int) from public, anon;
grant execute on function public.admin_set_subscription_status(uuid, text, int) to authenticated;

-- Créer un client complet en une fois : fiche, sous-domaine, image, abonnement d'essai, invitation de son administrateur
create or replace function public.admin_create_tenant(
  p_name text, p_slug text, p_plan uuid,
  p_short_name text default null, p_locale text default 'fr',
  p_formation boolean default false, p_academic boolean default false,
  p_accent text default '#14A37F', p_admin_email text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_tenant uuid; v_trial int; v_role uuid;
begin
  if not private.is_platform_admin() then
    raise exception 'Réservé au super admin' using errcode = '42501';
  end if;
  select trial_days into v_trial from public.plans where id = p_plan and is_active;
  if not found then raise exception 'Plan introuvable ou inactif'; end if;

  insert into public.tenants (slug, name, short_name, default_locale, formation_enabled, academic_enabled, status)
  values (lower(trim(p_slug)), trim(p_name), nullif(trim(p_short_name), ''), p_locale, p_formation, p_academic, 'trial')
  returning id into v_tenant;

  insert into public.tenant_domains (tenant_id, hostname, is_primary, verified_at)
  values (v_tenant, lower(trim(p_slug)) || '.lms.kayddo.com', true, now());

  insert into public.tenant_branding (tenant_id, accent_color) values (v_tenant, p_accent);

  insert into public.subscriptions (tenant_id, plan_id, status, trial_ends_at)
  values (v_tenant, p_plan, 'trial', now() + make_interval(days => v_trial));

  if nullif(trim(p_admin_email), '') is not null then
    select id into v_role from public.roles where tenant_id is null and key = 'client_admin';
    insert into public.invitations (tenant_id, email, role_id, token_hash, invited_by)
    values (v_tenant, lower(trim(p_admin_email)), v_role,
            encode(extensions.digest(extensions.gen_random_bytes(32), 'sha256'), 'hex'), auth.uid());
  end if;
  return v_tenant;
end $$;
revoke all on function public.admin_create_tenant(text, text, uuid, text, text, boolean, boolean, text, text) from public, anon;
grant execute on function public.admin_create_tenant(text, text, uuid, text, text, boolean, boolean, text, text) to authenticated;

-- À la confirmation d'un compte : profil, super admin, et invitations en attente acceptées
create or replace function private.handle_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_inv record;
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(new.email), new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do update set email = excluded.email;

  if new.email_confirmed_at is not null then
    update public.platform_admins
       set user_id = new.id
     where email = lower(new.email)
       and (user_id is null or user_id = new.id);

    -- une invitation bloquée par un quota n'empêche jamais la création du compte
    for v_inv in
      select i.id, i.tenant_id, i.role_id from public.invitations i
       where i.email = lower(new.email) and i.accepted_at is null and i.expires_at > now()
    loop
      begin
        insert into public.tenant_members (tenant_id, user_id, role_id)
        values (v_inv.tenant_id, new.id, v_inv.role_id)
        on conflict (tenant_id, user_id, role_id) do nothing;
        update public.invitations set accepted_at = now() where id = v_inv.id;
      exception when others then
        null;
      end;
    end loop;
  end if;
  return new;
end $$;
revoke all on function private.handle_auth_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Quotas : vérifiés par la base à la création
-- ---------------------------------------------------------------------------
create or replace function private.tenant_limit(p_tenant uuid, p_key text)
returns int language sql stable security definer set search_path = '' as $$
  select l.value
  from public.subscriptions s
  join public.plan_limits l on l.plan_id = s.plan_id and l.limit_key = p_key
  where s.tenant_id = p_tenant and s.status <> 'cancelled'
  order by s.created_at desc
  limit 1;
$$;

create or replace function private.enforce_user_quota()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_limit int; v_used int;
begin
  if exists (select 1 from public.tenant_members where tenant_id = new.tenant_id and user_id = new.user_id) then
    return new; -- rôle supplémentaire pour une personne déjà comptée
  end if;
  v_limit := private.tenant_limit(new.tenant_id, 'max_users');
  if v_limit is null then return new; end if;
  select count(distinct user_id) into v_used from public.tenant_members where tenant_id = new.tenant_id;
  if v_used >= v_limit then
    raise exception 'QUOTA_MAX_USERS: limite de % utilisateurs atteinte pour ce plan', v_limit using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function private.count_tenant_users()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_tenant uuid := coalesce(new.tenant_id, old.tenant_id);
begin
  insert into public.usage_counters (tenant_id, limit_key, used, updated_at)
  values (v_tenant, 'max_users',
          (select count(distinct user_id) from public.tenant_members where tenant_id = v_tenant), now())
  on conflict (tenant_id, limit_key) do update set used = excluded.used, updated_at = now();
  return null;
end $$;
revoke all on function private.enforce_user_quota() from public, anon, authenticated;
revoke all on function private.count_tenant_users() from public, anon, authenticated;
revoke all on function private.tenant_limit(uuid, text) from public, anon;
grant execute on function private.tenant_limit(uuid, text) to authenticated;

create trigger tenant_members_quota before insert on public.tenant_members
  for each row execute function private.enforce_user_quota();
create trigger tenant_members_usage after insert or delete on public.tenant_members
  for each row execute function private.count_tenant_users();

-- ---------------------------------------------------------------------------
-- Journal sur les nouvelles tables
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['plans','plan_features','plan_limits','prices','payment_providers','coupons',
                           'subscriptions','invoices','payments','feature_flags','impersonation_sessions']
  loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function private.write_audit()', t || '_audit', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Droits et RLS
-- ---------------------------------------------------------------------------
revoke insert, update, delete, truncate on public.usage_counters, public.impersonation_sessions from authenticated;

-- Catalogue : lisible par les comptes connectés, modifiable par le super admin
create policy plans_select on public.plans for select to authenticated
  using ((is_public and is_active) or (select private.is_platform_admin())
         or exists (select 1 from public.subscriptions s where s.plan_id = plans.id and private.is_tenant_member(s.tenant_id)));
create policy plans_admin_all on public.plans for all to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));

create policy plan_features_select on public.plan_features for select to authenticated using (true);
create policy plan_features_admin_insert on public.plan_features for insert to authenticated with check ((select private.is_platform_admin()));
create policy plan_features_admin_delete on public.plan_features for delete to authenticated using ((select private.is_platform_admin()));

create policy plan_limits_select on public.plan_limits for select to authenticated using (true);
create policy plan_limits_admin_insert on public.plan_limits for insert to authenticated with check ((select private.is_platform_admin()));
create policy plan_limits_admin_update on public.plan_limits for update to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
create policy plan_limits_admin_delete on public.plan_limits for delete to authenticated using ((select private.is_platform_admin()));

create policy prices_select on public.prices for select to authenticated using (true);
create policy prices_admin_insert on public.prices for insert to authenticated with check ((select private.is_platform_admin()));
create policy prices_admin_update on public.prices for update to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
create policy prices_admin_delete on public.prices for delete to authenticated using ((select private.is_platform_admin()));

-- Moyens de paiement et coupons : super admin seulement
create policy payment_providers_admin on public.payment_providers for all to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
create policy coupons_admin on public.coupons for all to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));

-- Abonnement, factures, paiements : l'administrateur client lit les siens
create policy subscriptions_select on public.subscriptions for select to authenticated
  using ((select private.is_platform_admin()) or (select private.has_tenant_role(tenant_id, array['client_admin'])));
create policy subscriptions_admin_insert on public.subscriptions for insert to authenticated with check ((select private.is_platform_admin()));
create policy subscriptions_admin_update on public.subscriptions for update to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
create policy subscriptions_admin_delete on public.subscriptions for delete to authenticated using ((select private.is_platform_admin()));

create policy invoices_select on public.invoices for select to authenticated
  using ((select private.is_platform_admin()) or (select private.has_tenant_role(tenant_id, array['client_admin'])));
create policy invoices_admin_write on public.invoices for all to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));

create policy payments_select on public.payments for select to authenticated
  using ((select private.is_platform_admin()) or (select private.has_tenant_role(tenant_id, array['client_admin'])));
create policy payments_admin_write on public.payments for all to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));

create policy usage_counters_select on public.usage_counters for select to authenticated
  using ((select private.is_platform_admin()) or (select private.is_tenant_member(tenant_id)));

create policy feature_flags_select on public.feature_flags for select to authenticated
  using (tenant_id is null or (select private.is_platform_admin()) or (select private.is_tenant_member(tenant_id)));
create policy feature_flags_admin_write on public.feature_flags for all to authenticated
  using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));

create policy impersonation_sessions_admin_select on public.impersonation_sessions for select to authenticated
  using ((select private.is_platform_admin()));

-- ---------------------------------------------------------------------------
-- Données de départ (modifiables dans la console) — aucun prix fixé ici
-- ---------------------------------------------------------------------------
insert into public.payment_providers (key, label) values
  ('manual', 'Virement ou paiement manuel'), ('stripe', 'Stripe'), ('paypal', 'PayPal'), ('wave', 'Wave');

insert into public.plans (key, mode, label, sort_order) values
  ('starter',      'formation', '{"fr":"Starter","en":"Starter","ar":"المبتدئ"}', 10),
  ('pro',          'formation', '{"fr":"Pro","en":"Pro","ar":"المحترف"}', 20),
  ('business',     'formation', '{"fr":"Business","en":"Business","ar":"الأعمال"}', 30),
  ('essentiel',    'academic',  '{"fr":"Essentiel","en":"Essential","ar":"الأساسي"}', 40),
  ('etablissement','academic',  '{"fr":"Établissement","en":"Institution","ar":"المؤسسة"}', 50),
  ('multi_campus', 'academic',  '{"fr":"Multi-campus","en":"Multi-campus","ar":"متعدد الحرم"}', 60);

insert into public.plan_features (plan_id, module_key)
select p.id, m from public.plans p
cross join lateral unnest(case p.key
  when 'starter' then array['my-space','elearning','library','certificates','communication','calendar','users','settings','support']
  when 'pro' then array['my-space','elearning','library','certificates','communication','calendar','users','settings','support',
                        'my-evaluations','exams','question-bank','virtual-classes','reports']
  when 'business' then array['my-space','elearning','library','my-evaluations','programs','exams','question-bank','certificates',
                             'virtual-classes','communication','calendar','users','reports','settings','support']
  when 'essentiel' then array['my-space','elearning','my-evaluations','programs','exams','communication','calendar','users','settings','support']
  when 'etablissement' then array['my-space','elearning','library','my-evaluations','programs','exams','question-bank','certificates',
                                  'virtual-classes','communication','calendar','users','reports','settings','support']
  else array['my-space','elearning','library','my-evaluations','programs','exams','question-bank','certificates',
             'virtual-classes','communication','calendar','users','reports','settings','support']
end) as m;

-- Quotas de départ, à ajuster dans la console (null = illimité)
insert into public.plan_limits (plan_id, limit_key, value)
select p.id, l.k, l.v from public.plans p
join (values
  ('starter','max_users',100), ('starter','max_courses',20), ('starter','storage_gb',10), ('starter','live_sessions_per_month',10),
  ('pro','max_users',500), ('pro','max_courses',100), ('pro','storage_gb',50), ('pro','live_sessions_per_month',50),
  ('business','max_users',null), ('business','max_courses',null), ('business','storage_gb',200), ('business','live_sessions_per_month',null),
  ('essentiel','max_users',300), ('essentiel','storage_gb',25), ('essentiel','max_campuses',1),
  ('etablissement','max_users',2000), ('etablissement','storage_gb',100), ('etablissement','max_campuses',1),
  ('multi_campus','max_users',null), ('multi_campus','storage_gb',500), ('multi_campus','max_campuses',null)
) as l(plan_key, k, v) on l.plan_key = p.key;
