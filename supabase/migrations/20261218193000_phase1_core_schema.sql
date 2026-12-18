-- Phase 1: secure multi-institute foundation
-- Generated for review only. Do not apply to the hosted project without a separate approval.

begin;

create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon;
revoke all on schema private from authenticated;
grant usage on schema private to authenticated;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or length(display_name) <= 120),
  avatar_path text,
  preferred_language text not null default 'en' check (preferred_language in ('en','hi','or')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table private.platform_admins enable row level security;
revoke all on table private.platform_admins from public, anon, authenticated;
grant select, insert, delete on table private.platform_admins to service_role;

create table public.institutes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  status text not null default 'active' check (status in ('active','suspended','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id)
);

create table public.institute_members (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','teacher','student')),
  status text not null default 'invited' check (status in ('invited','active','suspended','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institute_id, user_id),
  unique (user_id, institute_id)
);

create table public.institute_settings (
  institute_id uuid primary key references public.institutes(id) on delete restrict,
  branding jsonb not null default '{}'::jsonb check (jsonb_typeof(branding) = 'object'),
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 80),
  starts_on date not null,
  ends_on date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  check (starts_on <= ends_on),
  unique (id, institute_id),
  unique (institute_id, name)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 160),
  code text,
  description text,
  status text not null default 'active' check (status in ('draft','active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  academic_year_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  level text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, academic_year_id, name),
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  class_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  unique (id, institute_id, class_id),
  unique (institute_id, class_id, name),
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 120),
  code text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  subject_id uuid not null,
  parent_topic_id uuid,
  title text not null check (length(trim(title)) between 1 and 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, institute_id, subject_id),
  foreign key (subject_id, institute_id)
    references public.subjects(id, institute_id) on delete restrict,
  foreign key (parent_topic_id, institute_id, subject_id)
    references public.topics(id, institute_id, subject_id) on delete restrict
);

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  student_user_id uuid not null,
  academic_year_id uuid not null,
  class_id uuid not null,
  batch_id uuid,
  status text not null default 'active' check (status in ('active','completed','suspended','withdrawn')),
  enrolled_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  foreign key (student_user_id, institute_id)
    references public.institute_members(user_id, institute_id) on delete restrict,
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict,
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict,
  foreign key (batch_id, institute_id, class_id)
    references public.batches(id, institute_id, class_id) on delete restrict
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (length(trim(consent_type)) between 1 and 80),
  policy_version text not null check (length(trim(policy_version)) between 1 and 40),
  status text not null check (status in ('granted','declined','withdrawn')),
  recorded_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict,
  check ((status = 'withdrawn') = (withdrawn_at is not null))
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  institute_id uuid references public.institutes(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (length(trim(action)) between 1 and 120),
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create table public.usage_ledger (
  id bigint generated always as identity primary key,
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  feature text not null check (length(trim(feature)) between 1 and 80),
  provider text not null check (length(trim(provider)) between 1 and 80),
  model text not null check (length(trim(model)) between 1 and 120),
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  duration_ms bigint check (duration_ms is null or duration_ms >= 0),
  estimated_cost numeric(14,6) not null default 0 check (estimated_cost >= 0),
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict
);

-- Start from a closed privilege set, even if project defaults change.
revoke all on table
  public.profiles, public.institutes, public.institute_members, public.institute_settings,
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments,
  public.consent_records, public.audit_logs, public.usage_ledger
from public, anon, authenticated, service_role;
revoke all on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq
from public, anon, authenticated, service_role;

create index institute_members_user_status_idx on public.institute_members(user_id, status);
create index institute_members_institute_role_status_idx on public.institute_members(institute_id, role, status);
create index academic_years_institute_idx on public.academic_years(institute_id);
create index courses_institute_status_idx on public.courses(institute_id, status);
create index classes_institute_year_idx on public.classes(institute_id, academic_year_id);
create index batches_institute_class_idx on public.batches(institute_id, class_id);
create index subjects_institute_idx on public.subjects(institute_id);
create index topics_institute_subject_idx on public.topics(institute_id, subject_id);
create index student_enrollments_student_idx on public.student_enrollments(student_user_id, institute_id, status);
create index student_enrollments_batch_idx on public.student_enrollments(institute_id, batch_id);
create index consent_records_user_idx on public.consent_records(user_id, institute_id, recorded_at desc);
create index audit_logs_institute_created_idx on public.audit_logs(institute_id, created_at desc);
create index usage_ledger_institute_created_idx on public.usage_ledger(institute_id, created_at desc);
create index usage_ledger_user_created_idx on public.usage_ledger(user_id, created_at desc);

-- Narrow membership lookup for RLS. It returns only a boolean and cannot be used
-- to enumerate memberships. SECURITY DEFINER avoids recursive RLS on institute_members.
create or replace function private.has_institute_role(_institute_id uuid, _roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.institute_members m
    join public.institutes i on i.id = m.institute_id
    where m.institute_id = _institute_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and i.status = 'active'
      and m.role = any(_roles)
  );
$$;
revoke all on function private.has_institute_role(uuid, text[]) from public, anon;
grant execute on function private.has_institute_role(uuid, text[]) to authenticated;

-- Ensure enrollment rows can only target a currently active student membership.
create or replace function private.validate_student_enrollment()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if not exists (
    select 1
    from public.institute_members m
    where m.institute_id = new.institute_id
      and m.user_id = new.student_user_id
      and m.role = 'student'
      and m.status = 'active'
      and exists (
        select 1 from public.institutes i
        where i.id = m.institute_id and i.status = 'active'
      )
  ) then
    raise exception using
      errcode = '23514',
      message = 'Enrollment requires an active student membership in the same institute';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_student_enrollment() from public, anon, authenticated;
create trigger validate_student_enrollment_before_write
before insert or update of institute_id, student_user_id
on public.student_enrollments
for each row execute function private.validate_student_enrollment();

-- RLS: enable before exposing any table privileges.
alter table public.profiles enable row level security;
alter table public.institutes enable row level security;
alter table public.institute_members enable row level security;
alter table public.institute_settings enable row level security;
alter table public.academic_years enable row level security;
alter table public.courses enable row level security;
alter table public.classes enable row level security;
alter table public.batches enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.consent_records enable row level security;
alter table public.audit_logs enable row level security;
alter table public.usage_ledger enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated using (user_id = (select auth.uid()));
create policy profiles_insert_own on public.profiles
for insert to authenticated with check (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy institutes_select_member on public.institutes
for select to authenticated
using (private.has_institute_role(id, array['owner','admin','teacher','student']::text[]));

create policy institute_members_select_self_or_admin on public.institute_members
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy institute_settings_select_member on public.institute_settings
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy institute_settings_update_admin on public.institute_settings
for update to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy academic_years_read_member on public.academic_years
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy academic_years_manage_admin on public.academic_years
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy courses_read_member on public.courses
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy courses_manage_admin on public.courses
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy classes_read_member on public.classes
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy classes_manage_admin on public.classes
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy batches_read_member on public.batches
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy batches_manage_admin on public.batches
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy subjects_read_member on public.subjects
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy subjects_manage_admin on public.subjects
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy topics_read_member on public.topics
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy topics_manage_admin on public.topics
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy student_enrollments_read_self_or_admin on public.student_enrollments
for select to authenticated
using (
  (student_user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy consent_records_read_self_or_admin on public.consent_records
for select to authenticated
using (
  (user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy audit_logs_read_admin on public.audit_logs
for select to authenticated
using (
  institute_id is not null
  and private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy usage_ledger_read_own on public.usage_ledger
for select to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[])
);

-- Explicit API grants: no anon access. RLS and GRANT are separate controls.
grant usage on schema public to authenticated, service_role;
grant select, insert, update on public.profiles to authenticated;
grant select on public.institutes, public.institute_members to authenticated;
grant select, update on public.institute_settings to authenticated;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics
to authenticated;
grant select on public.student_enrollments to authenticated;
grant select on public.consent_records to authenticated;
grant select on public.audit_logs, public.usage_ledger to authenticated;

-- Server-only privileges are explicit too; service_role remains server-side only.
grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.institutes, public.institute_members, public.institute_settings to service_role;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments
 to service_role;
grant select, insert on public.consent_records, public.audit_logs, public.usage_ledger to service_role;
grant usage, select on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq to service_role;
grant usage on schema private to service_role;

commit;
),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table private.platform_admins enable row level security;
revoke all on table private.platform_admins from public, anon, authenticated;
grant select, insert, delete on table private.platform_admins to service_role;

create table public.institutes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  status text not null default 'active' check (status in ('active','suspended','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id)
);

create table public.institute_members (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','teacher','student')),
  status text not null default 'invited' check (status in ('invited','active','suspended','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institute_id, user_id),
  unique (user_id, institute_id)
);

create table public.institute_settings (
  institute_id uuid primary key references public.institutes(id) on delete restrict,
  branding jsonb not null default '{}'::jsonb check (jsonb_typeof(branding) = 'object'),
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 80),
  starts_on date not null,
  ends_on date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  check (starts_on <= ends_on),
  unique (id, institute_id),
  unique (institute_id, name)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 160),
  code text,
  description text,
  status text not null default 'active' check (status in ('draft','active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  academic_year_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  level text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, academic_year_id, name),
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  class_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  unique (id, institute_id, class_id),
  unique (institute_id, class_id, name),
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 120),
  code text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  subject_id uuid not null,
  parent_topic_id uuid,
  title text not null check (length(trim(title)) between 1 and 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, institute_id, subject_id),
  foreign key (subject_id, institute_id)
    references public.subjects(id, institute_id) on delete restrict,
  foreign key (parent_topic_id, institute_id, subject_id)
    references public.topics(id, institute_id, subject_id) on delete restrict
);

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  student_user_id uuid not null,
  academic_year_id uuid not null,
  class_id uuid not null,
  batch_id uuid,
  status text not null default 'active' check (status in ('active','completed','suspended','withdrawn')),
  enrolled_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  foreign key (student_user_id, institute_id)
    references public.institute_members(user_id, institute_id) on delete restrict,
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict,
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict,
  foreign key (batch_id, institute_id, class_id)
    references public.batches(id, institute_id, class_id) on delete restrict
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (length(trim(consent_type)) between 1 and 80),
  policy_version text not null check (length(trim(policy_version)) between 1 and 40),
  status text not null check (status in ('granted','declined','withdrawn')),
  recorded_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict,
  check ((status = 'withdrawn') = (withdrawn_at is not null))
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  institute_id uuid references public.institutes(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (length(trim(action)) between 1 and 120),
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create table public.usage_ledger (
  id bigint generated always as identity primary key,
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  feature text not null check (length(trim(feature)) between 1 and 80),
  provider text not null check (length(trim(provider)) between 1 and 80),
  model text not null check (length(trim(model)) between 1 and 120),
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  duration_ms bigint check (duration_ms is null or duration_ms >= 0),
  estimated_cost numeric(14,6) not null default 0 check (estimated_cost >= 0),
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict
);

-- Start from a closed privilege set, even if project defaults change.
revoke all on table
  public.profiles, public.institutes, public.institute_members, public.institute_settings,
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments,
  public.consent_records, public.audit_logs, public.usage_ledger
from anon, authenticated, service_role;
revoke all on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq
from anon, authenticated, service_role;

create index institute_members_user_status_idx on public.institute_members(user_id, status);
create index institute_members_institute_role_status_idx on public.institute_members(institute_id, role, status);
create index academic_years_institute_idx on public.academic_years(institute_id);
create index courses_institute_status_idx on public.courses(institute_id, status);
create index classes_institute_year_idx on public.classes(institute_id, academic_year_id);
create index batches_institute_class_idx on public.batches(institute_id, class_id);
create index subjects_institute_idx on public.subjects(institute_id);
create index topics_institute_subject_idx on public.topics(institute_id, subject_id);
create index student_enrollments_student_idx on public.student_enrollments(student_user_id, institute_id, status);
create index student_enrollments_batch_idx on public.student_enrollments(institute_id, batch_id);
create index consent_records_user_idx on public.consent_records(user_id, institute_id, recorded_at desc);
create index audit_logs_institute_created_idx on public.audit_logs(institute_id, created_at desc);
create index usage_ledger_institute_created_idx on public.usage_ledger(institute_id, created_at desc);
create index usage_ledger_user_created_idx on public.usage_ledger(user_id, created_at desc);

-- Narrow membership lookup for RLS. It returns only a boolean and cannot be used
-- to enumerate memberships. SECURITY DEFINER avoids recursive RLS on institute_members.
create or replace function private.has_institute_role(_institute_id uuid, _roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.institute_members m
    join public.institutes i on i.id = m.institute_id
    where m.institute_id = _institute_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and i.status = 'active'
      and m.role = any(_roles)
  );
$$;
revoke all on function private.has_institute_role(uuid, text[]) from public, anon;
grant execute on function private.has_institute_role(uuid, text[]) to authenticated;

-- Ensure enrollment rows can only target a currently active student membership.
create or replace function private.validate_student_enrollment()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if not exists (
    select 1
    from public.institute_members m
    where m.institute_id = new.institute_id
      and m.user_id = new.student_user_id
      and m.role = 'student'
      and m.status = 'active'
  ) then
    raise exception using
      errcode = '23514',
      message = 'Enrollment requires an active student membership in the same institute';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_student_enrollment() from public, anon, authenticated;
create trigger validate_student_enrollment_before_write
before insert or update of institute_id, student_user_id
on public.student_enrollments
for each row execute function private.validate_student_enrollment();

-- RLS: enable before exposing any table privileges.
alter table public.profiles enable row level security;
alter table public.institutes enable row level security;
alter table public.institute_members enable row level security;
alter table public.institute_settings enable row level security;
alter table public.academic_years enable row level security;
alter table public.courses enable row level security;
alter table public.classes enable row level security;
alter table public.batches enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.consent_records enable row level security;
alter table public.audit_logs enable row level security;
alter table public.usage_ledger enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[])
);
create policy profiles_insert_own on public.profiles
for insert to authenticated with check (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy institutes_select_member on public.institutes
for select to authenticated
using (private.has_institute_role(id, array['owner','admin','teacher','student']::text[]));

create policy institute_members_select_self_or_admin on public.institute_members
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy institute_settings_select_member on public.institute_settings
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy institute_settings_update_admin on public.institute_settings
for update to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy academic_years_read_member on public.academic_years
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy academic_years_manage_admin on public.academic_years
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy courses_read_member on public.courses
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy courses_manage_admin on public.courses
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy classes_read_member on public.classes
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy classes_manage_admin on public.classes
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy batches_read_member on public.batches
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy batches_manage_admin on public.batches
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy subjects_read_member on public.subjects
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy subjects_manage_admin on public.subjects
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy topics_read_member on public.topics
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy topics_manage_admin on public.topics
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy student_enrollments_read_self_or_admin on public.student_enrollments
for select to authenticated
using (
  (student_user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy consent_records_read_self_or_admin on public.consent_records
for select to authenticated
using (
  (user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy audit_logs_read_admin on public.audit_logs
for select to authenticated
using (
  institute_id is not null
  and private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy usage_ledger_read_own on public.usage_ledger
for select to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[])
);

-- Explicit API grants: no anon access. RLS and GRANT are separate controls.
grant usage on schema public to authenticated, service_role;
grant select, insert, update on public.profiles to authenticated;
grant select on public.institutes, public.institute_members to authenticated;
grant select, update on public.institute_settings to authenticated;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics
to authenticated;
grant select on public.student_enrollments to authenticated;
grant select on public.consent_records to authenticated;
grant select on public.audit_logs, public.usage_ledger to authenticated;

-- Server-only privileges are explicit too; service_role remains server-side only.
grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.institutes, public.institute_members, public.institute_settings to service_role;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments
 to service_role;
grant select, insert on public.consent_records, public.audit_logs, public.usage_ledger to service_role;
grant usage, select on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq to service_role;
grant usage on schema private to service_role;

commit;
),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table private.platform_admins enable row level security;
revoke all on table private.platform_admins from public, anon, authenticated;
grant select, insert, delete on table private.platform_admins to service_role;

create table public.institutes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  status text not null default 'active' check (status in ('active','suspended','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id)
);

create table public.institute_members (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','teacher','student')),
  status text not null default 'invited' check (status in ('invited','active','suspended','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institute_id, user_id),
  unique (user_id, institute_id)
);

create table public.institute_settings (
  institute_id uuid primary key references public.institutes(id) on delete restrict,
  branding jsonb not null default '{}'::jsonb check (jsonb_typeof(branding) = 'object'),
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 80),
  starts_on date not null,
  ends_on date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  check (starts_on <= ends_on),
  unique (id, institute_id),
  unique (institute_id, name)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 160),
  code text,
  description text,
  status text not null default 'active' check (status in ('draft','active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  academic_year_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  level text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, academic_year_id, name),
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  class_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  unique (id, institute_id, class_id),
  unique (institute_id, class_id, name),
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 120),
  code text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  subject_id uuid not null,
  parent_topic_id uuid,
  title text not null check (length(trim(title)) between 1 and 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, institute_id, subject_id),
  foreign key (subject_id, institute_id)
    references public.subjects(id, institute_id) on delete restrict,
  foreign key (parent_topic_id, institute_id, subject_id)
    references public.topics(id, institute_id, subject_id) on delete restrict
);

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  student_user_id uuid not null,
  academic_year_id uuid not null,
  class_id uuid not null,
  batch_id uuid,
  status text not null default 'active' check (status in ('active','completed','suspended','withdrawn')),
  enrolled_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  foreign key (student_user_id, institute_id)
    references public.institute_members(user_id, institute_id) on delete restrict,
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict,
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict,
  foreign key (batch_id, institute_id, class_id)
    references public.batches(id, institute_id, class_id) on delete restrict
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (length(trim(consent_type)) between 1 and 80),
  policy_version text not null check (length(trim(policy_version)) between 1 and 40),
  status text not null check (status in ('granted','declined','withdrawn')),
  recorded_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict,
  check ((status = 'withdrawn') = (withdrawn_at is not null))
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  institute_id uuid references public.institutes(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (length(trim(action)) between 1 and 120),
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create table public.usage_ledger (
  id bigint generated always as identity primary key,
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  feature text not null check (length(trim(feature)) between 1 and 80),
  provider text not null check (length(trim(provider)) between 1 and 80),
  model text not null check (length(trim(model)) between 1 and 120),
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  duration_ms bigint check (duration_ms is null or duration_ms >= 0),
  estimated_cost numeric(14,6) not null default 0 check (estimated_cost >= 0),
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict
);

-- Start from a closed privilege set, even if project defaults change.
revoke all on table
  public.profiles, public.institutes, public.institute_members, public.institute_settings,
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments,
  public.consent_records, public.audit_logs, public.usage_ledger
from public, anon, authenticated, service_role;
revoke all on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq
from public, anon, authenticated, service_role;

create index institute_members_user_status_idx on public.institute_members(user_id, status);
create index institute_members_institute_role_status_idx on public.institute_members(institute_id, role, status);
create index academic_years_institute_idx on public.academic_years(institute_id);
create index courses_institute_status_idx on public.courses(institute_id, status);
create index classes_institute_year_idx on public.classes(institute_id, academic_year_id);
create index batches_institute_class_idx on public.batches(institute_id, class_id);
create index subjects_institute_idx on public.subjects(institute_id);
create index topics_institute_subject_idx on public.topics(institute_id, subject_id);
create index student_enrollments_student_idx on public.student_enrollments(student_user_id, institute_id, status);
create index student_enrollments_batch_idx on public.student_enrollments(institute_id, batch_id);
create index consent_records_user_idx on public.consent_records(user_id, institute_id, recorded_at desc);
create index audit_logs_institute_created_idx on public.audit_logs(institute_id, created_at desc);
create index usage_ledger_institute_created_idx on public.usage_ledger(institute_id, created_at desc);
create index usage_ledger_user_created_idx on public.usage_ledger(user_id, created_at desc);

-- Narrow membership lookup for RLS. It returns only a boolean and cannot be used
-- to enumerate memberships. SECURITY DEFINER avoids recursive RLS on institute_members.
create or replace function private.has_institute_role(_institute_id uuid, _roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.institute_members m
    join public.institutes i on i.id = m.institute_id
    where m.institute_id = _institute_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and i.status = 'active'
      and m.role = any(_roles)
  );
$$;
revoke all on function private.has_institute_role(uuid, text[]) from public, anon;
grant execute on function private.has_institute_role(uuid, text[]) to authenticated;

-- Ensure enrollment rows can only target a currently active student membership.
create or replace function private.validate_student_enrollment()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if not exists (
    select 1
    from public.institute_members m
    where m.institute_id = new.institute_id
      and m.user_id = new.student_user_id
      and m.role = 'student'
      and m.status = 'active'
      and exists (
        select 1 from public.institutes i
        where i.id = m.institute_id and i.status = 'active'
      )
  ) then
    raise exception using
      errcode = '23514',
      message = 'Enrollment requires an active student membership in the same institute';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_student_enrollment() from public, anon, authenticated;
create trigger validate_student_enrollment_before_write
before insert or update of institute_id, student_user_id
on public.student_enrollments
for each row execute function private.validate_student_enrollment();

-- RLS: enable before exposing any table privileges.
alter table public.profiles enable row level security;
alter table public.institutes enable row level security;
alter table public.institute_members enable row level security;
alter table public.institute_settings enable row level security;
alter table public.academic_years enable row level security;
alter table public.courses enable row level security;
alter table public.classes enable row level security;
alter table public.batches enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.consent_records enable row level security;
alter table public.audit_logs enable row level security;
alter table public.usage_ledger enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated using (user_id = (select auth.uid()));
create policy profiles_insert_own on public.profiles
for insert to authenticated with check (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy institutes_select_member on public.institutes
for select to authenticated
using (private.has_institute_role(id, array['owner','admin','teacher','student']::text[]));

create policy institute_members_select_self_or_admin on public.institute_members
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy institute_settings_select_member on public.institute_settings
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy institute_settings_update_admin on public.institute_settings
for update to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy academic_years_read_member on public.academic_years
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy academic_years_manage_admin on public.academic_years
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy courses_read_member on public.courses
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy courses_manage_admin on public.courses
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy classes_read_member on public.classes
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy classes_manage_admin on public.classes
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy batches_read_member on public.batches
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy batches_manage_admin on public.batches
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy subjects_read_member on public.subjects
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy subjects_manage_admin on public.subjects
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy topics_read_member on public.topics
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy topics_manage_admin on public.topics
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy student_enrollments_read_self_or_admin on public.student_enrollments
for select to authenticated
using (
  (student_user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy consent_records_read_self_or_admin on public.consent_records
for select to authenticated
using (
  (user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy audit_logs_read_admin on public.audit_logs
for select to authenticated
using (
  institute_id is not null
  and private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy usage_ledger_read_own on public.usage_ledger
for select to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[])
);

-- Explicit API grants: no anon access. RLS and GRANT are separate controls.
grant usage on schema public to authenticated, service_role;
grant select, insert, update on public.profiles to authenticated;
grant select on public.institutes, public.institute_members to authenticated;
grant select, update on public.institute_settings to authenticated;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics
to authenticated;
grant select on public.student_enrollments to authenticated;
grant select on public.consent_records to authenticated;
grant select on public.audit_logs, public.usage_ledger to authenticated;

-- Server-only privileges are explicit too; service_role remains server-side only.
grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.institutes, public.institute_members, public.institute_settings to service_role;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments
 to service_role;
grant select, insert on public.consent_records, public.audit_logs, public.usage_ledger to service_role;
grant usage, select on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq to service_role;
grant usage on schema private to service_role;

commit;
),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table private.platform_admins enable row level security;
revoke all on table private.platform_admins from public, anon, authenticated;
grant select, insert, delete on table private.platform_admins to service_role;

create table public.institutes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  status text not null default 'active' check (status in ('active','suspended','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id)
);

create table public.institute_members (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','teacher','student')),
  status text not null default 'invited' check (status in ('invited','active','suspended','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institute_id, user_id),
  unique (user_id, institute_id)
);

create table public.institute_settings (
  institute_id uuid primary key references public.institutes(id) on delete restrict,
  branding jsonb not null default '{}'::jsonb check (jsonb_typeof(branding) = 'object'),
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 80),
  starts_on date not null,
  ends_on date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  check (starts_on <= ends_on),
  unique (id, institute_id),
  unique (institute_id, name)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 160),
  code text,
  description text,
  status text not null default 'active' check (status in ('draft','active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  academic_year_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  level text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, academic_year_id, name),
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  class_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 100),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  unique (id, institute_id, class_id),
  unique (institute_id, class_id, name),
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 120),
  code text,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  subject_id uuid not null,
  parent_topic_id uuid,
  title text not null check (length(trim(title)) between 1 and 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, institute_id, subject_id),
  foreign key (subject_id, institute_id)
    references public.subjects(id, institute_id) on delete restrict,
  foreign key (parent_topic_id, institute_id, subject_id)
    references public.topics(id, institute_id, subject_id) on delete restrict
);

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  student_user_id uuid not null,
  academic_year_id uuid not null,
  class_id uuid not null,
  batch_id uuid,
  status text not null default 'active' check (status in ('active','completed','suspended','withdrawn')),
  enrolled_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  foreign key (student_user_id, institute_id)
    references public.institute_members(user_id, institute_id) on delete restrict,
  foreign key (academic_year_id, institute_id)
    references public.academic_years(id, institute_id) on delete restrict,
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict,
  foreign key (batch_id, institute_id, class_id)
    references public.batches(id, institute_id, class_id) on delete restrict
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (length(trim(consent_type)) between 1 and 80),
  policy_version text not null check (length(trim(policy_version)) between 1 and 40),
  status text not null check (status in ('granted','declined','withdrawn')),
  recorded_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict,
  check ((status = 'withdrawn') = (withdrawn_at is not null))
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  institute_id uuid references public.institutes(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (length(trim(action)) between 1 and 120),
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create table public.usage_ledger (
  id bigint generated always as identity primary key,
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  feature text not null check (length(trim(feature)) between 1 and 80),
  provider text not null check (length(trim(provider)) between 1 and 80),
  model text not null check (length(trim(model)) between 1 and 120),
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  duration_ms bigint check (duration_ms is null or duration_ms >= 0),
  estimated_cost numeric(14,6) not null default 0 check (estimated_cost >= 0),
  created_at timestamptz not null default now(),
  foreign key (institute_id, user_id)
    references public.institute_members(institute_id, user_id) on delete restrict
);

-- Start from a closed privilege set, even if project defaults change.
revoke all on table
  public.profiles, public.institutes, public.institute_members, public.institute_settings,
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments,
  public.consent_records, public.audit_logs, public.usage_ledger
from anon, authenticated, service_role;
revoke all on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq
from anon, authenticated, service_role;

create index institute_members_user_status_idx on public.institute_members(user_id, status);
create index institute_members_institute_role_status_idx on public.institute_members(institute_id, role, status);
create index academic_years_institute_idx on public.academic_years(institute_id);
create index courses_institute_status_idx on public.courses(institute_id, status);
create index classes_institute_year_idx on public.classes(institute_id, academic_year_id);
create index batches_institute_class_idx on public.batches(institute_id, class_id);
create index subjects_institute_idx on public.subjects(institute_id);
create index topics_institute_subject_idx on public.topics(institute_id, subject_id);
create index student_enrollments_student_idx on public.student_enrollments(student_user_id, institute_id, status);
create index student_enrollments_batch_idx on public.student_enrollments(institute_id, batch_id);
create index consent_records_user_idx on public.consent_records(user_id, institute_id, recorded_at desc);
create index audit_logs_institute_created_idx on public.audit_logs(institute_id, created_at desc);
create index usage_ledger_institute_created_idx on public.usage_ledger(institute_id, created_at desc);
create index usage_ledger_user_created_idx on public.usage_ledger(user_id, created_at desc);

-- Narrow membership lookup for RLS. It returns only a boolean and cannot be used
-- to enumerate memberships. SECURITY DEFINER avoids recursive RLS on institute_members.
create or replace function private.has_institute_role(_institute_id uuid, _roles text[])
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.institute_members m
    join public.institutes i on i.id = m.institute_id
    where m.institute_id = _institute_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and i.status = 'active'
      and m.role = any(_roles)
  );
$$;
revoke all on function private.has_institute_role(uuid, text[]) from public, anon;
grant execute on function private.has_institute_role(uuid, text[]) to authenticated;

-- Ensure enrollment rows can only target a currently active student membership.
create or replace function private.validate_student_enrollment()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if not exists (
    select 1
    from public.institute_members m
    where m.institute_id = new.institute_id
      and m.user_id = new.student_user_id
      and m.role = 'student'
      and m.status = 'active'
  ) then
    raise exception using
      errcode = '23514',
      message = 'Enrollment requires an active student membership in the same institute';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_student_enrollment() from public, anon, authenticated;
create trigger validate_student_enrollment_before_write
before insert or update of institute_id, student_user_id
on public.student_enrollments
for each row execute function private.validate_student_enrollment();

-- RLS: enable before exposing any table privileges.
alter table public.profiles enable row level security;
alter table public.institutes enable row level security;
alter table public.institute_members enable row level security;
alter table public.institute_settings enable row level security;
alter table public.academic_years enable row level security;
alter table public.courses enable row level security;
alter table public.classes enable row level security;
alter table public.batches enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.consent_records enable row level security;
alter table public.audit_logs enable row level security;
alter table public.usage_ledger enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[])
);
create policy profiles_insert_own on public.profiles
for insert to authenticated with check (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy institutes_select_member on public.institutes
for select to authenticated
using (private.has_institute_role(id, array['owner','admin','teacher','student']::text[]));

create policy institute_members_select_self_or_admin on public.institute_members
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy institute_settings_select_member on public.institute_settings
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy institute_settings_update_admin on public.institute_settings
for update to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy academic_years_read_member on public.academic_years
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy academic_years_manage_admin on public.academic_years
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy courses_read_member on public.courses
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy courses_manage_admin on public.courses
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy classes_read_member on public.classes
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy classes_manage_admin on public.classes
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy batches_read_member on public.batches
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy batches_manage_admin on public.batches
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy subjects_read_member on public.subjects
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy subjects_manage_admin on public.subjects
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy topics_read_member on public.topics
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]));
create policy topics_manage_admin on public.topics
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));

create policy student_enrollments_read_self_or_admin on public.student_enrollments
for select to authenticated
using (
  (student_user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy consent_records_read_self_or_admin on public.consent_records
for select to authenticated
using (
  (user_id = (select auth.uid())
   and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[]))
  or private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy audit_logs_read_admin on public.audit_logs
for select to authenticated
using (
  institute_id is not null
  and private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy usage_ledger_read_own on public.usage_ledger
for select to authenticated
using (
  user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['owner','admin','teacher','student']::text[])
);

-- Explicit API grants: no anon access. RLS and GRANT are separate controls.
grant usage on schema public to authenticated, service_role;
grant select, insert, update on public.profiles to authenticated;
grant select on public.institutes, public.institute_members to authenticated;
grant select, update on public.institute_settings to authenticated;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics
to authenticated;
grant select on public.student_enrollments to authenticated;
grant select on public.consent_records to authenticated;
grant select on public.audit_logs, public.usage_ledger to authenticated;

-- Server-only privileges are explicit too; service_role remains server-side only.
grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.institutes, public.institute_members, public.institute_settings to service_role;
grant select, insert, update on
  public.academic_years, public.courses, public.classes, public.batches,
  public.subjects, public.topics, public.student_enrollments
 to service_role;
grant select, insert on public.consent_records, public.audit_logs, public.usage_ledger to service_role;
grant usage, select on sequence public.audit_logs_id_seq, public.usage_ledger_id_seq to service_role;
grant usage on schema private to service_role;

commit;
