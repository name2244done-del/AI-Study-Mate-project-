-- Phase 6: secure multiple-choice assessments, private answer keys and server-side grading.
begin;

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  assignment_id uuid not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null check (length(trim(title)) between 2 and 180),
  description text check (description is null or length(description) <= 1200),
  language text not null default 'en' check (language in ('en','hi','or')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  max_attempts integer not null default 1 check (max_attempts between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  unique (id, institute_id),
  foreign key (assignment_id, institute_id)
    references public.teacher_assignments(id, institute_id) on delete restrict,
  check ((status = 'published') = (published_at is not null))
);

create table public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null,
  institute_id uuid not null,
  position integer not null check (position between 1 and 100),
  prompt text not null check (length(trim(prompt)) between 1 and 4000),
  explanation text check (explanation is null or length(explanation) <= 4000),
  points integer not null default 1 check (points between 1 and 100),
  created_at timestamptz not null default now(),
  unique (id, assessment_id, institute_id),
  unique (assessment_id, position),
  foreign key (assessment_id, institute_id)
    references public.assessments(id, institute_id) on delete cascade
);

create table public.assessment_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null,
  assessment_id uuid not null,
  institute_id uuid not null,
  position integer not null check (position between 1 and 6),
  option_text text not null check (length(trim(option_text)) between 1 and 1000),
  unique (id, question_id, assessment_id, institute_id),
  unique (question_id, position),
  foreign key (question_id, assessment_id, institute_id)
    references public.assessment_questions(id, assessment_id, institute_id) on delete cascade
);

-- Correct answers are kept in a separate table that students cannot query.
create table public.assessment_answer_keys (
  question_id uuid primary key,
  assessment_id uuid not null,
  institute_id uuid not null,
  correct_option_id uuid not null,
  foreign key (question_id, assessment_id, institute_id)
    references public.assessment_questions(id, assessment_id, institute_id) on delete cascade,
  foreign key (correct_option_id, question_id, assessment_id, institute_id)
    references public.assessment_options(id, question_id, assessment_id, institute_id) on delete cascade
);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null,
  institute_id uuid not null,
  student_user_id uuid not null,
  attempt_number integer not null check (attempt_number between 1 and 5),
  score integer not null default 0 check (score >= 0),
  max_score integer not null default 0 check (max_score >= 0 and score <= max_score),
  submitted_at timestamptz not null default now(),
  unique (assessment_id, student_user_id, attempt_number),
  unique (id, assessment_id, institute_id, student_user_id),
  foreign key (assessment_id, institute_id)
    references public.assessments(id, institute_id) on delete restrict,
  foreign key (institute_id, student_user_id)
    references public.institute_members(institute_id, user_id) on delete restrict
);

create table public.assessment_responses (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null,
  assessment_id uuid not null,
  institute_id uuid not null,
  student_user_id uuid not null,
  question_id uuid not null,
  selected_option_id uuid not null,
  awarded_points integer not null default 0 check (awarded_points >= 0),
  created_at timestamptz not null default now(),
  unique (attempt_id, question_id),
  foreign key (attempt_id, assessment_id, institute_id, student_user_id)
    references public.assessment_attempts(id, assessment_id, institute_id, student_user_id) on delete cascade,
  foreign key (question_id, assessment_id, institute_id)
    references public.assessment_questions(id, assessment_id, institute_id) on delete restrict,
  foreign key (selected_option_id, question_id, assessment_id, institute_id)
    references public.assessment_options(id, question_id, assessment_id, institute_id) on delete restrict
);

create index assessments_assignment_status_idx on public.assessments(institute_id, assignment_id, status, updated_at desc);
create index assessment_questions_assessment_idx on public.assessment_questions(assessment_id, position);
create index assessment_options_question_idx on public.assessment_options(question_id, position);
create index assessment_attempts_student_idx on public.assessment_attempts(institute_id, student_user_id, submitted_at desc);
create index assessment_attempts_assessment_idx on public.assessment_attempts(assessment_id, institute_id, submitted_at desc);
create index assessment_responses_attempt_idx on public.assessment_responses(attempt_id, question_id);

alter table public.assessments enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.assessment_options enable row level security;
alter table public.assessment_answer_keys enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.assessment_responses enable row level security;

