-- Phase 6 assessment tenant isolation, answer-key privacy and server-side grading.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(17);

insert into auth.users (id,email) values
 ('a1000000-0000-4000-8000-000000000001','p6-admin-a@example.test'),
 ('a1000000-0000-4000-8000-000000000002','p6-teacher-a@example.test'),
 ('a1000000-0000-4000-8000-000000000003','p6-student-a@example.test'),
 ('a1000000-0000-4000-8000-000000000004','p6-admin-b@example.test'),
 ('a1000000-0000-4000-8000-000000000005','p6-teacher-b@example.test'),
 ('a1000000-0000-4000-8000-000000000006','p6-student-b@example.test');

insert into public.institutes (id,name,slug) values
 ('a2000000-0000-4000-8000-000000000001','Phase 6 Institute A','phase6-institute-a'),
 ('a2000000-0000-4000-8000-000000000002','Phase 6 Institute B','phase6-institute-b');

insert into public.institute_members (institute_id,user_id,role,status) values
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','admin','active'),
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','teacher','active'),
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','student','active'),
 ('a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000004','admin','active'),
 ('a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000005','teacher','active'),
 ('a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000006','student','active');

insert into public.academic_years (id,institute_id,name,starts_on,ends_on) values
 ('a3000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','2026-27','2026-04-01','2027-03-31'),
 ('a3000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002','2026-27','2026-04-01','2027-03-31');

insert into public.classes (id,institute_id,academic_year_id,name) values
 ('a4000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000001','Class A'),
 ('a4000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002','a3000000-0000-4000-8000-000000000002','Class B');

insert into public.batches (id,institute_id,class_id,name) values
 ('a5000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','Batch A'),
 ('a5000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002','Batch B');

insert into public.subjects (id,institute_id,name) values
 ('a6000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','Math A'),
 ('a6000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002','Math B');

insert into public.student_enrollments (institute_id,student_user_id,academic_year_id,class_id,batch_id) values
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000003','a3000000-0000-4000-8000-000000000001','a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001'),
 ('a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000006','a3000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000002','a5000000-0000-4000-8000-000000000002');

insert into public.teacher_assignments (id,institute_id,teacher_user_id,class_id,batch_id,subject_id,created_by) values
 ('a7000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','a4000000-0000-4000-8000-000000000001','a5000000-0000-4000-8000-000000000001','a6000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001'),
 ('a7000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000005','a4000000-0000-4000-8000-000000000002','a5000000-0000-4000-8000-000000000002','a6000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000004');

insert into public.assessments (id,institute_id,assignment_id,created_by,title,status,published_at,max_attempts) values
 ('a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','a7000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','Math practice A','draft',null,1),
 ('a8000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002','a7000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000005','Math practice B','draft',null,1);

insert into public.assessment_questions (id,assessment_id,institute_id,position,prompt,points) values
 ('a9000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001',1,'What is 2 + 2?',1),
 ('a9000000-0000-4000-8000-000000000002','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001',2,'What is 3 × 3?',1),
 ('a9000000-0000-4000-8000-000000000003','a8000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002',1,'What is 5 + 5?',1);

insert into public.assessment_options (id,question_id,assessment_id,institute_id,position,option_text) values
 ('aa000000-0000-4000-8000-000000000001','a9000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001',1,'4'),
 ('aa000000-0000-4000-8000-000000000002','a9000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001',2,'5'),
 ('aa000000-0000-4000-8000-000000000003','a9000000-0000-4000-8000-000000000002','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001',1,'6'),
 ('aa000000-0000-4000-8000-000000000004','a9000000-0000-4000-8000-000000000002','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001',2,'9'),
 ('aa000000-0000-4000-8000-000000000005','a9000000-0000-4000-8000-000000000003','a8000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002',1,'10'),
 ('aa000000-0000-4000-8000-000000000006','a9000000-0000-4000-8000-000000000003','a8000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002',2,'12');

insert into public.assessment_answer_keys (question_id,assessment_id,institute_id,correct_option_id) values
 ('a9000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','aa000000-0000-4000-8000-000000000001'),
 ('a9000000-0000-4000-8000-000000000002','a8000000-0000-4000-8000-000000000001','a2000000-0000-4000-8000-000000000001','aa000000-0000-4000-8000-000000000004'),
 ('a9000000-0000-4000-8000-000000000003','a8000000-0000-4000-8000-000000000002','a2000000-0000-4000-8000-000000000002','aa000000-0000-4000-8000-000000000005');

update public.assessments set status='published',published_at=now()
where id in ('a8000000-0000-4000-8000-000000000001','a8000000-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000002';
select is((select count(*) from public.assessments),1::bigint,'Teacher A sees only own assessment');
select is((select count(*) from public.assessment_answer_keys),2::bigint,'Teacher A can read own answer keys');

set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000003';
select is((select count(*) from public.assessments),1::bigint,'Student A sees only published assessment for enrolled class');
select is((select count(*) from public.assessment_questions),2::bigint,'Student A sees published assessment questions');
select is((select count(*) from public.assessment_options),4::bigint,'Student A sees question options');
select is((select count(*) from public.assessment_answer_keys),0::bigint,'Student A cannot read correct answer keys');
select is((public.submit_assessment_attempt(
  'a8000000-0000-4000-8000-000000000001',
  jsonb_build_array(
    jsonb_build_object('question_id','a9000000-0000-4000-8000-000000000001','selected_option_id','aa000000-0000-4000-8000-000000000001')
  )
)->>'error'),'INVALID_ANSWERS','Student cannot submit a partially answered assessment');
select is((public.submit_assessment_attempt(
  'a8000000-0000-4000-8000-000000000001',
  jsonb_build_array(
    jsonb_build_object('question_id','a9000000-0000-4000-8000-000000000001','selected_option_id','aa000000-0000-4000-8000-000000000001'),
    jsonb_build_object('question_id','a9000000-0000-4000-8000-000000000002','selected_option_id','aa000000-0000-4000-8000-000000000003')
  )
)->>'score'),'1','Server-side grading calculates the correct score');
select is((public.submit_assessment_attempt(
  'a8000000-0000-4000-8000-000000000001','[]'::jsonb
)->>'error'),'ATTEMPTS_EXHAUSTED','Student cannot exceed the configured attempt limit');
select is((public.submit_assessment_attempt(
  'a8000000-0000-4000-8000-000000000002','[]'::jsonb
)->>'error'),'ASSESSMENT_UNAVAILABLE','Student A cannot submit an assessment from Institute B');
select is((select count(*) from public.assessment_attempts),1::bigint,'Student A can read only their own submitted attempt');
select is((select count(*) from public.assessment_responses),2::bigint,'Student A can read only their own submitted responses');

set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000006';
select is((select count(*) from public.assessments),1::bigint,'Student B sees only Institute B assessment');
select is((select count(*) from public.assessment_questions),1::bigint,'Student B sees only Institute B questions');
select is((select count(*) from public.assessment_options),2::bigint,'Student B sees only Institute B options');
select is((select count(*) from public.assessment_answer_keys),0::bigint,'Student B cannot read any answer key');

set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000005';
select is((select count(*) from public.assessment_attempts),0::bigint,'Teacher B cannot read Institute A attempts');

select * from finish();
rollback;
