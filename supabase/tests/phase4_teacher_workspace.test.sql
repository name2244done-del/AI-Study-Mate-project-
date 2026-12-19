-- Phase 4 assignment, material visibility and tenant isolation tests.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(23);

insert into auth.users (id, email) values
 ('91000000-0000-4000-8000-000000000001','p4-admin-a@example.test'),
 ('91000000-0000-4000-8000-000000000002','p4-teacher-a@example.test'),
 ('91000000-0000-4000-8000-000000000003','p4-student-a@example.test'),
 ('91000000-0000-4000-8000-000000000004','p4-teacher-b@example.test'),
 ('91000000-0000-4000-8000-000000000005','p4-student-b@example.test'),
 ('91000000-0000-4000-8000-000000000006','p4-suspended-teacher@example.test'),
 ('91000000-0000-4000-8000-000000000007','p4-admin-b@example.test');

insert into public.institutes (id,name,slug) values
 ('92000000-0000-4000-8000-000000000001','Phase 4 Institute A','phase4-institute-a'),
 ('92000000-0000-4000-8000-000000000002','Phase 4 Institute B','phase4-institute-b');

insert into public.institute_members (institute_id,user_id,role,status) values
 ('92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000001','admin','active'),
 ('92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000002','teacher','active'),
 ('92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000003','student','active'),
 ('92000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000004','teacher','active'),
 ('92000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000005','student','active'),
 ('92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000006','teacher','suspended'),
 ('92000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000007','admin','active');

insert into public.academic_years (id,institute_id,name,starts_on,ends_on) values
 ('93000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','2026-27','2026-04-01','2027-03-31'),
 ('93000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000002','2026-27','2026-04-01','2027-03-31');

insert into public.classes (id,institute_id,academic_year_id,name) values
 ('94000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','93000000-0000-4000-8000-000000000001','Class A'),
 ('94000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000002','93000000-0000-4000-8000-000000000002','Class B');

insert into public.batches (id,institute_id,class_id,name) values
 ('95000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','94000000-0000-4000-8000-000000000001','Batch A'),
 ('95000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000002','94000000-0000-4000-8000-000000000002','Batch B');

insert into public.subjects (id,institute_id,name) values
 ('96000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','Math A'),
 ('96000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000002','Math B');

insert into public.student_enrollments (institute_id,student_user_id,academic_year_id,class_id,batch_id) values
 ('92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000003','93000000-0000-4000-8000-000000000001','94000000-0000-4000-8000-000000000001','95000000-0000-4000-8000-000000000001'),
 ('92000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000005','93000000-0000-4000-8000-000000000002','94000000-0000-4000-8000-000000000002','95000000-0000-4000-8000-000000000002');

insert into public.teacher_assignments (id,institute_id,teacher_user_id,class_id,batch_id,subject_id,created_by) values
 ('97000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000002','94000000-0000-4000-8000-000000000001','95000000-0000-4000-8000-000000000001','96000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000001'),
 ('97000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000004','94000000-0000-4000-8000-000000000002','95000000-0000-4000-8000-000000000002','96000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000007');

insert into public.learning_materials (id,institute_id,assignment_id,created_by,title,content,status,published_at) values
 ('98000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','97000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000002','A published','Notes A','published',now()),
 ('98000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000001','97000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000002','A draft','Private draft','draft',null),
 ('98000000-0000-4000-8000-000000000003','92000000-0000-4000-8000-000000000002','97000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000004','B published','Notes B','published',now());

insert into public.ai_chat_sessions (id,institute_id,user_id,title,language) values
 ('99000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000003','Student A private session','en'),
 ('99000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000005','Student B private session','hi');
insert into public.ai_chat_messages (session_id,institute_id,user_id,role,content) values
 ('99000000-0000-4000-8000-000000000001','92000000-0000-4000-8000-000000000001','91000000-0000-4000-8000-000000000003','user','Private question A'),
 ('99000000-0000-4000-8000-000000000002','92000000-0000-4000-8000-000000000002','91000000-0000-4000-8000-000000000005','user','Private question B');

