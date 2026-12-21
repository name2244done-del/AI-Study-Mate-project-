-- Phase 4 security hardening: deny suspended/removed teachers direct API access
begin;
drop policy if exists teacher_assignments_teacher_read_own on public.teacher_assignments;
create policy teacher_assignments_teacher_read_own on public.teacher_assignments
for select to authenticated
using (
  teacher_user_id = (select auth.uid())
  and private.has_institute_role(institute_id, array['teacher']::text[])
);

drop policy if exists learning_materials_teacher_manage_own on public.learning_materials;
create policy learning_materials_teacher_manage_own on public.learning_materials
for all to authenticated
using (
  created_by = (select auth.uid())
  and private.has_institute_role(institute_id, array['teacher']::text[])
  and exists (
    select 1 from public.teacher_assignments a
    where a.id = learning_materials.assignment_id
      and a.institute_id = learning_materials.institute_id
      and a.teacher_user_id = (select auth.uid())
  )
)
with check (
  created_by = (select auth.uid())
  and private.has_institute_role(institute_id, array['teacher']::text[])
  and exists (
    select 1 from public.teacher_assignments a
    where a.id = learning_materials.assignment_id
      and a.institute_id = learning_materials.institute_id
      and a.teacher_user_id = (select auth.uid())
  )
);
commit;
