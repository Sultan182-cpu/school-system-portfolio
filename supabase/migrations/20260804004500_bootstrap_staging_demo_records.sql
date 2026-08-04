begin;

create function public.bootstrap_staging_demo_records(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  demo record;
  selected_school_id uuid;
  selected_year_id uuid;
  selected_stage_id uuid;
  selected_grade_id uuid;
  selected_classroom_id uuid;
  selected_student_id uuid;
  selected_guardian_id uuid;
  selected_enrollment_id uuid;
begin
  if payload->>'environment' <> 'staging'
    or payload->>'confirmation' <> 'CREATE_STAGING_DEMO_DATA'
    or payload->>'classification' <> 'synthetic'
  then
    raise exception 'staging_bootstrap_confirmation_required' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('school-system-staging-demo-records')
  );

  for demo in
    select *
    from (values
      (
        'STAGE-ALPHA', 'STAGE-A-STU-001', 'طالب', 'ألفا', 'male'::public.person_gender,
        '+999300000001', 'guardian.alpha@example.invalid',
        'STAGE-A-EMP-001', 'معلم', 'ألفا', 'teacher'::public.staff_type,
        'معلم تجريبي', 'teacher.alpha@example.invalid'
      ),
      (
        'STAGE-BETA', 'STAGE-B-STU-001', 'طالبة', 'بيتا', 'female'::public.person_gender,
        '+999300000002', 'guardian.beta@example.invalid',
        'STAGE-B-EMP-001', 'موظفة', 'بيتا', 'administrator'::public.staff_type,
        'إدارية تجريبية', 'staff.beta@example.invalid'
      )
    ) as rows(
      school_code, student_number, student_first_name, student_last_name,
      student_gender, guardian_phone, guardian_email, employee_number,
      staff_first_name, staff_last_name, staff_kind, job_title, staff_email
    )
  loop
    select school.id into selected_school_id
    from public.schools as school
    where school.code = demo.school_code;

    if selected_school_id is null then
      raise exception 'staging_bootstrap_target_missing' using errcode = '23503';
    end if;

    insert into public.academic_years (
      school_id, name, start_date, end_date, status, is_current
    )
    values (
      selected_school_id, '2026/2027 — بيانات Staging',
      '2026-01-01', '2027-06-30', 'active', true
    )
    on conflict (school_id, name) do update set
      start_date = excluded.start_date,
      end_date = excluded.end_date,
      status = excluded.status,
      is_current = excluded.is_current,
      archived_at = null,
      archived_by = null
    returning id into selected_year_id;

    insert into public.education_stages (
      school_id, name, code, sequence, is_active
    )
    values (
      selected_school_id, 'المرحلة الابتدائية التجريبية', 'PRI', 1, true
    )
    on conflict (school_id, code) do update set
      name = excluded.name,
      sequence = excluded.sequence,
      is_active = excluded.is_active,
      archived_at = null,
      archived_by = null
    returning id into selected_stage_id;

    insert into public.grade_levels (
      school_id, education_stage_id, name, code, sequence, is_active
    )
    values (
      selected_school_id, selected_stage_id,
      'الصف الأول التجريبي', 'PRI-1', 1, true
    )
    on conflict (school_id, code) do update set
      education_stage_id = excluded.education_stage_id,
      name = excluded.name,
      sequence = excluded.sequence,
      is_active = excluded.is_active,
      archived_at = null,
      archived_by = null
    returning id into selected_grade_id;

    insert into public.classrooms (
      school_id, academic_year_id, grade_level_id, name, code, capacity, status
    )
    values (
      selected_school_id, selected_year_id, selected_grade_id,
      'أ التجريبي', 'PRI-1-A', 20, 'active'
    )
    on conflict (school_id, academic_year_id, code) do update set
      grade_level_id = excluded.grade_level_id,
      name = excluded.name,
      capacity = excluded.capacity,
      status = excluded.status,
      archived_at = null,
      archived_by = null
    returning id into selected_classroom_id;

    insert into public.students (
      school_id, student_number, first_name, last_name, full_name,
      gender, date_of_birth, nationality, status, notes
    )
    values (
      selected_school_id, demo.student_number,
      demo.student_first_name, demo.student_last_name,
      demo.student_first_name || ' ' || demo.student_last_name || ' التجريبي',
      demo.student_gender, '2015-01-01', 'افتراضية', 'active',
      'سجل مصطنع لاختبارات Staging فقط.'
    )
    on conflict (school_id, student_number) do update set
      first_name = excluded.first_name,
      last_name = excluded.last_name,
      gender = excluded.gender,
      date_of_birth = excluded.date_of_birth,
      nationality = excluded.nationality,
      status = excluded.status,
      notes = excluded.notes,
      archived_at = null,
      archived_by = null
    returning id into selected_student_id;

    select guardian.id into selected_guardian_id
    from public.guardians as guardian
    where guardian.school_id = selected_school_id
      and guardian.phone = demo.guardian_phone
    limit 1;

    if selected_guardian_id is null then
      insert into public.guardians (
        school_id, full_name, phone, email, status
      )
      values (
        selected_school_id,
        'ولي ' || demo.student_last_name || ' التجريبي',
        demo.guardian_phone, demo.guardian_email, 'active'
      )
      returning id into selected_guardian_id;
    else
      update public.guardians
      set full_name = 'ولي ' || demo.student_last_name || ' التجريبي',
          email = demo.guardian_email,
          status = 'active',
          archived_at = null,
          archived_by = null
      where id = selected_guardian_id;
    end if;

    insert into public.student_guardians (
      school_id, student_id, guardian_id, relationship,
      is_primary, can_receive_notifications, can_pick_up_student
    )
    values (
      selected_school_id, selected_student_id, selected_guardian_id,
      'legal_guardian', true, true, false
    )
    on conflict (school_id, student_id, guardian_id, relationship) do update set
      is_primary = excluded.is_primary,
      can_receive_notifications = excluded.can_receive_notifications,
      can_pick_up_student = excluded.can_pick_up_student,
      archived_at = null,
      archived_by = null;

    select enrollment.id into selected_enrollment_id
    from public.student_enrollments as enrollment
    where enrollment.school_id = selected_school_id
      and enrollment.student_id = selected_student_id
      and enrollment.academic_year_id = selected_year_id
      and enrollment.status = 'active'
      and enrollment.archived_at is null
    limit 1;

    if selected_enrollment_id is null then
      insert into public.student_enrollments (
        school_id, student_id, academic_year_id, grade_level_id,
        classroom_id, status, enrolled_at, effective_from
      )
      values (
        selected_school_id, selected_student_id, selected_year_id,
        selected_grade_id, selected_classroom_id, 'active',
        '2026-01-01', '2026-01-01'
      );
    else
      update public.student_enrollments
      set grade_level_id = selected_grade_id,
          classroom_id = selected_classroom_id,
          enrolled_at = '2026-01-01',
          effective_from = '2026-01-01'
      where id = selected_enrollment_id;
    end if;

    insert into public.staff (
      school_id, employee_number, first_name, last_name, full_name,
      staff_type, job_title, email, hire_date, status
    )
    values (
      selected_school_id, demo.employee_number,
      demo.staff_first_name, demo.staff_last_name,
      demo.staff_first_name || ' ' || demo.staff_last_name || ' التجريبي',
      demo.staff_kind, demo.job_title, demo.staff_email,
      '2026-01-01', 'active'
    )
    on conflict (school_id, employee_number) do update set
      first_name = excluded.first_name,
      last_name = excluded.last_name,
      staff_type = excluded.staff_type,
      job_title = excluded.job_title,
      email = excluded.email,
      hire_date = excluded.hire_date,
      status = excluded.status,
      archived_at = null,
      archived_by = null;
  end loop;

  return jsonb_build_object(
    'schools', (select count(*) from public.schools where code in ('STAGE-ALPHA', 'STAGE-BETA')),
    'students', (
      select count(*) from public.students
      where student_number in ('STAGE-A-STU-001', 'STAGE-B-STU-001')
    ),
    'staff', (
      select count(*) from public.staff
      where employee_number in ('STAGE-A-EMP-001', 'STAGE-B-EMP-001')
    )
  );
end;
$$;

revoke all on function public.bootstrap_staging_demo_records(jsonb)
  from public, anon, authenticated;
grant execute on function public.bootstrap_staging_demo_records(jsonb)
  to service_role;

commit;
