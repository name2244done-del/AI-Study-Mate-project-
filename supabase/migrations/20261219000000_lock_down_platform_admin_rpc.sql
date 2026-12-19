-- Tighten the platform-admin RPC boundary.
-- The browser-authenticated role no longer needs EXECUTE on a SECURITY DEFINER
-- function. Server routes verify the signed-in subject, then call the narrow
-- helper using the server-only service role key.
begin;

revoke all on function public.is_platform_admin() from public, anon, authenticated;

create or replace function public.is_platform_admin_for_user(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $function$
  select exists (
    select 1
    from private.platform_admins pa
    where pa.user_id = _user_id
  );
$function$;

revoke all on function public.is_platform_admin_for_user(uuid) from public, anon, authenticated;
grant execute on function public.is_platform_admin_for_user(uuid) to service_role;

commit;
