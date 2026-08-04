begin;

create extension if not exists pgtap with schema extensions;
select plan(31);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('a0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase2-a@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase2-b@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase2-none@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase2-inactive@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a0000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase2-read@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.schools (id, name, code)
values
  ('a1000000-0000-4000-8000-000000000001', 'مدرسة المرحلة الثانية أ', 'PHASE2-A'),
  ('a1000000-0000-4000-8000-000000000002', 'مدرسة المرحلة الثانية ب', 'PHASE2-B');

insert into public.profiles (id, full_name, active_school_id)
values
  ('a0000000-0000-4000-8000-000000000001', 'مدير المدرسة أ', 'a1000000-0000-4000-8000-000000000001'),
  ('a0000000-0000-4000-8000-000000000002', 'مدير المدرسة ب', 'a1000000-0000-4000-8000-000000000002'),
  ('a0000000-0000-4000-8000-000000000003', 'بلا عضوية', null),
  ('a0000000-0000-4000-8000-000000000004', 'عضو غير نشط', 'a1000000-0000-4000-8000-000000000001'),
  ('a0000000-0000-4000-8000-000000000005', 'قارئ المدرسة أ', 'a1000000-0000-4000-8000-000000000001');

insert into public.school_members (id, school_id, user_id, status)
values
  ('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'active'),
  ('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'active'),
  ('a2000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'disabled'),
  ('a2000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000005', 'active');

insert into public.roles (id, school_id, key, name)
values
  ('a3000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'phase2-admin-a', 'مدير أ'),
  ('a3000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'phase2-admin-b', 'مدير ب'),
  ('a3000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000001', 'phase2-reader', 'قارئ');

insert into public.role_permissions (role_id, permission_id)
select role_id, permission.id
from (
  values
    ('a3000000-0000-4000-8000-000000000001'::uuid),
    ('a3000000-0000-4000-8000-000000000002'::uuid)
) as target(role_id)
cross join public.permissions as permission
where permission.key like 'academic_structure.%'
   or permission.key like 'students.%'
   or permission.key like 'guardians.%'
   or permission.key like 'staff.%';

insert into public.role_permissions (role_id, permission_id)
select 'a3000000-0000-4000-8000-000000000005', id
from public.permissions
where key in (
  'academic_structure.view', 'students.view', 'guardians.view', 'staff.view'
);

insert into public.school_member_roles (school_member_id, school_id, role_id)
values
  ('a2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001'),
  ('a2000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000002'),
  ('a2000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000005');

insert into public.academic_years (
  id, school_id, name, start_date, end_date, status, is_current
)
values
  ('a4000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', '2026 أ', '2026-01-01', '2026-12-31', 'active', true),
  ('a4000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', '2026 ب', '2026-01-01', '2026-12-31', 'active', true);

insert into public.education_stages (id, school_id, name, code, sequence)
values
  ('a4100000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'مرحلة أ', 'A-ST', 1),
  ('a4100000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'مرحلة ب', 'B-ST', 1);

insert into public.grade_levels (
  id, school_id, education_stage_id, name, code, sequence
)
values
  ('a4200000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a4100000-0000-4000-8000-000000000001', 'صف أ', 'A-GR', 1),
  ('a4200000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'a4100000-0000-4000-8000-000000000002', 'صف ب', 'B-GR', 1);

insert into public.classrooms (
  id, school_id, academic_year_id, grade_level_id, name, code, capacity, status
)
values
  ('a4300000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'a4200000-0000-4000-8000-000000000001', 'أ', 'A-1', 10, 'active'),
  ('a4300000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'a4200000-0000-4000-8000-000000000001', 'ب', 'A-2', 10, 'active'),
  ('a4300000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000002', 'a4200000-0000-4000-8000-000000000002', 'أ', 'B-1', 10, 'active');

insert into public.students (
  id, school_id, student_number, first_name, last_name, full_name, gender, status
)
values
  ('a5000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'SAME-1', 'طالب', 'ألف', 'يولد', 'male', 'active'),
  ('a5000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'SAME-1', 'طالب', 'باء', 'يولد', 'male', 'active');

insert into public.guardians (id, school_id, full_name, phone, status)
values
  ('a5100000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'ولي المدرسة ألف', '+999200000001', 'active'),
  ('a5100000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'ولي المدرسة باء', '+999200000002', 'active');

insert into public.student_guardians (
  id, school_id, student_id, guardian_id, relationship, is_primary
)
values (
  'a5200000-0000-4000-8000-000000000001',
  'a1000000-0000-4000-8000-000000000001',
  'a5000000-0000-4000-8000-000000000001',
  'a5100000-0000-4000-8000-000000000001',
  'father',
  true
);

insert into public.student_enrollments (
  id, school_id, student_id, academic_year_id, grade_level_id, classroom_id,
  status, enrolled_at, effective_from
)
values
  ('a5300000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'a4200000-0000-4000-8000-000000000001', 'a4300000-0000-4000-8000-000000000001', 'active', '2026-01-01', '2026-01-01'),
  ('a5300000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'a5000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000002', 'a4200000-0000-4000-8000-000000000002', 'a4300000-0000-4000-8000-000000000003', 'active', '2026-01-01', '2026-01-01');

select tables_are(
  'public',
  array[
    'access_events', 'academic_terms', 'academic_years', 'asset_assignments', 'asset_categories',
    'asset_status_history', 'assets', 'attendance_settings', 'audit_logs', 'classrooms',
    'education_stages', 'follow_up_assignees', 'follow_up_categories',
    'follow_up_comments', 'follow_up_events', 'follow_up_status_history',
    'follow_ups', 'grade_levels', 'guardians', 'permissions', 'profiles',
    'inventory_count_items', 'inventory_counts', 'maintenance_requests',
    'maintenance_updates', 'maintenance_work_orders', 'membership_status_history',
    'role_assignment_history', 'role_permissions', 'roles',
    'school_member_roles', 'school_members',
    'school_invitations', 'school_locations', 'schools', 'safety_categories', 'safety_checklist_items',
    'safety_checklist_templates', 'safety_finding_events', 'safety_findings',
    'safety_inspection_events', 'safety_inspection_items', 'safety_inspections',
    'staff', 'staff_attendance_entries', 'staff_attendance_excuses',
    'staff_attendance_registers', 'staff_attendance_settings', 'student_attendance_entries',
    'student_attendance_excuses', 'student_attendance_registers',
    'student_enrollments', 'student_guardians', 'students',
    'subjects', 'teacher_assignments', 'user_staff_link_history'
  ],
  'جميع جداول المراحل الحالية موجودة'
);

select ok(
  not exists (
    select 1 from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relname in (
        'academic_years', 'academic_terms', 'education_stages', 'grade_levels',
        'classrooms', 'students', 'guardians', 'student_guardians',
        'student_enrollments', 'staff'
      )
      and not pg_class.relrowsecurity
  ),
  'RLS مفعل على كل جداول المرحلة الثانية'
);

select ok(
  not has_table_privilege('anon', 'public.students', 'SELECT'),
  'anon لا يقرأ الطلاب'
);
select ok(
  not has_table_privilege('anon', 'public.staff', 'SELECT'),
  'anon لا يقرأ الموظفين'
);
select ok(
  not has_table_privilege('authenticated', 'public.students', 'DELETE'),
  'لا توجد صلاحية حذف الطلاب'
);
select ok(
  not has_table_privilege('authenticated', 'public.staff', 'UPDATE'),
  'الكتابة المباشرة على الموظفين ممنوعة'
);
select throws_ok(
  $$insert into public.academic_years (school_id, name, start_date, end_date, status, is_current)
    values ('a1000000-0000-4000-8000-000000000001', 'سنة ثانية', '2027-01-01', '2027-12-31', 'active', true)$$,
  '23505',
  null,
  'سنة حالية واحدة فقط'
);
select throws_ok(
  $$insert into public.students (school_id, student_number, first_name, last_name, full_name, gender)
    values ('a1000000-0000-4000-8000-000000000001', 'SAME-1', 'تكرار', 'داخل', 'يولد', 'male')$$,
  '23505',
  null,
  'الرقم الطلابي لا يتكرر داخل المدرسة'
);
select lives_ok(
  $$insert into public.students (school_id, student_number, first_name, last_name, full_name, gender)
    values ('a1000000-0000-4000-8000-000000000002', 'OTHER-SCHOOL', 'رقم', 'جديد', 'يولد', 'male')$$,
  'يسمح بالأرقام المستقلة بين المدارس'
);
select throws_ok(
  $$insert into public.student_guardians (school_id, student_id, guardian_id, relationship)
    values ('a1000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001', 'a5100000-0000-4000-8000-000000000002', 'mother')$$,
  '23503',
  null,
  'يمنع ربط ولي أمر من مدرسة أخرى'
);
select throws_ok(
  $$insert into public.student_enrollments (school_id, student_id, academic_year_id, grade_level_id, classroom_id, status)
    values ('a1000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'a4200000-0000-4000-8000-000000000001', 'a4300000-0000-4000-8000-000000000003', 'active')$$,
  '23514',
  'enrollment_academic_mismatch',
  'يمنع فصلًا من مدرسة أخرى'
);
select throws_ok(
  $$insert into public.student_enrollments (school_id, student_id, academic_year_id, grade_level_id, classroom_id, status)
    values ('a1000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'a4200000-0000-4000-8000-000000000001', 'a4300000-0000-4000-8000-000000000002', 'active')$$,
  '23505',
  null,
  'يمنع تسجيلين نشطين في السنة'
);
select throws_ok(
  $$insert into public.student_guardians (school_id, student_id, guardian_id, relationship, is_primary)
    values ('a1000000-0000-4000-8000-000000000001', 'a5000000-0000-4000-8000-000000000001', 'a5100000-0000-4000-8000-000000000001', 'legal_guardian', true)$$,
  '23505',
  null,
  'ولي اتصال أساسي واحد'
);
select throws_ok(
  $$insert into public.academic_terms (school_id, academic_year_id, name, sequence, start_date, end_date, status)
    values ('a1000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'خارج السنة', 1, '2025-10-01', '2025-12-01', 'planned')$$,
  '23514',
  'term_outside_academic_year',
  'الفصل الدراسي داخل السنة'
);
select throws_ok(
  $$insert into public.staff (school_id, employee_number, profile_id, first_name, last_name, full_name, staff_type, job_title)
    values ('a1000000-0000-4000-8000-000000000001', 'BAD-PROFILE', 'a0000000-0000-4000-8000-000000000002', 'موظف', 'خاطئ', 'يولد', 'teacher', 'معلم')$$,
  '23514',
  'staff_profile_membership_required',
  'لا يربط ملف مستخدم من مدرسة أخرى'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true);

select is((select count(*)::integer from public.students), 1, 'مستخدم أ يرى طلاب مدرسته فقط');
select is((select count(*)::integer from public.guardians), 1, 'مستخدم أ يرى أولياء مدرسته فقط');
select is((select count(*)::integer from public.classrooms), 2, 'مستخدم أ يرى فصول مدرسته فقط');
select ok(private.has_school_permission('a1000000-0000-4000-8000-000000000001', 'students.update'), 'مدير أ يملك التعديل');

select lives_ok(
  $$select public.set_primary_guardian('a5000000-0000-4000-8000-000000000001', 'a5100000-0000-4000-8000-000000000001')$$,
  'تغيير ولي الاتصال الأساسي ذري'
);

select lives_ok(
  $$select public.transfer_student(
    'a5000000-0000-4000-8000-000000000001',
    'a4000000-0000-4000-8000-000000000001',
    'a4200000-0000-4000-8000-000000000001',
    'a4300000-0000-4000-8000-000000000002',
    '2026-03-01',
    'نقل تنظيمي للاختبار'
  )$$,
  'نقل الطالب ينجح'
);
select is(
  (
    select count(*)::integer from public.student_enrollments
    where student_id = 'a5000000-0000-4000-8000-000000000001'
  ),
  2,
  'النقل يحتفظ بالتسجيل السابق'
);
select is(
  (
    select count(*)::integer from public.student_enrollments
    where student_id = 'a5000000-0000-4000-8000-000000000001'
      and status = 'active'
  ),
  1,
  'النقل يبقي تسجيلًا نشطًا واحدًا'
);
select throws_ok(
  $$select public.transfer_student(
    'a5000000-0000-4000-8000-000000000001',
    'a4000000-0000-4000-8000-000000000001',
    'a4200000-0000-4000-8000-000000000001',
    'a4300000-0000-4000-8000-000000000003',
    '2026-04-01',
    'مدرسة أخرى'
  )$$,
  '23514',
  'classroom_capacity_reached',
  'النقل الخاطئ يفشل بالكامل دون تسريب'
);

select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000005', true);
select ok(not private.has_school_permission('a1000000-0000-4000-8000-000000000001', 'students.update'), 'صلاحية القراءة لا تمنح التعديل');
select throws_ok(
  $$select public.archive_student_record('a5000000-0000-4000-8000-000000000001', 'اختبار الفصل')$$,
  '42501',
  'permission_denied',
  'التعديل لا يساوي الأرشفة'
);

select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000003', true);
select is((select count(*)::integer from public.students), 0, 'المستخدم بلا عضوية لا يرى الطلاب');

select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000004', true);
select is((select count(*)::integer from public.staff), 0, 'العضو غير الفعال لا يرى الموظفين');

reset role;

select ok(
  not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename in (
        'academic_years', 'academic_terms', 'education_stages', 'grade_levels',
        'classrooms', 'students', 'guardians', 'student_guardians',
        'student_enrollments', 'staff'
      )
      and (coalesce(qual, '') = 'true' or coalesce(with_check, '') = 'true')
  ),
  'لا توجد سياسة RLS عامة'
);
select ok(
  not exists (
    select 1
    from pg_proc
    join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
    where pg_proc.prosecdef
      and pg_namespace.nspname in ('public', 'private')
      and not exists (
        select 1
        from unnest(coalesce(pg_proc.proconfig, array[]::text[])) as setting
        where setting like 'search_path=%'
      )
  ),
  'كل وظائف security definer تضبط search_path'
);
select ok(
  not has_function_privilege('anon', 'public.create_student_bundle(jsonb)', 'EXECUTE'),
  'anon لا ينفذ عملية إنشاء الطالب'
);

select * from finish();
rollback;
