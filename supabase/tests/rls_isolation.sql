-- Kayddo LMS — tests d'isolation RLS (lots 1, 2 et 3)
-- Crée deux clients fictifs et des comptes fictifs dans une transaction,
-- vérifie qu'aucun client ne voit ni ne modifie les données de l'autre,
-- puis annule tout : le bloc se termine toujours par une exception (rien n'est gardé).
-- Lancer : psql "$DATABASE_URL" -f supabase/tests/rls_isolation.sql  (ou dans l'éditeur SQL Supabase)
do $test$
declare
  ok int := 0;
  fails text[] := '{}';
  n int;
  t_a uuid := gen_random_uuid();
  t_b uuid := gen_random_uuid();
  u_a_admin uuid := gen_random_uuid();
  u_a_student uuid := gen_random_uuid();
  u_b_admin uuid := gen_random_uuid();
  u_out uuid := gen_random_uuid();
  u_root uuid := gen_random_uuid();
  r_admin uuid; r_student uuid; r_b_custom uuid;
  p_ess uuid; p_start uuid; p_tiny uuid; s_a uuid; s_b uuid; t_c uuid; j jsonb; v_status text;
  v_token text; v_token2 text; v_dom uuid; v_tenant uuid;
begin
  -- ------------------------------------------------------------- données fictives
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', e, now(), '{}', '{}', now(), now()
  from (values (u_a_admin,'rls-a-admin@test.invalid'), (u_a_student,'rls-a-student@test.invalid'),
               (u_b_admin,'rls-b-admin@test.invalid'), (u_out,'rls-outsider@test.invalid'),
               (u_root,'rls-root@test.invalid')) v(u,e);

  -- super admin de test (annulé avec le reste)
  insert into public.platform_admins (email, user_id) values ('rls-root@test.invalid', u_root);

  insert into public.tenants (id, slug, name, academic_enabled) values (t_a, 'rls-test-a', 'Client test A', true);
  insert into public.tenants (id, slug, name, formation_enabled) values (t_b, 'rls-test-b', 'Client test B', true);
  insert into public.tenant_domains (tenant_id, hostname, is_primary, verified_at) values
    (t_a, 'rls-test-a.lms.kayddo.com', true, now()), (t_b, 'rls-test-b.lms.kayddo.com', true, now());
  insert into public.tenant_branding (tenant_id, accent_color) values (t_a, '#14A37F'), (t_b, '#2F7DF6');

  select id into r_admin from public.roles where tenant_id is null and key = 'client_admin';
  select id into r_student from public.roles where tenant_id is null and key = 'student';
  insert into public.roles (tenant_id, key, label) values (t_b, 'b_custom', '{"fr":"Rôle B"}') returning id into r_b_custom;

  insert into public.tenant_members (tenant_id, user_id, role_id) values
    (t_a, u_a_admin, r_admin), (t_a, u_a_student, r_student), (t_b, u_b_admin, r_admin);

  -- lot 2 : abonnements et factures fictifs
  select id into p_ess from public.plans where key = 'essentiel';
  select id into p_start from public.plans where key = 'starter';
  insert into public.subscriptions (tenant_id, plan_id, status, trial_ends_at) values (t_a, p_ess, 'trial', now() + interval '14 days') returning id into s_a;
  insert into public.subscriptions (tenant_id, plan_id, status, trial_ends_at) values (t_b, p_start, 'trial', now() + interval '14 days') returning id into s_b;
  insert into public.invoices (tenant_id, subscription_id, number, currency, amount) values
    (t_a, s_a, 'RLS-TEST-A-1', 'USD', 10), (t_b, s_b, 'RLS-TEST-B-1', 'USD', 20);
  insert into public.coupons (code, percent_off) values ('RLSTEST', 10);

  -- ------------------------------------------------------------- admin du client A
  perform set_config('request.jwt.claims', json_build_object('sub', u_a_admin, 'role', 'authenticated', 'email', 'rls-a-admin@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants;
  if n = 1 then ok := ok + 1; else fails := fails || format('A-admin voit %s clients (attendu 1)', n); end if;
  select count(*) into n from public.tenants where id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit le client B'; end if;
  select count(*) into n from public.tenant_members where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit les membres de B'; end if;
  select count(*) into n from public.tenant_members;
  if n = 2 then ok := ok + 1; else fails := fails || format('A-admin voit %s membres (attendu 2)', n); end if;
  select count(*) into n from public.profiles where id = u_b_admin;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit le profil de B'; end if;
  select count(*) into n from public.tenant_domains where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit le domaine de B'; end if;
  select count(*) into n from public.tenant_branding where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit l''image de B'; end if;
  select count(*) into n from public.roles where id = r_b_custom;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit un rôle de B'; end if;
  select count(*) into n from public.audit_log where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin lit le journal de B'; end if;
  select count(*) into n from public.audit_log where tenant_id = t_a;
  if n > 0 then ok := ok + 1; else fails := fails || text 'A-admin ne lit pas son propre journal'; end if;

  update public.tenants set name = 'pirate' where id = t_b;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin modifie le client B'; end if;
  update public.tenants set status = 'active' where id = t_a;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin change le statut de son abonnement'; end if;
  update public.tenant_branding set accent_color = '#000000' where tenant_id = t_b;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin modifie l''image de B'; end if;
  update public.tenant_branding set accent_color = '#2F7DF6' where tenant_id = t_a;
  get diagnostics n = row_count;
  if n = 1 then ok := ok + 1; else fails := fails || text 'A-admin ne peut pas régler son image'; end if;
  delete from public.tenant_members where tenant_id = t_b;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin supprime des membres de B'; end if;

  begin
    insert into public.tenant_members (tenant_id, user_id, role_id) values (t_b, u_a_admin, r_admin);
    fails := fails || text 'A-admin s''ajoute au client B';
  exception when others then ok := ok + 1; end;
  begin
    insert into public.tenant_members (tenant_id, user_id, role_id) values (t_a, u_out, r_b_custom);
    fails := fails || text 'A-admin attribue un rôle de B dans A';
  exception when others then ok := ok + 1; end;
  begin
    insert into public.platform_admins (email, user_id) values ('rls-a-admin@test.invalid', u_a_admin);
    fails := fails || text 'A-admin se déclare super admin';
  exception when others then ok := ok + 1; end;
  begin
    insert into public.tenants (slug, name) values ('rls-pirate', 'Pirate');
    fails := fails || text 'A-admin crée un client';
  exception when others then ok := ok + 1; end;
  begin
    update public.audit_log set action = 'DELETE' where tenant_id = t_a;
    get diagnostics n = row_count;
    if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin modifie le journal'; end if;
  exception when others then ok := ok + 1; end;

  -- lot 2, admin du client A
  select count(*) into n from public.subscriptions;
  if n = 1 then ok := ok + 1; else fails := fails || format('A-admin voit %s abonnements (attendu 1)', n); end if;
  select count(*) into n from public.subscriptions where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit l''abonnement de B'; end if;
  select count(*) into n from public.invoices where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit les factures de B'; end if;
  select count(*) into n from public.invoices where tenant_id = t_a;
  if n = 1 then ok := ok + 1; else fails := fails || text 'A-admin ne voit pas sa facture'; end if;
  select count(*) into n from public.usage_counters where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin voit les compteurs de B'; end if;
  select count(*) into n from public.coupons;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin lit les coupons'; end if;
  select count(*) into n from public.payment_providers;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin lit les moyens de paiement'; end if;
  select count(*) into n from public.impersonation_sessions;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin lit les sessions d''impersonation'; end if;
  select count(*) into n from public.plans;
  if n >= 6 then ok := ok + 1; else fails := fails || text 'A-admin ne lit pas le catalogue des plans'; end if;
  update public.subscriptions set status = 'active' where id = s_a;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin active lui-même son abonnement'; end if;
  update public.plan_limits set value = 999999 where plan_id = p_ess;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'A-admin modifie les quotas d''un plan'; end if;
  begin
    insert into public.prices (plan_id, currency, interval, amount) values (p_ess, 'USD', 'month', 0);
    fails := fails || text 'A-admin crée un prix';
  exception when others then ok := ok + 1; end;
  begin
    perform public.start_impersonation(t_b, 'tentative pirate');
    fails := fails || text 'A-admin lance une impersonation';
  exception when others then ok := ok + 1; end;
  begin
    perform public.admin_create_tenant('Pirate', 'rls-pirate', p_ess);
    fails := fails || text 'A-admin crée un client par la console';
  exception when others then ok := ok + 1; end;
  begin
    perform public.admin_set_subscription_status(s_a, 'active');
    fails := fails || text 'A-admin change le statut par la console';
  exception when others then ok := ok + 1; end;

  -- lot 3, admin du client A : contexte, réglages, invitations, domaines, dernier admin
  j := public.tenant_context(t_a);
  if j -> 'tenant' ->> 'slug' = 'rls-test-a' and (j ->> 'is_admin')::boolean and j ? 'subscription' then ok := ok + 1;
  else fails := fails || format('A-admin : contexte de son client incomplet %s', j); end if;
  begin
    perform public.tenant_context(t_b);
    fails := fails || text 'A-admin lit le contexte du client B';
  exception when others then ok := ok + 1; end;
  perform public.client_update_tenant(t_a, 'Client test A modifié', 'CTA', 'en');
  select count(*) into n from public.tenants where id = t_a and name = 'Client test A modifié' and default_locale = 'en';
  if n = 1 then ok := ok + 1; else fails := fails || text 'A-admin ne peut pas régler son établissement'; end if;
  begin
    perform public.client_update_tenant(t_b, 'Pirate', null, 'fr');
    fails := fails || text 'A-admin règle l''établissement B';
  exception when others then ok := ok + 1; end;
  v_token := public.invite_member(t_a, 'rls-new@test.invalid', r_student);
  select count(*) into n from public.invitations where tenant_id = t_a and email = 'rls-new@test.invalid' and accepted_at is null;
  if v_token is not null and n = 1 then ok := ok + 1; else fails := fails || text 'A-admin ne peut pas inviter'; end if;
  begin
    perform public.invite_member(t_b, 'rls-pirate@test.invalid', r_student);
    fails := fails || text 'A-admin invite dans le client B';
  exception when others then ok := ok + 1; end;
  begin
    perform public.invite_member(t_a, 'rls-x@test.invalid', r_b_custom);
    fails := fails || text 'A-admin invite avec un rôle du client B';
  exception when others then ok := ok + 1; end;
  begin
    perform public.invite_member(t_a, 'rls-a-student@test.invalid', r_student);
    fails := fails || text 'A-admin réinvite un membre qui a déjà ce rôle';
  exception when others then ok := ok + 1; end;
  v_token2 := public.invite_member(t_a, 'rls-outsider@test.invalid', r_student);
  v_dom := public.request_custom_domain(t_a, 'ecole-a.example.com');
  select count(*) into n from public.tenant_domains where id = v_dom and verified_at is null and not is_primary;
  if n = 1 then ok := ok + 1; else fails := fails || text 'Domaine personnalisé non enregistré en attente'; end if;
  begin
    perform public.request_custom_domain(t_a, 'pirate.lms.kayddo.com');
    fails := fails || text 'A-admin prend une adresse kayddo.com';
  exception when others then ok := ok + 1; end;
  begin
    perform public.request_custom_domain(t_b, 'ecole-b.example.com');
    fails := fails || text 'A-admin ajoute un domaine au client B';
  exception when others then ok := ok + 1; end;
  begin
    delete from public.tenant_members where tenant_id = t_a and user_id = u_a_admin;
    fails := fails || text 'Le dernier administrateur du client A peut se retirer';
  exception when others then ok := ok + 1; end;
  begin
    update public.tenant_members set status = 'suspended' where tenant_id = t_a and user_id = u_a_admin;
    fails := fails || text 'Le dernier administrateur du client A peut se suspendre';
  exception when others then ok := ok + 1; end;

  -- ------------------------------------------------------------- étudiant du client A
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_a_student, 'role', 'authenticated', 'email', 'rls-a-student@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants;
  if n = 1 then ok := ok + 1; else fails := fails || format('Étudiant A voit %s clients (attendu 1)', n); end if;
  select count(*) into n from public.tenant_members;
  if n = 1 then ok := ok + 1; else fails := fails || format('Étudiant A voit %s lignes de membres (attendu 1, la sienne)', n); end if;
  select count(*) into n from public.audit_log;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Étudiant A lit le journal'; end if;
  update public.tenant_branding set accent_color = '#000000' where tenant_id = t_a;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Étudiant A modifie l''image de son école'; end if;
  begin
    update public.profiles set email = 'x@test.invalid' where id = u_a_student;
    fails := fails || text 'Étudiant A change l''adresse de son profil';
  exception when others then ok := ok + 1; end;
  update public.profiles set full_name = 'Étudiant test' where id = u_a_student;
  get diagnostics n = row_count;
  if n = 1 then ok := ok + 1; else fails := fails || text 'Étudiant A ne peut pas changer son nom'; end if;
  update public.profiles set full_name = 'pirate' where id = u_a_admin;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Étudiant A modifie le profil d''un autre'; end if;

  select count(*) into n from public.subscriptions;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Étudiant A voit l''abonnement de son école'; end if;
  select count(*) into n from public.invoices;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Étudiant A voit les factures de son école'; end if;

  -- lot 3, étudiant du client A
  j := public.tenant_context(t_a);
  if not (j ->> 'is_admin')::boolean and not (j ? 'subscription') and jsonb_array_length(j -> 'modules') > 0 then ok := ok + 1;
  else fails := fails || format('Étudiant A : contexte trop large ou sans modules %s', j); end if;
  begin
    perform public.client_update_tenant(t_a, 'Pirate', null, 'fr');
    fails := fails || text 'Étudiant A règle son établissement';
  exception when others then ok := ok + 1; end;
  begin
    perform public.invite_member(t_a, 'rls-friend@test.invalid', r_student);
    fails := fails || text 'Étudiant A invite quelqu''un';
  exception when others then ok := ok + 1; end;
  begin
    perform public.request_custom_domain(t_a, 'etudiant.example.com');
    fails := fails || text 'Étudiant A ajoute un domaine';
  exception when others then ok := ok + 1; end;

  -- ------------------------------------------------------------- admin du client B
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_b_admin, 'role', 'authenticated', 'email', 'rls-b-admin@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants;
  if n = 1 then ok := ok + 1; else fails := fails || format('B-admin voit %s clients (attendu 1)', n); end if;
  select count(*) into n from public.tenant_members where tenant_id = t_a;
  if n = 0 then ok := ok + 1; else fails := fails || text 'B-admin voit les membres de A'; end if;
  select count(*) into n from public.profiles where id in (u_a_admin, u_a_student);
  if n = 0 then ok := ok + 1; else fails := fails || text 'B-admin voit des profils de A'; end if;
  select count(*) into n from public.audit_log where tenant_id is distinct from t_b;
  if n = 0 then ok := ok + 1; else fails := fails || text 'B-admin lit des lignes du journal hors de son client'; end if;

  select count(*) into n from public.subscriptions where tenant_id = t_a;
  if n = 0 then ok := ok + 1; else fails := fails || text 'B-admin voit l''abonnement de A'; end if;
  select count(*) into n from public.invoices where tenant_id = t_a;
  if n = 0 then ok := ok + 1; else fails := fails || text 'B-admin voit les factures de A'; end if;

  -- lot 3, admin du client B
  begin
    perform public.tenant_context(t_a);
    fails := fails || text 'B-admin lit le contexte du client A';
  exception when others then ok := ok + 1; end;
  begin
    perform public.remove_custom_domain(v_dom);
    fails := fails || text 'B-admin retire un domaine du client A';
  exception when others then ok := ok + 1; end;
  select count(*) into n from public.invitations where tenant_id = t_a;
  if n = 0 then ok := ok + 1; else fails := fails || text 'B-admin voit les invitations de A'; end if;

  -- ------------------------------------------------------------- compte sans client
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_out, 'role', 'authenticated', 'email', 'rls-outsider@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Compte sans client voit des clients'; end if;
  select count(*) into n from public.tenant_members;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Compte sans client voit des membres'; end if;
  select count(*) into n from public.profiles;
  if n = 1 then ok := ok + 1; else fails := fails || format('Compte sans client voit %s profils (attendu 1, le sien)', n); end if;
  select count(*) into n from public.platform_admins;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Compte sans client lit la liste des super admins'; end if;
  if (public.my_access() ->> 'is_platform_admin')::boolean = false then ok := ok + 1;
  else fails := fails || text 'Compte sans client se voit super admin'; end if;

  select count(*) into n from public.subscriptions;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Compte sans client voit des abonnements'; end if;
  select count(*) into n from public.usage_counters;
  if n = 0 then ok := ok + 1; else fails := fails || text 'Compte sans client voit des compteurs'; end if;

  -- lot 3 : invitation acceptée seulement avec le bon lien ET la bonne adresse
  begin
    perform public.tenant_context(t_a);
    fails := fails || text 'Compte sans client lit le contexte du client A';
  exception when others then ok := ok + 1; end;
  begin
    perform public.accept_invitation(v_token);
    fails := fails || text 'Invitation acceptée par une autre adresse';
  exception when others then ok := ok + 1; end;
  begin
    perform public.accept_invitation('lien-inconnu');
    fails := fails || text 'Lien d''invitation inventé accepté';
  exception when others then ok := ok + 1; end;
  v_tenant := public.accept_invitation(v_token2);
  j := public.tenant_context(t_a);
  if v_tenant = t_a and not (j ->> 'is_admin')::boolean then ok := ok + 1;
  else fails := fails || format('Invitation valide non acceptée %s', j); end if;

  -- ------------------------------------------------------------- super admin (de test)
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_root, 'role', 'authenticated', 'email', 'rls-root@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants where id in (t_a, t_b);
  if n = 2 then ok := ok + 1; else fails := fails || format('Super admin voit %s des 2 clients', n); end if;
  if (public.my_access() ->> 'is_platform_admin')::boolean then ok := ok + 1;
  else fails := fails || text 'Super admin non reconnu'; end if;

  -- lot 2 : console du super admin
  t_c := public.admin_create_tenant('Client test C', 'rls-test-c', p_start, p_admin_email => 'rls-c-admin@test.invalid');
  select count(*) into n from public.tenant_domains where tenant_id = t_c and hostname = 'rls-test-c.lms.kayddo.com';
  if n = 1 then ok := ok + 1; else fails := fails || text 'Création client : sous-domaine absent'; end if;
  select count(*) into n from public.subscriptions where tenant_id = t_c and status = 'trial' and trial_ends_at > now();
  if n = 1 then ok := ok + 1; else fails := fails || text 'Création client : essai absent'; end if;
  select count(*) into n from public.invitations where tenant_id = t_c and email = 'rls-c-admin@test.invalid';
  if n = 1 then ok := ok + 1; else fails := fails || text 'Création client : invitation absente'; end if;

  perform public.admin_set_subscription_status(s_a, 'active');
  select status into v_status from public.tenants where id = t_a;
  if v_status = 'active' then ok := ok + 1; else fails := fails || format('Statut client A = %s après activation', v_status); end if;

  perform public.start_impersonation(t_b, 'Test du support', 15);
  j := public.my_access();
  if (j -> 'impersonation' ->> 'tenant_id')::uuid = t_b then ok := ok + 1; else fails := fails || text 'Impersonation non visible dans my_access'; end if;
  update public.tenant_branding set login_tagline = '{"fr":"test"}' where tenant_id = t_b;
  select count(*) into n from public.audit_log
   where table_name = 'tenant_branding' and tenant_id = t_b and impersonated_by = u_root;
  if n = 1 then ok := ok + 1; else fails := fails || text 'Action sous impersonation non marquée dans le journal'; end if;
  begin
    perform public.start_impersonation(t_a, 'Test durée', 500);
    fails := fails || text 'Impersonation de plus de 2 h acceptée';
  exception when others then ok := ok + 1; end;
  perform public.stop_impersonation();
  j := public.my_access();
  if j -> 'impersonation' = 'null'::jsonb or j -> 'impersonation' is null then ok := ok + 1;
  else fails := fails || text 'Impersonation toujours active après arrêt'; end if;

  -- ------------------------------------------------------------- visiteur non connecté
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';

  begin
    select count(*) into n from public.tenants;
    fails := fails || text 'Visiteur lit la table des clients';
  exception when insufficient_privilege then ok := ok + 1; end;
  begin
    select count(*) into n from public.profiles;
    fails := fails || text 'Visiteur lit les profils';
  exception when insufficient_privilege then ok := ok + 1; end;
  begin
    select count(*) into n from public.subscriptions;
    fails := fails || text 'Visiteur lit les abonnements';
  exception when insufficient_privilege then ok := ok + 1; end;
  select count(*) into n from public.resolve_tenant('rls-test-a.lms.kayddo.com');
  if n = 1 then ok := ok + 1; else fails := fails || text 'Le visiteur ne retrouve pas l''image du client A'; end if;
  begin
    perform public.my_access();
    fails := fails || text 'Visiteur appelle my_access';
  exception when insufficient_privilege then ok := ok + 1; end;

  -- lot 3, visiteur
  select count(*) into n from public.invitation_preview(v_token);
  if n = 1 then ok := ok + 1; else fails := fails || text 'Aperçu d''invitation introuvable'; end if;
  select count(*) into n from public.invitation_preview('lien-inconnu');
  if n = 0 then ok := ok + 1; else fails := fails || text 'Aperçu d''une invitation inventée'; end if;
  select count(*) into n from public.resolve_tenant('ecole-a.example.com');
  if n = 0 then ok := ok + 1; else fails := fails || text 'Domaine non vérifié mène au client A'; end if;
  begin
    perform public.tenant_context(t_a);
    fails := fails || text 'Visiteur lit le contexte du client A';
  exception when insufficient_privilege then ok := ok + 1; end;
  begin
    perform public.accept_invitation(v_token);
    fails := fails || text 'Visiteur accepte une invitation';
  exception when insufficient_privilege then ok := ok + 1; end;

  execute 'reset role';

  -- journal en ajout seul, même pour le propriétaire
  begin
    delete from public.audit_log where tenant_id = t_a;
    fails := fails || text 'Le journal peut être effacé';
  exception when others then ok := ok + 1; end;

  -- lot 2 : cycle de vie (essai échu -> grâce -> suspendu)
  update public.subscriptions set status = 'trial', trial_ends_at = now() - interval '1 day' where id = s_b;
  perform private.advance_subscriptions();
  select status into v_status from public.tenants where id = t_b;
  if v_status = 'grace' then ok := ok + 1; else fails := fails || format('Essai échu : client B en %s (attendu grace)', v_status); end if;
  update public.subscriptions set grace_ends_at = now() - interval '1 minute' where id = s_b;
  perform private.advance_subscriptions();
  select status into v_status from public.tenants where id = t_b;
  if v_status = 'suspended' then ok := ok + 1; else fails := fails || format('Grâce échue : client B en %s (attendu suspended)', v_status); end if;

  -- lot 2 : quota d'utilisateurs appliqué par la base
  insert into public.plans (key, mode, label) values ('rls_tiny', 'formation', '{"fr":"Test"}') returning id into p_tiny;
  insert into public.plan_limits (plan_id, limit_key, value) values (p_tiny, 'max_users', 2);
  update public.subscriptions set plan_id = p_tiny where id = s_b;
  insert into public.tenant_members (tenant_id, user_id, role_id) values (t_b, u_out, r_admin);
  ok := ok + 1;
  begin
    insert into public.tenant_members (tenant_id, user_id, role_id) values (t_b, u_a_student, r_student);
    fails := fails || text 'Quota de 2 utilisateurs dépassé sans blocage';
  exception when others then ok := ok + 1; end;
  select used into n from public.usage_counters where tenant_id = t_b and limit_key = 'max_users';
  if n = 2 then ok := ok + 1; else fails := fails || format('Compteur d''utilisateurs de B = %s (attendu 2)', n); end if;

  -- lot 3 : domaine vérifié par Kayddo, puis invitation bloquée par le quota
  update public.tenant_domains set verified_at = now() where id = v_dom;
  select count(*) into n from public.resolve_tenant('ecole-a.example.com');
  if n = 1 then ok := ok + 1; else fails := fails || text 'Domaine vérifié ne mène pas au client A'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u_b_admin, 'role', 'authenticated', 'email', 'rls-b-admin@test.invalid')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.invite_member(t_b, 'rls-extra@test.invalid', r_student);
    fails := fails || text 'Invitation acceptée au-delà du quota';
  exception when others then
    if sqlerrm like 'QUOTA_MAX_USERS%' then ok := ok + 1; else fails := fails || ('Quota à l''invitation : ' || sqlerrm); end if;
  end;
  execute 'reset role';

  -- ------------------------------------------------------------- bilan (tout est annulé)
  if array_length(fails, 1) is null then
    raise exception 'RLS_OK: % tests réussis, 0 échec (données de test annulées)', ok;
  else
    raise exception 'RLS_ECHEC: % réussis, % échecs : %', ok, array_length(fails, 1), array_to_string(fails, ' | ');
  end if;
end
$test$;
