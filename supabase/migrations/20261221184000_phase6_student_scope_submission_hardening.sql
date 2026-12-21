-- Phase 6 hardening: make child-row visibility explicitly enrollment-scoped
-- and reject incomplete assessment submissions at the database boundary.

drop policy if exists assessment_questions_student_read on public.assessment_questions;
create policy assessment_questions_student_read on public.assessment_questions
for select to authenticated
using (
  exists (
    select 1
    from public.assessments a
    join public.teacher_assignments ta
      on ta.id = a.assignment_id and ta.institute_id = a.institute_id
    join public.student_enrollments e
      on e.institute_id = ta.institute_id
     and e.class_id = ta.class_id
     and e.student_user_id = (select auth.uid())
     and e.status = 'active'
     and (ta.batch_id is null or ta.batch_id = e.batch_id)
    where a.id = assessment_questions.assessment_id
      and a.institute_id = assessment_questions.institute_id
      and a.status = 'published'
      and private.has_institute_role(a.institute_id, array['student']::text[])
  )
);

drop policy if exists assessment_options_student_read on public.assessment_options;
create policy assessment_options_student_read on public.assessment_options
for select to authenticated
using (
  exists (
    select 1
    from public.assessments a
    join public.teacher_assignments ta
      on ta.id = a.assignment_id and ta.institute_id = a.institute_id
    join public.student_enrollments e
      on e.institute_id = ta.institute_id
     and e.class_id = ta.class_id
     and e.student_user_id = (select auth.uid())
     and e.status = 'active'
     and (ta.batch_id is null or ta.batch_id = e.batch_id)
    where a.id = assessment_options.assessment_id
      and a.institute_id = assessment_options.institute_id
      and a.status = 'published'
      and private.has_institute_role(a.institute_id, array['student']::text[])
  )
);

create or replace function public.submit_assessment_attempt(_assessment_id uuid, _answers jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog
as $fn$
declare
  _student uuid := auth.uid();
  _institute uuid;
  _max_attempts integer;
  _attempt_number integer;
  _max_score integer := 0;
  _score integer := 0;
  _attempt_id uuid;
begin
  if _student is null then
    return jsonb_build_object('error','INVALID_SUBMISSION');
  end if;
  if jsonb_typeof(_answers) is distinct from 'array' then
    return jsonb_build_object('error','INVALID_SUBMISSION');
  end if;
  if jsonb_array_length(_answers) > 100 then
    return jsonb_build_object('error','INVALID_SUBMISSION');
  end if;

  select a.institute_id, a.max_attempts into _institute, _max_attempts
  from public.assessments a
  join public.teacher_assignments ta on ta.id = a.assignment_id and ta.institute_id = a.institute_id
  join public.student_enrollments e on e.institute_id = ta.institute_id
    and e.class_id = ta.class_id and e.student_user_id = _student and e.status = 'active'
    and (ta.batch_id is null or ta.batch_id = e.batch_id)
  where a.id = _assessment_id and a.status = 'published';
  if _institute is null or not private.has_institute_role(_institute, array['student']::text[]) then
    return jsonb_build_object('error','ASSESSMENT_UNAVAILABLE');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(_assessment_id::text || _student::text, 0));
  select count(*)::integer + 1 into _attempt_number
  from public.assessment_attempts at
  where at.assessment_id = _assessment_id and at.student_user_id = _student;
  if _attempt_number > _max_attempts then
    return jsonb_build_object('error','ATTEMPTS_EXHAUSTED');
  end if;

  if exists (
    select 1 from jsonb_to_recordset(_answers) as x(question_id uuid, selected_option_id uuid)
    left join public.assessment_questions q on q.id = x.question_id and q.assessment_id = _assessment_id
    left join public.assessment_options o on o.id = x.selected_option_id and o.question_id = q.id
    where q.id is null or o.id is null
  ) or (select count(*) from jsonb_to_recordset(_answers) as x(question_id uuid, selected_option_id uuid))
       <> (select count(distinct question_id) from jsonb_to_recordset(_answers) as x(question_id uuid, selected_option_id uuid)) then
    return jsonb_build_object('error','INVALID_ANSWERS');
  end if;

  -- Require exactly one selected option for every published question.
  if (select count(*) from jsonb_to_recordset(_answers) as x(question_id uuid, selected_option_id uuid))
     <> (select count(*) from public.assessment_questions q
         where q.assessment_id = _assessment_id and q.institute_id = _institute) then
    return jsonb_build_object('error','INVALID_ANSWERS');
  end if;

  select coalesce(sum(q.points),0)::integer into _max_score
  from public.assessment_questions q where q.assessment_id = _assessment_id and q.institute_id = _institute;

  select coalesce(sum(case when k.correct_option_id = x.selected_option_id then q.points else 0 end),0)::integer into _score
  from jsonb_to_recordset(_answers) as x(question_id uuid, selected_option_id uuid)
  join public.assessment_questions q on q.id = x.question_id and q.assessment_id = _assessment_id and q.institute_id = _institute
  join public.assessment_answer_keys k on k.question_id = q.id and k.assessment_id = q.assessment_id and k.institute_id = q.institute_id;

  insert into public.assessment_attempts (assessment_id,institute_id,student_user_id,attempt_number,score,max_score)
  values (_assessment_id,_institute,_student,_attempt_number,_score,_max_score)
  returning id into _attempt_id;

  insert into public.assessment_responses (attempt_id,assessment_id,institute_id,student_user_id,question_id,selected_option_id,awarded_points)
  select _attempt_id,_assessment_id,_institute,_student,q.id,x.selected_option_id,
    case when k.correct_option_id = x.selected_option_id then q.points else 0 end
  from jsonb_to_recordset(_answers) as x(question_id uuid, selected_option_id uuid)
  join public.assessment_questions q on q.id = x.question_id and q.assessment_id = _assessment_id and q.institute_id = _institute
  left join public.assessment_answer_keys k on k.question_id = q.id and k.assessment_id = q.assessment_id and k.institute_id = q.institute_id;

  return jsonb_build_object('attemptId',_attempt_id,'attemptNumber',_attempt_number,'score',_score,'maxScore',_max_score);
end;
$fn$;

revoke all on function public.submit_assessment_attempt(uuid,jsonb) from public, anon;
grant execute on function public.submit_assessment_attempt(uuid,jsonb) to authenticated;
