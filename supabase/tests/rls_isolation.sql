-- Kayddo LMS — tests d'isolation RLS (lot 1)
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
  insert into public.tenant_domains (tenant_id, hostname, is_primary) values
    (t_a, 'rls-test-a.lms.kayddo.com', true), (t_b, 'rls-test-b.lms.kayddo.com', true);
  insert into public.tenant_branding (tenant_id, accent_color) values (t_a, '#14A37F'), (t_b, '#2F7DF6');

  select id into r_admin from public.roles where tenant_id is null and key = 'client_admin';
  select id into r_student from public.roles where tenant_id is null and key = 'student';
  insert into public.roles (tenant_id, key, label) values (t_b, 'b_custom', '{"fr":"Rôle B"}') returning id into r_b_custom;

  insert into public.tenant_members (tenant_id, user_id, role_id) values
    (t_a, u_a_admin, r_admin), (t_a, u_a_student, r_student), (t_b, u_b_admin, r_admin);

  -- ------------------------------------------------------------- admin du client A
  perform set_config('request.jwt.claims', json_build_object('sub', u_a_admin, 'role', 'authenticated', 'email', 'rls-a-admin@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants;
  if n = 1 then ok := ok + 1; else fails := fails || format('A-admin voit %s clients (attendu 1)', n); end if;
  select count(*) into n from public.tenants where id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin voit le client B'; end if;
  select count(*) into n from public.tenant_members where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin voit les membres de B'; end if;
  select count(*) into n from public.tenant_members;
  if n = 2 then ok := ok + 1; else fails := fails || format('A-admin voit %s membres (attendu 2)', n); end if;
  select count(*) into n from public.profiles where id = u_b_admin;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin voit le profil de B'; end if;
  select count(*) into n from public.tenant_domains where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin voit le domaine de B'; end if;
  select count(*) into n from public.tenant_branding where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin voit l''image de B'; end if;
  select count(*) into n from public.roles where id = r_b_custom;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin voit un rôle de B'; end if;
  select count(*) into n from public.audit_log where tenant_id = t_b;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin lit le journal de B'; end if;
  select count(*) into n from public.audit_log where tenant_id = t_a;
  if n > 0 then ok := ok + 1; else fails := fails || 'A-admin ne lit pas son propre journal'; end if;

  update public.tenants set name = 'pirate' where id = t_b;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin modifie le client B'; end if;
  update public.tenants set status = 'active' where id = t_a;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin change le statut de son abonnement'; end if;
  update public.tenant_branding set accent_color = '#000000' where tenant_id = t_b;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin modifie l''image de B'; end if;
  update public.tenant_branding set accent_color = '#2F7DF6' where tenant_id = t_a;
  get diagnostics n = row_count;
  if n = 1 then ok := ok + 1; else fails := fails || 'A-admin ne peut pas régler son image'; end if;
  delete from public.tenant_members where tenant_id = t_b;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || 'A-admin supprime des membres de B'; end if;

  begin
    insert into public.tenant_members (tenant_id, user_id, role_id) values (t_b, u_a_admin, r_admin);
    fails := fails || 'A-admin s''ajoute au client B';
  exception when others then ok := ok + 1; end;
  begin
    insert into public.tenant_members (tenant_id, user_id, role_id) values (t_a, u_out, r_b_custom);
    fails := fails || 'A-admin attribue un rôle de B dans A';
  exception when others then ok := ok + 1; end;
  begin
    insert into public.platform_admins (email, user_id) values ('rls-a-admin@test.invalid', u_a_admin);
    fails := fails || 'A-admin se déclare super admin';
  exception when others then ok := ok + 1; end;
  begin
    insert into public.tenants (slug, name) values ('rls-pirate', 'Pirate');
    fails := fails || 'A-admin crée un client';
  exception when others then ok := ok + 1; end;
  begin
    update public.audit_log set action = 'DELETE' where tenant_id = t_a;
    get diagnostics n = row_count;
    if n = 0 then ok := ok + 1; else fails := fails || 'A-admin modifie le journal'; end if;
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
  if n = 0 then ok := ok + 1; else fails := fails || 'Étudiant A lit le journal'; end if;
  update public.tenant_branding set accent_color = '#000000' where tenant_id = t_a;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || 'Étudiant A modifie l''image de son école'; end if;
  begin
    update public.profiles set email = 'x@test.invalid' where id = u_a_student;
    fails := fails || 'Étudiant A change l''adresse de son profil';
  exception when others then ok := ok + 1; end;
  update public.profiles set full_name = 'Étudiant test' where id = u_a_student;
  get diagnostics n = row_count;
  if n = 1 then ok := ok + 1; else fails := fails || 'Étudiant A ne peut pas changer son nom'; end if;
  update public.profiles set full_name = 'pirate' where id = u_a_admin;
  get diagnostics n = row_count;
  if n = 0 then ok := ok + 1; else fails := fails || 'Étudiant A modifie le profil d''un autre'; end if;

  -- ------------------------------------------------------------- admin du client B
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_b_admin, 'role', 'authenticated', 'email', 'rls-b-admin@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants;
  if n = 1 then ok := ok + 1; else fails := fails || format('B-admin voit %s clients (attendu 1)', n); end if;
  select count(*) into n from public.tenant_members where tenant_id = t_a;
  if n = 0 then ok := ok + 1; else fails := fails || 'B-admin voit les membres de A'; end if;
  select count(*) into n from public.profiles where id in (u_a_admin, u_a_student);
  if n = 0 then ok := ok + 1; else fails := fails || 'B-admin voit des profils de A'; end if;
  select count(*) into n from public.audit_log where tenant_id is distinct from t_b;
  if n = 0 then ok := ok + 1; else fails := fails || 'B-admin lit des lignes du journal hors de son client'; end if;

  -- ------------------------------------------------------------- compte sans client
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_out, 'role', 'authenticated', 'email', 'rls-outsider@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants;
  if n = 0 then ok := ok + 1; else fails := fails || 'Compte sans client voit des clients'; end if;
  select count(*) into n from public.tenant_members;
  if n = 0 then ok := ok + 1; else fails := fails || 'Compte sans client voit des membres'; end if;
  select count(*) into n from public.profiles;
  if n = 1 then ok := ok + 1; else fails := fails || format('Compte sans client voit %s profils (attendu 1, le sien)', n); end if;
  select count(*) into n from public.platform_admins;
  if n = 0 then ok := ok + 1; else fails := fails || 'Compte sans client lit la liste des super admins'; end if;
  if (public.my_access() ->> 'is_platform_admin')::boolean = false then ok := ok + 1;
  else fails := fails || 'Compte sans client se voit super admin'; end if;

  -- ------------------------------------------------------------- super admin (de test)
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_root, 'role', 'authenticated', 'email', 'rls-root@test.invalid')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.tenants where id in (t_a, t_b);
  if n = 2 then ok := ok + 1; else fails := fails || format('Super admin voit %s des 2 clients', n); end if;
  if (public.my_access() ->> 'is_platform_admin')::boolean then ok := ok + 1;
  else fails := fails || 'Super admin non reconnu'; end if;

  -- ------------------------------------------------------------- visiteur non connecté
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';

  begin
    select count(*) into n from public.tenants;
    fails := fails || 'Visiteur lit la table des clients';
  exception when insufficient_privilege then ok := ok + 1; end;
  begin
    select count(*) into n from public.profiles;
    fails := fails || 'Visiteur lit les profils';
  exception when insufficient_privilege then ok := ok + 1; end;
  select count(*) into n from public.resolve_tenant('rls-test-a.lms.kayddo.com');
  if n = 1 then ok := ok + 1; else fails := fails || 'Le visiteur ne retrouve pas l''image du client A'; end if;
  begin
    perform public.my_access();
    fails := fails || 'Visiteur appelle my_access';
  exception when insufficient_privilege then ok := ok + 1; end;

  execute 'reset role';

  -- journal en ajout seul, même pour le propriétaire
  begin
    delete from public.audit_log where tenant_id = t_a;
    fails := fails || 'Le journal peut être effacé';
  exception when others then ok := ok + 1; end;

  -- ------------------------------------------------------------- bilan (tout est annulé)
  if array_length(fails, 1) is null then
    raise exception 'RLS_OK: % tests réussis, 0 échec (données de test annulées)', ok;
  else
    raise exception 'RLS_ECHEC: % réussis, % échecs : %', ok, array_length(fails, 1), array_to_string(fails, ' | ');
  end if;
end
$test$;
