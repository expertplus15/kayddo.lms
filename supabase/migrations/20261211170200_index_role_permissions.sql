create index if not exists role_permissions_permission_idx on public.role_permissions(permission_key);
comment on function public.resolve_tenant(text) is 'Public par conception : retrouve l''image d''un client avant connexion (aucune donnée privée).';
comment on function public.my_access() is 'Réservé aux comptes connectés : renvoie seulement les accès de l''utilisateur lui-même.';
