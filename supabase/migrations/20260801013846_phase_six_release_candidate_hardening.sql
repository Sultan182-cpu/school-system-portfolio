-- Phase 6 Gate A: preserve the existing authorization unions while ensuring
-- PostgreSQL evaluates a single permissive SELECT policy per role/table.

drop policy if exists academic_terms_select_authorized on public.academic_terms;
drop policy if exists terms_select_own_assignment on public.academic_terms;
create policy academic_terms_select_access on public.academic_terms
for select to authenticated using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
  or (
    private.is_active_school_member(school_id)
    and exists (
      select 1
      from public.teacher_assignments assignment
      join public.staff member
        on member.school_id = assignment.school_id
       and member.id = assignment.staff_id
      where assignment.school_id = academic_terms.school_id
        and assignment.academic_term_id = academic_terms.id
        and assignment.archived_at is null
        and member.profile_id = (select auth.uid())
    )
  )
);

drop policy if exists academic_years_select_authorized on public.academic_years;
drop policy if exists years_select_own_assignment on public.academic_years;
create policy academic_years_select_access on public.academic_years
for select to authenticated using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
  or (
    private.is_active_school_member(school_id)
    and exists (
      select 1
      from public.teacher_assignments assignment
      join public.staff member
        on member.school_id = assignment.school_id
       and member.id = assignment.staff_id
      where assignment.school_id = academic_years.school_id
        and assignment.academic_year_id = academic_years.id
        and assignment.archived_at is null
        and member.profile_id = (select auth.uid())
    )
  )
);

drop policy if exists classrooms_select_authorized on public.classrooms;
drop policy if exists classrooms_select_own_assignment on public.classrooms;
create policy classrooms_select_access on public.classrooms
for select to authenticated using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
  or (
    private.is_active_school_member(school_id)
    and exists (
      select 1
      from public.teacher_assignments assignment
      join public.staff member
        on member.school_id = assignment.school_id
       and member.id = assignment.staff_id
      where assignment.school_id = classrooms.school_id
        and assignment.classroom_id = classrooms.id
        and assignment.archived_at is null
        and member.profile_id = (select auth.uid())
    )
  )
);

drop policy if exists grades_select_authorized on public.grade_levels;
drop policy if exists grades_select_own_assignment on public.grade_levels;
create policy grade_levels_select_access on public.grade_levels
for select to authenticated using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
  or (
    private.is_active_school_member(school_id)
    and exists (
      select 1
      from public.teacher_assignments assignment
      join public.staff member
        on member.school_id = assignment.school_id
       and member.id = assignment.staff_id
      where assignment.school_id = grade_levels.school_id
        and assignment.grade_level_id = grade_levels.id
        and assignment.archived_at is null
        and member.profile_id = (select auth.uid())
    )
  )
);

drop policy if exists profiles_select_follow_up_authorized on public.profiles;
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_access on public.profiles
for select to authenticated using (
  id = (select auth.uid())
  or private.can_view_follow_up_profile(id)
);

drop policy if exists school_members_select_follow_up_authorized on public.school_members;
drop policy if exists school_members_select_self_or_authorized on public.school_members;
create policy school_members_select_access on public.school_members
for select to authenticated using (
  user_id = (select auth.uid())
  or private.has_school_permission(school_id, 'users.view')
  or private.can_view_follow_up_member(id, school_id)
);

drop policy if exists staff_select_attendance_authorized on public.staff;
drop policy if exists staff_select_authorized on public.staff;
drop policy if exists staff_select_follow_up_authorized on public.staff;
drop policy if exists staff_select_self_assignment on public.staff;
create policy staff_select_access on public.staff
for select to authenticated using (
  private.has_school_permission(school_id, 'staff_attendance.view')
  or private.has_school_permission(school_id, 'staff.view')
  or private.can_view_follow_up_target('staff'::public.follow_up_target_type, id, school_id)
  or (
    profile_id = (select auth.uid())
    and private.is_active_school_member(school_id)
  )
);

drop policy if exists enrollments_select_attendance_assignment on public.student_enrollments;
drop policy if exists enrollments_select_authorized on public.student_enrollments;
create policy student_enrollments_select_access on public.student_enrollments
for select to authenticated using (
  private.has_school_permission(school_id, 'students.view')
  or private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_attendance_assignment(
    school_id,
    classroom_id,
    greatest(effective_from, private.attendance_school_today(school_id))
  )
);

drop policy if exists students_select_attendance_assignment on public.students;
drop policy if exists students_select_authorized on public.students;
drop policy if exists students_select_follow_up_authorized on public.students;
create policy students_select_access on public.students
for select to authenticated using (
  private.has_school_permission(school_id, 'students.view')
  or private.can_view_follow_up_target('student'::public.follow_up_target_type, id, school_id)
  or exists (
    select 1
    from public.student_enrollments enrollment
    where enrollment.school_id = students.school_id
      and enrollment.student_id = students.id
      and private.has_attendance_assignment(
        enrollment.school_id,
        enrollment.classroom_id,
        greatest(
          enrollment.effective_from,
          private.attendance_school_today(enrollment.school_id)
        )
      )
  )
);
