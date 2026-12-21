-- Phase 4 follow-up: scoped profile display and audit writes without service-role use
begin;

create policy profiles_select_institute_admins on public.profiles
for select to authenticated
using (
  exists (
    select 1 from public.institute_members m
    where m.user_id = profiles.user_id
      and private.has_institute_role(m.institute_id, array['owner','admin']::text[])
  )
);

create policy audit_logs_insert_institute_admin on public.audit_logs
for insert to authenticated
with check (
  actor_user_id = (select auth.uid())
  and institute_id is not null
  and private.has_institute_role(institute_id, array['owner','admin']::text[])
);

create policy audit_logs_insert_teacher_material on public.audit_logs
for insert to authenticated
with check (
  actor_user_id = (select auth.uid())
  and institute_id is not null
  and target_type = 'learning_material'
  and private.has_institute_role(institute_id, array['teacher']::text[])
);

grant insert on public.audit_logs to authenticated;

commit;