revoke all on table public.assessments, public.assessment_questions, public.assessment_options,
  public.assessment_answer_keys, public.assessment_attempts, public.assessment_responses
from public, anon, authenticated, service_role;

grant select, insert, update, delete on public.assessments, public.assessment_questions,
  public.assessment_options, public.assessment_answer_keys to authenticated;
grant select on public.assessment_attempts, public.assessment_responses to authenticated;
grant select, insert, update, delete on public.assessments, public.assessment_questions,
  public.assessment_options, public.assessment_answer_keys, public.assessment_attempts,
  public.assessment_responses to service_role;

create policy assessments_teacher_admin_manage on public.assessments
for all to authenticated
using (
  private.has_institute_role(institute_id, array['owner','admin']::text[])
  or (
    created_by = (select auth.uid())
    and private.has_institute_role(institute_id, array['teacher']::text[])
    and exists (
      select 1 from public.teacher_assignments ta
      where ta.id = assessments.assignment_id and ta.institute_id = assessments.institute_id
        and ta.teacher_user_id = (select auth.uid())
    )
  )
)
with check (
  private.has_institute_role(institute_id, array['owner','admin']::text[])
  or (
    created_by = (select auth.uid())
    and private.has_institute_role(institute_id, array['teacher']::text[])
    and exists (
      select 1 from public.teacher_assignments ta
      where ta.id = assessments.assignment_id and ta.institute_id = assessments.institute_id
        and ta.teacher_user_id = (select auth.uid())
    )
  )
);

create policy assessments_student_read_published on public.assessments
for select to authenticated
using (
  status = 'published'
  and private.has_institute_role(institute_id, array['student']::text[])
  and exists (
    select 1 from public.teacher_assignments ta
    join public.student_enrollments e
      on e.institute_id = ta.institute_id
     and e.class_id = ta.class_id
     and e.student_user_id = (select auth.uid())
     and e.status = 'active'
     and (ta.batch_id is null or ta.batch_id = e.batch_id)
    where ta.id = assessments.assignment_id and ta.institute_id = assessments.institute_id
  )
);

create policy assessment_questions_teacher_manage on public.assessment_questions
for all to authenticated
using (
  exists (select 1 from public.assessments a where a.id = assessment_questions.assessment_id
    and a.institute_id = assessment_questions.institute_id
    and a.status = 'draft'
      and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
      or (a.created_by = (select auth.uid()) and private.has_institute_role(a.institute_id, array['teacher']::text[]))))
)
with check (
  exists (select 1 from public.assessments a where a.id = assessment_questions.assessment_id
    and a.institute_id = assessment_questions.institute_id
    and a.status = 'draft'
    and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
      or (a.created_by = (select auth.uid()) and private.has_institute_role(a.institute_id, array['teacher']::text[]))))
);
create policy assessment_questions_teacher_read on public.assessment_questions
for select to authenticated
using (exists (select 1 from public.assessments a where a.id = assessment_questions.assessment_id
  and a.institute_id = assessment_questions.institute_id
  and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
    or (a.created_by = (select auth.uid()) and private.has_institute_role(a.institute_id, array['teacher']::text[])))));
create policy assessment_questions_student_read on public.assessment_questions
for select to authenticated
using (exists (select 1 from public.assessments a where a.id = assessment_questions.assessment_id
  and a.institute_id = assessment_questions.institute_id and a.status = 'published'));

create policy assessment_options_teacher_manage on public.assessment_options
for all to authenticated
using (
  exists (select 1 from public.assessments a where a.id = assessment_options.assessment_id
    and a.institute_id = assessment_options.institute_id
    and a.status = 'draft'
    and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
      or (a.created_by = (select auth.uid()) and private.has_institute_role(a.institute_id, array['teacher']::text[]))))
)
with check (
  exists (select 1 from public.assessments a where a.id = assessment_options.assessment_id
    and a.institute_id = assessment_options.institute_id
    and a.status = 'draft'
    and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
      or (a.created_by = (select auth.uid()) and private.has_institute_role(a.institute_id, array['teacher']::text[]))))
);
create policy assessment_options_teacher_read on public.assessment_options
for select to authenticated
using (exists (select 1 from public.assessments a where a.id = assessment_options.assessment_id
  and a.institute_id = assessment_options.institute_id
  and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
    or (a.created_by = (select auth.uid()) and private.has_institute_role(a.institute_id, array['teacher']::text[])))));
