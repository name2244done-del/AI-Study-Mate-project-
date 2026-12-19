-- Phase 5 private AI tutoring data isolation tests.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

insert into auth.users (id,email) values
 ('a5100000-0000-4000-8000-000000000001','p5-student-a@example.test'),
 ('a5100000-0000-4000-8000-000000000002','p5-student-b@example.test'),
 ('a5100000-0000-4000-8000-000000000003','p5-teacher-a@example.test'),
 ('a5100000-0000-4000-8000-000000000004','p5-admin-a@example.test');

insert into public.institutes (id,name,slug) values
 ('a5200000-0000-4000-8000-000000000001','Phase 5 Institute A','phase5-institute-a'),
 ('a5200000-0000-4000-8000-000000000002','Phase 5 Institute B','phase5-institute-b');

insert into public.institute_members (institute_id,user_id,role,status) values
 ('a5200000-0000-4000-8000-000000000001','a5100000-0000-4000-8000-000000000001','student','active'),
 ('a5200000-0000-4000-8000-000000000002','a5100000-0000-4000-8000-000000000002','student','active'),
 ('a5200000-0000-4000-8000-000000000001','a5100000-0000-4000-8000-000000000003','teacher','active'),
 ('a5200000-0000-4000-8000-000000000001','a5100000-0000-4000-8000-000000000004','admin','active');

insert into public.academic_years (id,institute_id,name,starts_on,ends_on) values
 ('a5300000-0000-4000-8000-000000000001','a5200000-0000-4000-8000-000000000001','2026-27','2026-04-01','2027-03-31'),
 ('a5300000-0000-4000-8000-000000000002','a5200000-0000-4000-8000-000000000002','2026-27','2026-04-01','2027-03-31');

insert into public.classes (id,institute_id,academic_year_id,name) values
 ('a5400000-0000-4000-8000-000000000001','a5200000-0000-4000-8000-000000000001','a5300000-0000-4000-8000-000000000001','Class A'),
 ('a5400000-0000-4000-8000-000000000002','a5200000-0000-4000-8000-000000000002','a5300000-0000-4000-8000-000000000002','Class B');

insert into public.student_enrollments (institute_id,student_user_id,academic_year_id,class_id) values
 ('a5200000-0000-4000-8000-000000000001','a5100000-0000-4000-8000-000000000001','a5300000-0000-4000-8000-000000000001','a5400000-0000-4000-8000-000000000001'),
 ('a5200000-0000-4000-8000-000000000002','a5100000-0000-4000-8000-000000000002','a5300000-0000-4000-8000-000000000002','a5400000-0000-4000-8000-000000000002');

insert into public.ai_chat_sessions (id,institute_id,user_id,title) values
 ('a5500000-0000-4000-8000-000000000001','a5200000-0000-4000-8000-000000000001','a5100000-0000-4000-8000-000000000001','Student A private'),
 ('a5500000-0000-4000-8000-000000000002','a5200000-0000-4000-8000-000000000002','a5100000-0000-4000-8000-000000000002','Student B private');

insert into public.ai_chat_messages (session_id,institute_id,user_id,role,content) values
 ('a5500000-0000-4000-8000-000000000001','a5200000-0000-4000-8000-000000000001','a5100000-0000-4000-8000-000000000001','user','Explain fractions'),
 ('a5500000-0000-4000-8000-000000000002','a5200000-0000-4000-8000-000000000002','a5100000-0000-4000-8000-000000000002','user','Explain algebra');

set local role authenticated;
set local request.jwt.claim.sub = 'a5100000-0000-4000-8000-000000000001';
select is((select count(*) from public.ai_chat_sessions),1::bigint,'Student A sees only own private session');
select is(private.consume_ai_tutor_question('a5200000-0000-4000-8000-000000000001'),true,'Active student can consume an AI question allowance');
select is((select count(*) from generate_series(1,20) n where private.consume_ai_tutor_question('a5200000-0000-4000-8000-000000000001')),19::bigint,'Atomic daily quota stops after 20 total questions');
select is((select count(*) from public.ai_chat_messages),1::bigint,'Student A sees only own private messages');
select is((select count(*) from public.ai_chat_sessions where title='Student B private'),0::bigint,'Student A cannot read Student B session');

set local request.jwt.claim.sub = 'a5100000-0000-4000-8000-000000000002';
select is((select count(*) from public.ai_chat_messages),1::bigint,'Student B sees only own institute messages');

set local request.jwt.claim.sub = 'a5100000-0000-4000-8000-000000000003';
select is((select count(*) from public.ai_chat_sessions),0::bigint,'Teacher cannot read individual student AI sessions');

set local request.jwt.claim.sub = 'a5100000-0000-4000-8000-000000000004';
select is((select count(*) from public.ai_chat_messages),0::bigint,'Institute admin cannot read individual student AI messages');

select ok((select relrowsecurity from pg_class where oid='public.ai_chat_sessions'::regclass),'AI sessions have RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.ai_chat_messages'::regclass),'AI messages have RLS enabled');

select * from finish();
rollback;
