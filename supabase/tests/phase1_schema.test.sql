-- Schema/security smoke tests shared across the current application phases.
-- Run only against a disposable local Supabase database with: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(11);

select ok(
  (select count(*) = 14
   from information_schema.tables
   where table_schema = 'public'
     and table_name in (
       'profiles','institutes','institute_members','institute_settings',
       'academic_years','courses','classes','batches','subjects','topics',
       'student_enrollments','consent_records','audit_logs','usage_ledger'
     )),
  'all 14 Phase 1 public tables exist'
);

select ok(
  (select count(*) = 14
   from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and c.relrowsecurity
     and c.relname in (
       'profiles','institutes','institute_members','institute_settings',
       'academic_years','courses','classes','batches','subjects','topics',
       'student_enrollments','consent_records','audit_logs','usage_ledger'
     )),
  'RLS is enabled on every Phase 1 public table'
);

select ok(
  (select count(*) >= 23
   from pg_policies
   where schemaname = 'public'
     and tablename in (
       'profiles','institutes','institute_members','institute_settings',
       'academic_years','courses','classes','batches','subjects','topics',
       'student_enrollments','consent_records','audit_logs','usage_ledger'
     )),
  'all Phase 1 RLS policies remain present as later phases add scoped policies'
);

select ok(
  not has_table_privilege('anon', 'public.institutes', 'select')
  and not has_table_privilege('anon', 'public.profiles', 'select'),
  'anon cannot read institute or profile data'
);

select ok(
  not has_table_privilege('authenticated', 'public.institute_members', 'insert')
  and not has_table_privilege('authenticated', 'public.institute_members', 'update')
  and not has_table_privilege('authenticated', 'public.institute_members', 'delete'),
  'authenticated users cannot provision or change memberships'
);

select ok(
  has_table_privilege('authenticated', 'public.audit_logs', 'insert')
  and not has_table_privilege('authenticated', 'public.audit_logs', 'update')
  and not has_table_privilege('authenticated', 'public.audit_logs', 'delete')
  and (select count(*) = 2 from pg_policies
       where schemaname = 'public' and tablename = 'audit_logs'
         and policyname in ('audit_logs_insert_institute_admin','audit_logs_insert_teacher_material')),
  'authenticated audit inserts are append-only and limited by scoped RLS policies'
);

select ok(
  not has_table_privilege('anon', 'private.platform_admins', 'select')
  and not has_table_privilege('authenticated', 'private.platform_admins', 'select'),
  'platform admin allowlist is inaccessible to browser roles'
);

select ok(
  has_function_privilege('authenticated', 'private.has_institute_role(uuid,text[])', 'execute')
  and not has_function_privilege('anon', 'private.has_institute_role(uuid,text[])', 'execute'),
  'membership helper is callable only by authenticated role'
);

select ok(
  not has_table_privilege('authenticated', 'public.institutes', 'insert')
  and not has_table_privilege('authenticated', 'public.student_enrollments', 'insert')
  and has_table_privilege('authenticated', 'public.consent_records', 'insert')
  and exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'consent_records'
      and policyname = 'consent_records_insert_student_own'
  ),
  'institute provisioning and enrollments stay server-controlled; only scoped student AI consent can be recorded'
);

select ok(
  has_table_privilege('service_role', 'public.institute_members', 'insert')
  and has_table_privilege('service_role', 'public.audit_logs', 'insert')
  and not has_table_privilege('service_role', 'public.audit_logs', 'delete'),
  'server role has minimum provisioning and append-only audit privileges'
);

select ok(
  (select count(*) = 4
   from pg_constraint
   where conname in (
     'classes_academic_year_id_institute_id_fkey',
     'batches_class_id_institute_id_fkey',
     'topics_parent_topic_id_institute_id_subject_id_fkey',
     'student_enrollments_batch_id_institute_id_class_id_fkey'
   )),
  'all four critical tenant-safe composite foreign keys exist'
);

select * from finish();
rollback;
