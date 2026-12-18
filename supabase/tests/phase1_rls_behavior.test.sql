-- Phase 1 multi-institute RLS behavior tests.
-- Run only on a disposable local Supabase database with: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(24);

insert into auth.users (id, email) values
  ('10000000-0000-4000-8000-000000000001', 'phase1-admin-a@example.test'),
  ('10000000-0000-4000-8000-000000000002', 'phase1-student-a@example.test'),
  ('10000000-0000-4000-8000-000000000003', 'phase1-admin-b@example.test'),
  ('10000000-0000-4000-8000-000000000004', 'phase1-student-b@example.test'),
  ('10000000-0000-4000-8000-000000000005', 'phase1-dual-member@example.test');

insert into public.institutes (id, name, slug) values
  ('20000000-0000-4000-8000-000000000001', 'Institute A', 'phase1-institute-a'),
  ('20000000-0000-4000-8000-000000000002', 'Institute B', 'phase1-institute-b');

insert into public.institute_members (institute_id, user_id, role, status) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'admin', 'active'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'student', 'active'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000005', 'teacher', 'active'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', 'admin', 'active'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', 'student', 'active'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000005', 'student', 'active');

insert into public.academic_years (id, institute_id, name, starts_on, ends_on) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '2026-27', '2026-04-01', '2027-03-31'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '2026-27', '2026-04-01', '2027-03-31');

insert into public.classes (id, institute_id, academic_year_id, name) values
  ('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Class 10'),
  ('40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 'Class 10');

insert into public.batches (id, institute_id, class_id, name) values
  ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'Batch A'),
  ('50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000002', 'Batch B');

insert into public.courses (id, institute_id, name) values
  ('60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Course A');
insert into public.subjects (id, institute_id, name) values
  ('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Subject A');
insert into public.topics (id, institute_id, subject_id, title) values
  ('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', 'Topic A');

insert into public.usage_ledger
  (institute_id, user_id, feature, provider, model, input_tokens, output_tokens)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'chat', 'test-provider', 'test-model', 10, 20),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', 'chat', 'test-provider', 'test-model', 10, 20);

insert into public.student_enrollments
  (institute_id, student_user_id, academic_year_id, class_id, batch_id)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000002');

-- Student A: only their own institute, membership and enrollment are visible.
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';

select results_eq(
  'select count(*) from public.institutes',
  array[1::bigint],
  'Student A sees only Institute A'
);
select results_eq(
  'select count(*) from public.institute_members',
  array[1::bigint],
  'Student A sees only their own membership'
);
select results_eq(
  'select count(*) from public.student_enrollments',
  array[1::bigint],
  'Student A sees only their own enrollment'
);
select results_eq(
  'select count(*) from public.usage_ledger',
  array[1::bigint],
  'Student A can see their own usage row'
);
select results_eq('select count(*) from public.academic_years', array[1::bigint], 'Student A sees only their enrolled academic year');
select results_eq('select count(*) from public.classes', array[1::bigint], 'Student A sees only their enrolled class');
select results_eq('select count(*) from public.batches', array[1::bigint], 'Student A sees only their enrolled batch');
select results_eq('select count(*) from public.courses', array[0::bigint], 'Student A cannot read unlinked institute course catalogue');
select results_eq('select count(*) from public.subjects', array[0::bigint], 'Student A cannot read unlinked institute subject catalogue');
select results_eq('select count(*) from public.topics', array[0::bigint], 'Student A cannot read unlinked institute topic catalogue');
select throws_ok(
  $$insert into public.institute_members (institute_id, user_id, role, status)
    values ('20000000-0000-4000-8000-000000000001',
            '10000000-0000-4000-8000-000000000002', 'owner', 'active')$$,
  '42501',
  null,
  'Student A cannot create or promote a membership'
);

-- Institute A admin can see their institute roster, but not Institute B.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
select results_eq(
  'select count(*) from public.institute_members',
  array[3::bigint],
  'Institute A admin sees only Institute A memberships'
);
select results_eq(
  'select count(*) from public.usage_ledger',
  array[0::bigint],
  'Institute A admin cannot read individual student usage rows'
);
select results_eq('select count(*) from public.classes', array[1::bigint], 'Institute A admin can read its own class catalogue');
select results_eq('select count(*) from public.courses', array[1::bigint], 'Institute A admin can read its own course catalogue');
select results_eq(
  $$select count(*) from public.institutes
    where id = '20000000-0000-4000-8000-000000000002'::uuid$$,
  array[0::bigint],
  'Institute A admin cannot read Institute B'
);

-- Use the server role for integrity assertions so table grants do not mask
-- the composite foreign-key behavior being tested.
reset role;
set local role service_role;
select throws_ok(
  $$insert into public.classes (institute_id, academic_year_id, name)
    values ('20000000-0000-4000-8000-000000000001',
            '30000000-0000-4000-8000-000000000002', 'Cross-tenant class')$$,
  '23503',
  null,
  'Cross-institute academic-year reference is rejected by the composite foreign key'
);

select throws_ok(
  $$insert into public.student_enrollments
      (institute_id, student_user_id, academic_year_id, class_id)
    values ('20000000-0000-4000-8000-000000000001',
            '10000000-0000-4000-8000-000000000001',
            '30000000-0000-4000-8000-000000000001',
            '40000000-0000-4000-8000-000000000001')$$,
  '23514',
  null,
  'Enrollment rejects a member whose institute role is admin, not student'
);

reset role;
update public.institute_members
set status = 'suspended'
where institute_id = '20000000-0000-4000-8000-000000000002'
  and user_id = '10000000-0000-4000-8000-000000000004';

set local role service_role;
select throws_ok(
  $$insert into public.student_enrollments
      (institute_id, student_user_id, academic_year_id, class_id)
    values ('20000000-0000-4000-8000-000000000002',
            '10000000-0000-4000-8000-000000000004',
            '30000000-0000-4000-8000-000000000002',
            '40000000-0000-4000-8000-000000000002')$$,
  '23514',
  null,
  'Enrollment rejects a suspended student membership'
);

-- A teacher has no batch roster or unassigned academic catalogue access.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000005';
select results_eq('select count(*) from public.classes', array[0::bigint], 'Teacher cannot read classes before assignment relationships exist');
select results_eq('select count(*) from public.batches', array[0::bigint], 'Teacher cannot read batches before assignment relationships exist');
select results_eq('select count(*) from public.courses', array[0::bigint], 'Teacher cannot read unassigned course catalogue');

-- The same user can hold a separate role in each institute.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000005';
select results_eq(
  'select count(*) from public.institutes',
  array[2::bigint],
  'A user can access both institutes they belong to'
);

-- Suspending an institute must immediately block member-scoped reads.
reset role;
update public.institutes
set status = 'suspended'
where id = '20000000-0000-4000-8000-000000000002';
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000004';
select results_eq(
  'select count(*) from public.institutes',
  array[0::bigint],
  'Members cannot access an institute after it is suspended'
);

select * from finish();
rollback;
