-- Phase 4 private learning-resource uploads
begin;

alter table public.learning_materials
  add column resource_path text,
  add column resource_filename text,
  add column resource_mime_type text,
  add column resource_size bigint,
  add constraint learning_materials_resource_metadata_check check (
    (resource_path is null and resource_filename is null and resource_mime_type is null and resource_size is null)
    or
    (resource_path is not null and resource_filename is not null and resource_mime_type in ('application/pdf','image/jpeg','image/png','image/webp','text/plain') and resource_size between 1 and 10485760)
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'learning-resources', 'learning-resources', false, 10485760,
  array['application/pdf','image/jpeg','image/png','image/webp','text/plain']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

create policy learning_resources_teacher_upload on storage.objects
for insert to authenticated
with check (
  bucket_id = 'learning-resources'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1 from public.teacher_assignments a
    where a.institute_id::text = (storage.foldername(name))[1]
      and a.teacher_user_id = (select auth.uid())
      and a.id::text = (storage.foldername(name))[3]
      and private.has_institute_role(a.institute_id, array['teacher']::text[])
  )
);

create policy learning_resources_read_scoped on storage.objects
for select to authenticated
using (
  bucket_id = 'learning-resources'
  and (
    (
      (storage.foldername(name))[2] = (select auth.uid())::text
      and exists (
        select 1 from public.teacher_assignments a
        where a.institute_id::text = (storage.foldername(name))[1]
          and a.teacher_user_id = (select auth.uid())
          and a.id::text = (storage.foldername(name))[3]
          and private.has_institute_role(a.institute_id, array['teacher']::text[])
      )
    )
    or exists (
      select 1 from public.learning_materials m
      where m.resource_path = storage.objects.name
        and m.status = 'published'
        and m.resource_path is not null
    )
  )
);

create policy learning_resources_teacher_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'learning-resources'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1 from public.teacher_assignments a
    where a.institute_id::text = (storage.foldername(name))[1]
      and a.teacher_user_id = (select auth.uid())
      and a.id::text = (storage.foldername(name))[3]
      and private.has_institute_role(a.institute_id, array['teacher']::text[])
  )
);

commit;
