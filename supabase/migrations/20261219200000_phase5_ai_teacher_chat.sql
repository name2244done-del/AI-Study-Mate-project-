-- Phase 5: private AI tutor conversations and explicit consent
begin;

create table public.ai_chat_sessions (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New study session' check (length(title) between 1 and 120),
  language text not null default 'en' check (language in ('en','hi','or')),
  subject text check (subject is null or length(subject) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, institute_id, user_id),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete cascade
);

create table public.ai_chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  institute_id uuid not null,
  user_id uuid not null,
  role text not null check (role in ('user','assistant')),
  content text not null check (length(content) between 1 and 12000),
  created_at timestamptz not null default now(),
  foreign key (session_id, institute_id, user_id)
    references public.ai_chat_sessions(id, institute_id, user_id) on delete cascade
);

create index ai_chat_sessions_user_idx on public.ai_chat_sessions(user_id, institute_id, updated_at desc);
create index ai_chat_messages_session_idx on public.ai_chat_messages(session_id, created_at);

alter table public.ai_chat_sessions enable row level security;
alter table public.ai_chat_messages enable row level security;

revoke all on table public.ai_chat_sessions, public.ai_chat_messages from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.ai_chat_sessions to authenticated;
grant insert on public.consent_records to authenticated;
grant select, insert, delete on table public.ai_chat_messages to authenticated;

create policy ai_chat_sessions_student_own on public.ai_chat_sessions
for all to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[])
  and exists (
    select 1 from public.student_enrollments e
    where e.institute_id = ai_chat_sessions.institute_id
      and e.student_user_id = (select auth.uid())
      and e.status = 'active'
  )
)
with check (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[])
  and exists (
    select 1 from public.student_enrollments e
    where e.institute_id = ai_chat_sessions.institute_id
      and e.student_user_id = (select auth.uid())
      and e.status = 'active'
  )
);

create policy ai_chat_messages_student_own on public.ai_chat_messages
for all to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[])
  and exists (
    select 1 from public.ai_chat_sessions s
    where s.id = ai_chat_messages.session_id
      and s.institute_id = ai_chat_messages.institute_id
      and s.user_id = (select auth.uid())
  )
)
with check (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['student']::text[])
  and exists (
    select 1 from public.ai_chat_sessions s
    where s.id = ai_chat_messages.session_id
      and s.institute_id = ai_chat_messages.institute_id
      and s.user_id = (select auth.uid())
  )
);

create policy consent_records_insert_student_own on public.consent_records
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and consent_type = 'ai_tutoring'
  and private.has_institute_role(institute_id, array['student']::text[])
);

-- Atomic per-student daily question budget. Deleting chat history cannot reset it.
create table public.ai_usage_daily (
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  questions_used integer not null default 0 check (questions_used between 0 and 20),
  primary key (institute_id, user_id, usage_date),
  foreign key (institute_id, user_id) references public.institute_members(institute_id, user_id) on delete cascade
);
alter table public.ai_usage_daily enable row level security;
revoke all on table public.ai_usage_daily from public, anon, authenticated, service_role;

create or replace function private.consume_ai_tutor_question(_institute_id uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog
as $fn$
declare _allowed boolean := false;
begin
  if auth.uid() is null or not private.has_institute_role(_institute_id, array['student']::text[])
    or not exists (select 1 from public.student_enrollments e where e.institute_id = _institute_id and e.student_user_id = auth.uid() and e.status = 'active') then
    return false;
  end if;
  insert into public.ai_usage_daily (institute_id, user_id, usage_date, questions_used)
  values (_institute_id, auth.uid(), current_date, 1)
  on conflict (institute_id, user_id, usage_date)
  do update set questions_used = public.ai_usage_daily.questions_used + 1
    where public.ai_usage_daily.questions_used < 20
  returning true into _allowed;
  return coalesce(_allowed, false);
end;
$fn$;
revoke all on function private.consume_ai_tutor_question(uuid) from public, anon;
grant execute on function private.consume_ai_tutor_question(uuid) to authenticated;

commit;
