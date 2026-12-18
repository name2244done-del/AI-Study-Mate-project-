begin;

select plan(5);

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

select * from finish();
rollback;
