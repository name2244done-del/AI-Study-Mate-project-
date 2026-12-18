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


-- Server-only, atomic invitation quota. The application cannot bypass this
-- through a browser client; only the server service role may consume quota.
create table private.invitation_rate_limits (
  institute_id uuid not null references public.institutes(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0),
  primary key (institute_id, actor_user_id)
);

revoke all on table private.invitation_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table private.invitation_rate_limits to service_role;

create or replace function public.consume_invitation_quota(
  _institute_id uuid,
  _actor_user_id uuid,
  _max_attempts integer default 20,
  _window_seconds integer default 3600
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $
declare
  _allowed boolean;
begin
  if _max_attempts < 1 or _max_attempts > 100
     or _window_seconds < 60 or _window_seconds > 86400 then
    return false;
  end if;

  insert into private.invitation_rate_limits as current_limit
    (institute_id, actor_user_id, window_started_at, attempts)
  values (_institute_id, _actor_user_id, now(), 1)
  on conflict (institute_id, actor_user_id) do update
    set window_started_at = case
          when current_limit.window_started_at <= now() - make_interval(secs => _window_seconds)
            then now()
          else current_limit.window_started_at
        end,
        attempts = case
          when current_limit.window_started_at <= now() - make_interval(secs => _window_seconds)
            then 1
          else current_limit.attempts + 1
        end
  returning attempts <= _max_attempts into _allowed;

  return coalesce(_allowed, false);
end;
$;

revoke all on function public.consume_invitation_quota(uuid, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_invitation_quota(uuid, uuid, integer, integer) to service_role;

commit;
