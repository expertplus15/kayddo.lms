-- Kayddo LMS — Lot 2 : une seule politique par action (conseil de performance Supabase).
-- Les politiques « for all » du super admin sont remplacées par insert / update / delete ;
-- la lecture reste couverte par la politique *_select de chaque table.
drop policy plans_admin_all on public.plans;
drop policy invoices_admin_write on public.invoices;
drop policy payments_admin_write on public.payments;
drop policy feature_flags_admin_write on public.feature_flags;

do $$
declare t text;
begin
  foreach t in array array['plans','invoices','payments','feature_flags'] loop
    execute format('create policy %I on public.%I for insert to authenticated with check ((select private.is_platform_admin()))', t || '_admin_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()))', t || '_admin_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select private.is_platform_admin()))', t || '_admin_delete', t);
  end loop;
end $$;
