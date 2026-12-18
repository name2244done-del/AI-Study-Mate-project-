begin;

select plan(9);

select has_function(
  'public',
  'is_platform_admin',
  ARRAY[]::text[],
  'platform-admin helper exists'
);

select ok(
  has_function_privilege('authenticated', 'public.is_platform_admin()', 'EXECUTE'),
  'authenticated users can call the boolean access check'
);

select ok(
  not has_function_privilege('anon', 'public.is_platform_admin()', 'EXECUTE'),
  'anonymous users cannot call the platform-admin access check'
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

select * from finish();
rollback;
