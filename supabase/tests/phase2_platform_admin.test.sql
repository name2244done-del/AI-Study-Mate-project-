begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(24);

insert into auth.users (id, email) values
  ('90000000-0000-4000-8000-000000000001', 'phase2-nonadmin@example.test'),
  ('90000000-0000-4000-8000-000000000002', 'phase2-platform-admin@example.test');

insert into public.institutes (id, name, slug) values
  ('a0000000-0000-4000-8000-000000000001', 'Phase 2 Quota Test Institute', 'phase2-quota-test');

select has_function(
  'public',
  'is_platform_admin',
  ARRAY[]::text[],
  'platform-admin helper exists'
);

select has_function(
  'public',
  'is_platform_admin_for_user',
  ARRAY['uuid']::text[],
  'server-only platform-admin helper exists'
);

select ok(
  not has_function_privilege('authenticated', 'public.is_platform_admin()', 'EXECUTE'),
  'authenticated users cannot call the SECURITY DEFINER platform-admin RPC'
);

select ok(
  not has_function_privilege('anon', 'public.is_platform_admin()', 'EXECUTE'),
  'anonymous users cannot call the platform-admin RPC'
);

select ok(
  has_function_privilege('service_role', 'public.is_platform_admin_for_user(uuid)', 'EXECUTE'),
  'server service role can call the platform-admin helper'
);

select ok(
  not has_function_privilege('authenticated', 'public.is_platform_admin_for_user(uuid)', 'EXECUTE'),
  'authenticated users cannot call the server-only platform-admin helper'
);

select ok(
  not has_table_privilege('authenticated', 'private.platform_admins', 'SELECT'),
  'authenticated users cannot read the private platform-admin registry'
);

select ok(
  not has_table_privilege('anon', 'private.platform_admins', 'SELECT'),
  'anonymous users cannot read the private platform-admin registry'
);

select has_function(
  'public',
  'consume_invitation_quota',
  ARRAY['uuid','uuid','integer','integer']::text[],
  'atomic invitation quota function exists'
);

select ok(
  has_function_privilege('service_role', 'public.consume_invitation_quota(uuid,uuid,integer,integer)', 'EXECUTE'),
  'only the server service role is granted the invitation quota function'
);

select ok(
  not has_function_privilege('authenticated', 'public.consume_invitation_quota(uuid,uuid,integer,integer)', 'EXECUTE'),
  'authenticated browser sessions cannot consume or manipulate invitation quota'
);

select ok(
  not has_table_privilege('authenticated', 'private.invitation_rate_limits', 'SELECT'),
  'authenticated users cannot read private invitation rate-limit records'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'private.platform_admins'::regclass),
  'platform-admin registry has row-level security enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'private.invitation_rate_limits'::regclass),
  'invitation rate-limit table has row-level security enabled'
);

set local role service_role;
select is(
  public.is_platform_admin_for_user('90000000-0000-4000-8000-000000000001'),
  false,
  'ordinary user is not a platform admin'
);
insert into private.platform_admins (user_id)
values ('90000000-0000-4000-8000-000000000002');
select is(
  public.is_platform_admin_for_user('90000000-0000-4000-8000-000000000002'),
  true,
  'registered platform admin passes the server-only access check'
);
reset role;

set local role authenticated;
select throws_ok(
  'select public.is_platform_admin()',
  '42501',
  null,
  'authenticated users cannot execute the SECURITY DEFINER platform-admin RPC'
);
select throws_ok(
  'insert into private.platform_admins (user_id) values (''90000000-0000-4000-8000-000000000001'')',
  '42501',
  null,
  'authenticated users cannot self-promote into the platform-admin registry'
);
reset role;

set local role service_role;
select is(
  public.consume_invitation_quota(
    'a0000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    2,
    60
  ),
  true,
  'first invitation attempt is allowed'
);
select is(
  public.consume_invitation_quota(
    'a0000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    2,
    60
  ),
  true,
  'second invitation attempt is allowed within the configured limit'
);
select is(
  public.consume_invitation_quota(
    'a0000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    2,
    60
  ),
  false,
  'third invitation attempt is rejected after the configured limit'
);
update private.invitation_rate_limits
set window_started_at = now() - interval '61 seconds'
where institute_id = 'a0000000-0000-4000-8000-000000000001'
  and actor_user_id = '90000000-0000-4000-8000-000000000001';
select is(
  public.consume_invitation_quota(
    'a0000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    2,
    60
  ),
  true,
  'invitation quota resets after its time window expires'
);
select is(
  public.consume_invitation_quota(
    'a0000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    0,
    60
  ),
  false,
  'invalid invitation attempt limits are rejected'
);
select is(
  public.consume_invitation_quota(
    'a0000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    2,
    59
  ),
  false,
  'invalid invitation quota windows are rejected'
);
reset role;

select * from finish();
rollback;