set local role authenticated;
set local request.jwt.claim.sub = '91000000-0000-4000-8000-000000000002';
select is((select count(*) from public.teacher_assignments),1::bigint,'Teacher A sees only own active assignment');
select is((select count(*) from public.learning_materials),2::bigint,'Teacher A sees own draft and published materials');

set local request.jwt.claim.sub = '91000000-0000-4000-8000-000000000003';
select is((select count(*) from public.learning_materials),1::bigint,'Student A sees only published material for enrolled class and batch');
select is((select count(*) from public.teacher_assignments),1::bigint,'Student A sees only matching assignment context');
select is((select count(*) from public.learning_materials where title='B published'),0::bigint,'Student A cannot read Institute B materials');
select is((select count(*) from public.ai_chat_sessions),1::bigint,'Student A sees only their own private AI session');
select is((select count(*) from public.ai_chat_messages),1::bigint,'Student A sees only their own private AI messages');
select is((select count(*) from generate_series(1,20) g
  where public.consume_ai_tutor_question('92000000-0000-4000-8000-000000000001')),20::bigint,
  'Student A can consume exactly 20 daily AI questions');
select is(public.consume_ai_tutor_question('92000000-0000-4000-8000-000000000001'),false,
  'Student A is denied the 21st daily AI question');
select is(public.consume_ai_tutor_question('92000000-0000-4000-8000-000000000002'),false,
  'Student A cannot consume another institute AI quota');


set local request.jwt.claim.sub = '91000000-0000-4000-8000-000000000005';
select is((select count(*) from public.learning_materials),1::bigint,'Student B sees only Institute B published material');
select is((select count(*) from public.learning_materials where title='A published'),0::bigint,'Student B cannot read Institute A materials');
select is((select count(*) from public.ai_chat_sessions),1::bigint,'Student B sees only their own private AI session');
select is((select count(*) from public.ai_chat_messages),1::bigint,'Student B sees only their own private AI messages');

set local request.jwt.claim.sub = '91000000-0000-4000-8000-000000000006';
select is((select count(*) from public.teacher_assignments),0::bigint,'Suspended teacher cannot read assignments');
select is((select count(*) from public.learning_materials),0::bigint,'Suspended teacher cannot read own materials');

set local request.jwt.claim.sub = '91000000-0000-4000-8000-000000000001';
select is((select count(*) from public.teacher_assignments),1::bigint,'Institute admin sees assignments only in own institute');
select is((select count(*) from public.ai_chat_sessions),0::bigint,'Institute admin cannot read individual student AI sessions');
select is((select count(*) from public.ai_chat_messages),0::bigint,'Institute admin cannot read individual student AI messages');
set local request.jwt.claim.sub = '91000000-0000-4000-8000-000000000002';
select is((select count(*) from public.ai_chat_sessions),0::bigint,'Teacher cannot read individual student AI sessions');
select is((select count(*) from public.ai_chat_messages),0::bigint,'Teacher cannot read individual student AI messages');


select ok(
  (select count(*) = 2 from pg_policies
   where schemaname = 'public' and tablename = 'audit_logs'
     and policyname in ('audit_logs_insert_institute_admin','audit_logs_insert_teacher_material')),
  'audit log insert policies are present and scoped by role'
);
reset role;

-- Bucket configuration is project metadata; inspect it as the migration/test owner,
-- not as the authenticated application role used for the tenant RLS assertions.
select ok(
  (select count(*) = 1 from storage.buckets
   where id = 'learning-resources' and public = false
     and file_size_limit = 10485760
     and allowed_mime_types @> array['application/pdf','image/jpeg','image/png','image/webp','text/plain']),
  'learning resources bucket is private and restricted to the supported 10 MB file types'
);

select * from finish();
rollback;
