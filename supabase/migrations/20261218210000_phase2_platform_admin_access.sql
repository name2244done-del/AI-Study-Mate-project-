-- Phase 2: expose a non-enumerating platform-admin check to authenticated sessions.
-- The private membership table itself remains inaccessible through the browser API.

begin;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from private.platform_admins pa
    where pa.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

commit;
