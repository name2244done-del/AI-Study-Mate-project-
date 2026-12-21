-- Restrict teacher audit inserts to real materials they own.
begin;
drop policy if exists audit_logs_insert_teacher_material on public.audit_logs;
create policy audit_logs_insert_teacher_material on public.audit_logs
for insert to authenticated
with check (
  actor_user_id = (select auth.uid())
  and institute_id is not null
  and target_type = 'learning_material'
  and action in (
    'learning_material.created',
    'learning_material.updated',
    'learning_material.published',
    'learning_material.archived',
    'learning_resource.uploaded',
    'learning_resource.removed'
  )
  and private.has_institute_role(institute_id, array['teacher']::text[])
  and exists (
    select 1 from public.learning_materials m
    where m.id::text = audit_logs.target_id
      and m.institute_id = audit_logs.institute_id
      and m.created_by = (select auth.uid())
  )
);
commit;
