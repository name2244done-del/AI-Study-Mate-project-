-- Phase 4: teacher assignments and institute-scoped learning materials
begin;

create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  teacher_user_id uuid not null,
  class_id uuid not null,
  batch_id uuid,
  subject_id uuid,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  foreign key (teacher_user_id, institute_id)
    references public.institute_members(user_id, institute_id) on delete restrict,
  foreign key (class_id, institute_id)
    references public.classes(id, institute_id) on delete restrict,
  foreign key (batch_id, institute_id, class_id)
    references public.batches(id, institute_id, class_id) on delete restrict,
  foreign key (subject_id, institute_id)
    references public.subjects(id, institute_id) on delete restrict
);

create unique index teacher_assignments_scope_uidx
on public.teacher_assignments (
  institute_id, teacher_user_id, class_id,
  coalesce(batch_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(subject_id, '00000000-0000-0000-0000-000000000000'::uuid)
);

create table public.learning_materials (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  assignment_id uuid not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null check (length(trim(title)) between 2 and 180),
  summary text check (summary is null or length(summary) <= 600),
  content text not null check (length(trim(content)) between 1 and 50000),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  unique (id, institute_id),
  foreign key (assignment_id, institute_id)
    references public.teacher_assignments(id, institute_id) on delete restrict,
  check ((status = 'published') = (published_at is not null))
);

create index teacher_assignments_teacher_idx
on public.teacher_assignments(institute_id, teacher_user_id, class_id);
create index learning_materials_assignment_status_idx
on public.learning_materials(institute_id, assignment_id, status, updated_at desc);

create or replace function private.validate_teacher_assignment()
returns trigger language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if not exists (
    select 1 from public.institute_members m
    join public.institutes i on i.id = m.institute_id
    where m.institute_id = new.institute_id
      and m.user_id = new.teacher_user_id
      and m.role = 'teacher' and m.status = 'active' and i.status = 'active'
  ) then
    raise exception using errcode = '23514',
      message = 'Assignment requires an active teacher in the same institute';
  end if;
  if not exists (
    select 1 from public.institute_members m
    where m.institute_id = new.institute_id
      and m.user_id = new.created_by and m.role in ('owner','admin')
      and m.status = 'active'
  ) then
    raise exception using errcode = '23514',
      message = 'Assignment creator must be an active institute owner or admin';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_teacher_assignment() from public, anon, authenticated;
create trigger validate_teacher_assignment_before_write
before insert or update of institute_id, teacher_user_id, created_by
on public.teacher_assignments for each row execute function private.validate_teacher_assignment();

alter table public.teacher_assignments enable row level security;
alter table public.learning_materials enable row level security;

create policy teacher_assignments_admin_manage on public.teacher_assignments
for all to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]))
with check (private.has_institute_role(institute_id, array['owner','admin']::text[]));
create policy teacher_assignments_teacher_read_own on public.teacher_assignments
for select to authenticated using (teacher_user_id = (select auth.uid()));

create policy teacher_assignments_student_read_enrolled on public.teacher_assignments
for select to authenticated
using (
  exists (
    select 1 from public.student_enrollments e
    where e.institute_id = teacher_assignments.institute_id
      and e.class_id = teacher_assignments.class_id
      and e.student_user_id = (select auth.uid())
      and e.status = 'active'
      and (teacher_assignments.batch_id is null or teacher_assignments.batch_id = e.batch_id)
  )
);

create policy learning_materials_admin_read on public.learning_materials
for select to authenticated
using (private.has_institute_role(institute_id, array['owner','admin']::text[]));
create policy learning_materials_teacher_manage_own on public.learning_materials
for all to authenticated
using (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.teacher_assignments a
    where a.id = learning_materials.assignment_id
      and a.institute_id = learning_materials.institute_id
      and a.teacher_user_id = (select auth.uid())
  )
)
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.teacher_assignments a
    where a.id = learning_materials.assignment_id
      and a.institute_id = learning_materials.institute_id
      and a.teacher_user_id = (select auth.uid())
  )
);
create policy learning_materials_student_read_published on public.learning_materials
for select to authenticated
using (
  status = 'published'
  and exists (
    select 1
    from public.teacher_assignments a
    join public.student_enrollments e
      on e.institute_id = a.institute_id
     and e.class_id = a.class_id
     and e.student_user_id = (select auth.uid())
     and e.status = 'active'
     and (a.batch_id is null or a.batch_id = e.batch_id)
    where a.id = learning_materials.assignment_id
      and a.institute_id = learning_materials.institute_id
  )
);

grant select, insert, update, delete on public.teacher_assignments to authenticated;
grant select, insert, update, delete on public.learning_materials to authenticated;
grant select, insert, update, delete on public.teacher_assignments, public.learning_materials to service_role;

commit;
