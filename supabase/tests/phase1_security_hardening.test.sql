-- Regression coverage for the approved Phase 1 security hardening.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

insert into auth.users (id,email) values
 ('b1100000-0000-4000-8000-000000000001','hardening-student@example.test'),
 ('b1100000-0000-4000-8000-000000000002','hardening-teacher@example.test'),
 ('b1100000-0000-4000-8000-000000000003','hardening-admin@example.test');
insert into public.institutes (id,name,slug) values
 ('b1200000-0000-4000-8000-000000000001','Hardening Institute','hardening-institute');
insert into public.institute_members (institute_id,user_id,role,status) values
 ('b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001','student','active'),
 ('b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000002','teacher','active'),
 ('b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000003','admin','active');
insert into public.academic_years (id,institute_id,name,starts_on,ends_on) values
 ('b1300000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','2026-27','2026-04-01','2027-03-31');
insert into public.classes (id,institute_id,academic_year_id,name) values
 ('b1400000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1300000-0000-4000-8000-000000000001','Class A');
insert into public.student_enrollments (institute_id,student_user_id,academic_year_id,class_id) values
 ('b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001','b1300000-0000-4000-8000-000000000001','b1400000-0000-4000-8000-000000000001');
insert into public.teacher_assignments (id,institute_id,teacher_user_id,class_id,created_by) values
 ('b1500000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000002','b1400000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000003');
insert into public.assessments (id,institute_id,assignment_id,created_by,title,status,published_at) values
 ('b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1500000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000002','Hardening quiz','draft',null);
insert into public.assessment_questions (id,assessment_id,institute_id,position,prompt,points) values
 ('b1700000-0000-4000-8000-000000000001','b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001',1,'What is 1 + 1?',1);
insert into public.assessment_options (id,question_id,assessment_id,institute_id,position,option_text) values
 ('b1800000-0000-4000-8000-000000000001','b1700000-0000-4000-8000-000000000001','b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001',1,'2'),
 ('b1800000-0000-4000-8000-000000000002','b1700000-0000-4000-8000-000000000001','b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001',2,'3');
insert into public.assessment_answer_keys(question_id,assessment_id,institute_id,correct_option_id) values
 ('b1700000-0000-4000-8000-000000000001','b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1800000-0000-4000-8000-000000000001');
update public.assessments set status='published',published_at=now()
where id='b1600000-0000-4000-8000-000000000001';
insert into public.assessment_question_explanations(question_id,assessment_id,institute_id,explanation) values
 ('b1700000-0000-4000-8000-000000000001','b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','Two is the sum of one and one.');
insert into public.ai_chat_sessions (id,institute_id,user_id,title) values
 ('b1900000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001','Private chat');

select ok(not has_table_privilege('anon','public.learning_materials','select')
  and not has_table_privilege('anon','public.learning_materials','insert')
  and not has_table_privilege('anon','public.learning_materials','update')
  and not has_table_privilege('anon','public.learning_materials','delete')
  and not has_table_privilege('anon','public.teacher_assignments','select')
  and not has_table_privilege('anon','public.teacher_assignments','insert')
  and not has_table_privilege('anon','public.teacher_assignments','update')
  and not has_table_privilege('anon','public.teacher_assignments','delete'),
  'anon cannot select institute learning materials or teacher assignments');
select ok(not has_column_privilege('authenticated','public.assessment_questions','explanation','select'),
  'authenticated students cannot select explanation column before submission');
select ok(not has_function_privilege('authenticated','public.refund_ai_tutor_question(uuid,uuid,date)','execute')
  and has_function_privilege('service_role','public.refund_ai_tutor_question(uuid,uuid,date)','execute'),
  'only service role can refund AI question quota');

set local role authenticated;
set local request.jwt.claim.sub = 'b1100000-0000-4000-8000-000000000001';
select throws_ok(
  $$insert into public.ai_chat_messages(session_id,institute_id,user_id,role,content)
    values ('b1900000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001','assistant','Forged assistant output')$$,
  '42501', null, 'student cannot insert a forged assistant message'
);
insert into public.ai_chat_messages(session_id,institute_id,user_id,role,content)
values ('b1900000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001','user','My question');
select is((select count(*) from public.ai_chat_messages where role='user'),1::bigint,
  'student can insert their own user-authored message');
reset role;
set local role service_role;
insert into public.ai_chat_messages(session_id,institute_id,user_id,role,content)
values ('b1900000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001','assistant','Server-created tutor response');
insert into public.ai_usage_daily(institute_id,user_id,usage_date,questions_used)
values ('b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001',current_date,1);
select public.refund_ai_tutor_question('b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001',current_date);
reset role;
set local role service_role;
select is((select count(*) from public.ai_chat_messages where role='assistant'),1::bigint,
  'server role can store assistant messages while the student cannot forge them');
select is((select questions_used from public.ai_usage_daily where institute_id='b1200000-0000-4000-8000-000000000001'),0,
  'server-only refund restores the reserved daily question');
reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'b1100000-0000-4000-8000-000000000001';
select is((select count(*) from public.assessment_question_explanations),0::bigint,
  'student cannot read explanation before submitting an attempt');

reset role;
set local role service_role;
insert into public.assessment_attempts(id,assessment_id,institute_id,student_user_id,attempt_number,score,max_score)
values ('b1a00000-0000-4000-8000-000000000001','b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001',1,1,1);
insert into public.assessment_responses(attempt_id,assessment_id,institute_id,student_user_id,question_id,selected_option_id,awarded_points)
values ('b1a00000-0000-4000-8000-000000000001','b1600000-0000-4000-8000-000000000001','b1200000-0000-4000-8000-000000000001','b1100000-0000-4000-8000-000000000001','b1700000-0000-4000-8000-000000000001','b1800000-0000-4000-8000-000000000001',1);
reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'b1100000-0000-4000-8000-000000000001';
select is((select count(*) from public.assessment_question_explanations),1::bigint,
  'student can read explanation after a submitted attempt containing that question');
select is((select count(*) from public.assessment_answer_keys),0::bigint,
  'student still cannot read private correct-answer keys');

select * from finish();
rollback;
