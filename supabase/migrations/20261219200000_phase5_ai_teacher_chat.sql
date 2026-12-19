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
grant select, insert, update, delete on table public.ai_chat_sessions to authenticated;\ngrant insert on public.consent_records to authenticated;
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

commit;
