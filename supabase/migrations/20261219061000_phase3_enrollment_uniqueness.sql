-- Prevent concurrent requests from creating duplicate enrolments for the same
-- student, institute, academic year and class. Re-enrolment updates the existing
-- row, so the natural key is unique across all enrolment statuses.
begin;

do $$
begin
  if exists (
    select 1
    from public.student_enrollments
    group by institute_id, student_user_id, academic_year_id, class_id
    having count(*) > 1
  ) then
    raise exception 'Cannot add enrolment uniqueness: duplicate student/class/year records already exist';
  end if;
end
$$;

create unique index if not exists student_enrollments_student_class_year_uidx
  on public.student_enrollments (institute_id, student_user_id, academic_year_id, class_id);

commit;
