-- Phase 1 security hardening: least-privilege browser access and server-owned AI output.
-- Safe to apply after the Phase 5 and Phase 6 migrations; does not modify or delete learner data.
begin;

-- These institute-owned tables are available to authenticated members through RLS.
-- Anonymous browser sessions must not have direct table privileges.
revoke all on table public.learning_materials, public.teacher_assignments from public, anon;

-- Students may create only their own user-authored messages. Assistant messages are
-- inserted by a server-only service-role client after provider output is validated.
drop policy if exists ai_chat_messages_student_own on public.ai_chat_messages;
create policy ai_chat_messages_student_read_own on public.ai_chat_messages
for select to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[])
  and exists (
    select 1 from public.ai_chat_sessions s
    where s.id = ai_chat_messages.session_id
      and s.institute_id = ai_chat_messages.institute_id
      and s.user_id = (select auth.uid())
  )
);
create policy ai_chat_messages_student_insert_user_only on public.ai_chat_messages
for insert to authenticated
with check (
  role = 'user'
  and user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[])
  and exists (
    select 1 from public.student_enrollments e
    where e.institute_id = ai_chat_messages.institute_id
      and e.student_user_id = (select auth.uid())
      and e.status = 'active'
  )
  and exists (
    select 1 from public.ai_chat_sessions s
    where s.id = ai_chat_messages.session_id
      and s.institute_id = ai_chat_messages.institute_id
      and s.user_id = (select auth.uid())
  )
);
create policy ai_chat_messages_student_delete_own on public.ai_chat_messages
for delete to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[])
);
revoke update on table public.ai_chat_messages from authenticated;
grant select, insert, delete on table public.ai_chat_messages to authenticated;
grant insert on table public.ai_chat_messages to service_role;

-- Quota rollback is deliberately service-role-only. A browser user cannot call it
-- to replenish their own daily allowance. The route calls it only for failed turns.
create or replace function public.refund_ai_tutor_question(
  _institute_id uuid,
  _user_id uuid,
  _usage_date date
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $fn$
declare
  _refunded boolean := false;
begin
  update public.ai_usage_daily
     set questions_used = greatest(questions_used - 1, 0)
   where institute_id = _institute_id
     and user_id = _user_id
     and usage_date = _usage_date
     and questions_used > 0
  returning true into _refunded;
  return coalesce(_refunded, false);
end;
$fn$;
revoke all on function public.refund_ai_tutor_question(uuid, uuid, date) from public, anon, authenticated;
grant execute on function public.refund_ai_tutor_question(uuid, uuid, date) to service_role;

-- Explanations are moved out of the student-readable question table. Students can
-- read them only when a submitted attempt contains a response for that question.
create table if not exists public.assessment_question_explanations (
  question_id uuid primary key,
  assessment_id uuid not null,
  institute_id uuid not null,
  explanation text not null check (length(explanation) <= 4000),
  created_at timestamptz not null default now(),
  foreign key (question_id, assessment_id, institute_id)
    references public.assessment_questions(id, assessment_id, institute_id) on delete cascade
);

insert into public.assessment_question_explanations(question_id, assessment_id, institute_id, explanation)
select id, assessment_id, institute_id, explanation
from public.assessment_questions
where explanation is not null
on conflict (question_id) do update set explanation = excluded.explanation;

alter table public.assessment_question_explanations enable row level security;
revoke all on table public.assessment_question_explanations from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.assessment_question_explanations to authenticated;
grant all on table public.assessment_question_explanations to service_role;

-- Remove table-wide SELECT so column-level grants can omit the legacy explanation column.
revoke select on table public.assessment_questions from authenticated;
grant select (id, assessment_id, institute_id, position, prompt, points, created_at)
  on table public.assessment_questions to authenticated;

create policy assessment_explanations_teacher_read on public.assessment_question_explanations
for select to authenticated
using (
  exists (
    select 1 from public.assessments a
    where a.id = assessment_question_explanations.assessment_id
      and a.institute_id = assessment_question_explanations.institute_id
      and (
        private.has_institute_role(a.institute_id, array['owner','admin']::text[])
        or (a.created_by = (select auth.uid())
            and private.has_institute_role(a.institute_id, array['teacher']::text[]))
      )
  )
);
create policy assessment_explanations_teacher_manage_drafts on public.assessment_question_explanations
for all to authenticated
using (
  exists (
    select 1 from public.assessments a
    where a.id = assessment_question_explanations.assessment_id
      and a.institute_id = assessment_question_explanations.institute_id
      and a.status = 'draft'
      and a.created_by = (select auth.uid())
      and private.has_institute_role(a.institute_id, array['teacher']::text[])
  )
)
with check (
  exists (
    select 1 from public.assessments a
    where a.id = assessment_question_explanations.assessment_id
      and a.institute_id = assessment_question_explanations.institute_id
      and a.status = 'draft'
      and a.created_by = (select auth.uid())
      and private.has_institute_role(a.institute_id, array['teacher']::text[])
  )
);
create policy assessment_explanations_student_after_submission on public.assessment_question_explanations
for select to authenticated
using (
  exists (
    select 1
    from public.assessment_attempts at
    join public.assessment_responses ar
      on ar.attempt_id = at.id
     and ar.question_id = assessment_question_explanations.question_id
     and ar.assessment_id = assessment_question_explanations.assessment_id
     and ar.institute_id = assessment_question_explanations.institute_id
    where at.assessment_id = assessment_question_explanations.assessment_id
      and at.institute_id = assessment_question_explanations.institute_id
      and at.student_user_id = (select auth.uid())
      and at.submitted_at is not null
      and private.has_institute_role(at.institute_id, array['student']::text[])
  )
);

notify pgrst, 'reload schema';
commit;