create policy assessment_options_student_read on public.assessment_options
for select to authenticated
using (exists (select 1 from public.assessments a where a.id = assessment_options.assessment_id
  and a.institute_id = assessment_options.institute_id and a.status = 'published'));

create policy assessment_answer_keys_teacher_read on public.assessment_answer_keys
for select to authenticated
using (
  exists (select 1 from public.assessments a
    where a.id = assessment_answer_keys.assessment_id
      and a.institute_id = assessment_answer_keys.institute_id
      and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
        or (a.created_by = (select auth.uid())
          and private.has_institute_role(a.institute_id, array['teacher']::text[]))))
);

create policy assessment_answer_keys_teacher_manage on public.assessment_answer_keys
for all to authenticated
using (
  exists (select 1 from public.assessments a
    where a.id = assessment_answer_keys.assessment_id
      and a.institute_id = assessment_answer_keys.institute_id
      and a.status = 'draft'
      and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
        or (a.created_by = (select auth.uid())
          and private.has_institute_role(a.institute_id, array['teacher']::text[]))))
)
with check (
  exists (select 1 from public.assessments a
    where a.id = assessment_answer_keys.assessment_id
      and a.institute_id = assessment_answer_keys.institute_id
      and a.status = 'draft'
      and (private.has_institute_role(a.institute_id, array['owner','admin']::text[])
        or (a.created_by = (select auth.uid())
          and private.has_institute_role(a.institute_id, array['teacher']::text[]))))
);

create policy assessment_attempts_student_read_own on public.assessment_attempts
for select to authenticated
using (student_user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[]));
create policy assessment_attempts_teacher_admin_read on public.assessment_attempts
for select to authenticated
using (
  private.has_institute_role(institute_id, array['owner','admin']::text[])
  or exists (select 1 from public.assessments a
    join public.teacher_assignments ta on ta.id = a.assignment_id and ta.institute_id = a.institute_id
    where a.id = assessment_attempts.assessment_id and a.institute_id = assessment_attempts.institute_id
      and ta.teacher_user_id = (select auth.uid())
      and private.has_institute_role(a.institute_id, array['teacher']::text[]))
);

create policy assessment_responses_student_read_own on public.assessment_responses
for select to authenticated
using (student_user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[]));
create policy assessment_responses_teacher_admin_read on public.assessment_responses
for select to authenticated
using (
  private.has_institute_role(institute_id, array['owner','admin']::text[])
  or exists (select 1 from public.assessments a
    join public.teacher_assignments ta on ta.id = a.assignment_id and ta.institute_id = a.institute_id
    where a.id = assessment_responses.assessment_id and a.institute_id = assessment_responses.institute_id
      and ta.teacher_user_id = (select auth.uid())
      and private.has_institute_role(a.institute_id, array['teacher']::text[]))
);

create or replace function private.validate_assessment_publish()
returns trigger language plpgsql security definer set search_path = pg_catalog
as $fn$
declare
  _was_published boolean := false;
begin
  if tg_op = 'UPDATE' then
    _was_published := old.status = 'published';
  end if;
  if new.status = 'published' and not _was_published then
    if not exists (select 1 from public.assessment_questions q where q.assessment_id = new.id) then
      raise exception using errcode = '23514', message = 'An assessment needs at least one question before publishing';
    end if;
    if exists (
      select 1 from public.assessment_questions q
      where q.assessment_id = new.id
        and ((select count(*) from public.assessment_options o where o.question_id = q.id) < 2
          or not exists (select 1 from public.assessment_answer_keys k where k.question_id = q.id))
    ) then
      raise exception using errcode = '23514', message = 'Every question needs at least two options and one answer key';
    end if;
  end if;
  return new;
end;
$fn$;
revoke all on function private.validate_assessment_publish() from public, anon, authenticated;
create trigger validate_assessment_publish_before_insert
before insert on public.assessments
for each row execute function private.validate_assessment_publish();
create trigger validate_assessment_publish_before_update
before update of status on public.assessments
for each row execute function private.validate_assessment_publish();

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

commit;
