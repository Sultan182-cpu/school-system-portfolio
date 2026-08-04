begin;

create extension if not exists pgtap with schema extensions;
select plan(41);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('b0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase3-admin@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('b0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase3-teacher@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('b0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phase3-other@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.profiles (id, full_name, active_school_id)
values
  ('b0000000-0000-4000-8000-000000000001', 'مدير المرحلة الثالثة', '10000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000002', 'معلم المرحلة الثالثة', '10000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000003', 'معلم المدرسة الأخرى', '11000000-0000-4000-8000-000000000001');

insert into public.school_members (id, school_id, user_id, status)
values
  ('b1000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'active'),
  ('b1000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'active'),
  ('b1000000-0000-4000-8000-000000000003', '11000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'active');

insert into public.school_member_roles (school_member_id, school_id, role_id)
values (
  'b1000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001'
);

update public.staff
set profile_id = 'b0000000-0000-4000-8000-000000000002'
where id = '54000000-0000-4000-8000-000000000001';
update public.staff
set profile_id = 'b0000000-0000-4000-8000-000000000003'
where id = '54100000-0000-4000-8000-000000000001';

insert into public.staff (
  id, school_id, employee_number, first_name, last_name, full_name,
  staff_type, job_title, status
)
values
  ('57000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'P3-TEACHER', 'معلم', 'اختبار', 'سيولد', 'teacher', 'معلم بديل', 'active'),
  ('57000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'P3-COUNSELOR', 'مرشد', 'اختبار', 'سيولد', 'counselor', 'مرشد طلابي', 'active');

insert into public.academic_terms (
  id, school_id, academic_year_id, name, sequence, start_date, end_date, status
)
values (
  '41100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  '40100000-0000-4000-8000-000000000001',
  'فصل العزل', 1, '2026-08-16', '2026-12-31', 'active'
);

select has_table('public', 'subjects', 'جدول المواد موجود');
select has_table('public', 'teacher_assignments', 'جدول التكليفات موجود');
select has_type('public', 'teacher_assignment_type', 'أنواع التكليف معرفة');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.subjects'::regclass),
  'RLS مفعل على المواد'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.teacher_assignments'::regclass),
  'RLS مفعل على التكليفات'
);
select ok(
  not has_table_privilege('anon', 'public.subjects', 'SELECT'),
  'anon لا يقرأ المواد'
);
select ok(
  not has_table_privilege('anon', 'public.teacher_assignments', 'SELECT'),
  'anon لا يقرأ التكليفات'
);
select ok(
  not has_table_privilege('authenticated', 'public.subjects', 'INSERT'),
  'الإنشاء المباشر للمواد ممنوع'
);
select ok(
  not has_table_privilege('authenticated', 'public.teacher_assignments', 'UPDATE'),
  'التعديل المباشر للتكليفات ممنوع'
);
select ok(
  not has_table_privilege('authenticated', 'public.teacher_assignments', 'DELETE'),
  'لا توجد صلاحية حذف التكليفات'
);

select throws_ok(
  $$insert into public.subjects (school_id, name, code)
    values ('10000000-0000-4000-8000-000000000001', 'رياضيات أخرى', 'MATH')$$,
  '23505', null, 'رمز المادة فريد داخل المدرسة'
);
select ok(
  (select count(*) = 2 from public.subjects where code = 'MATH'),
  'يمكن تكرار رمز المادة بين مدرستين'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      subject_id, assignment_type, starts_on, status
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      '55100000-0000-4000-8000-000000000001',
      'subject_teacher', '2027-01-10', 'active'
    )$$,
  '23514', 'assignment_subject_unavailable',
  'لا تربط مادة من مدرسة أخرى'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      subject_id, assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '54000000-0000-4000-8000-000000000003',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      '55000000-0000-4000-8000-000000000001',
      'subject_teacher', '2027-01-10'
    )$$,
  '23514', 'assignment_staff_type_invalid',
  'الإداري لا يصبح معلم مادة'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000002',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      'attendance_recorder', '2027-01-10'
    )$$,
  '23514', 'assignment_staff_type_invalid',
  'المرشد لا يصبح مسجل حضور'
);
select lives_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      assignment_type, starts_on, ends_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '54000000-0000-4000-8000-000000000003',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      'attendance_recorder', '2027-01-10', '2027-06-30'
    )$$,
  'الإداري يمكن أن يكون مسجل حضور'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      'subject_teacher', '2027-01-10'
    )$$,
  '23514', null, 'معلم المادة يتطلب مادة'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      subject_id, assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      '55000000-0000-4000-8000-000000000001',
      'homeroom_teacher', '2027-01-10'
    )$$,
  '23514', null, 'رائد الفصل لا يرتبط بمادة'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      'assistant_teacher', '2028-01-01'
    )$$,
  '23514', 'assignment_dates_outside_year',
  'فترة التكليف داخل السنة'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, academic_term_id, staff_id,
      grade_level_id, classroom_id, assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '41100000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      'assistant_teacher', '2026-08-16'
    )$$,
  '23514', 'assignment_term_mismatch',
  'الفصل الدراسي يتبع السنة والمدرسة'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, academic_term_id, staff_id,
      grade_level_id, classroom_id, assignment_type, starts_on, ends_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '41000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      'assistant_teacher', '2026-08-16', '2027-01-15'
    )$$,
  '23514', 'assignment_dates_outside_term',
  'الفترة المحددة داخل الفصل الدراسي'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000003',
      '44000000-0000-4000-8000-000000000001',
      'assistant_teacher', '2027-01-10'
    )$$,
  '23514', 'assignment_classroom_mismatch',
  'الفصل يطابق الصف'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, academic_term_id, staff_id,
      grade_level_id, classroom_id, subject_id, assignment_type,
      starts_on, ends_on, status
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '41000000-0000-4000-8000-000000000001',
      '54000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000003',
      '44000000-0000-4000-8000-000000000002',
      '55000000-0000-4000-8000-000000000001',
      'subject_teacher', '2026-08-16', '2026-12-31', 'active'
    )$$,
  '23505', null, 'يمنع التكليف المطابق تمامًا'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      assignment_type, starts_on, ends_on, status
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      'homeroom_teacher', '2026-09-01', '2027-02-01', 'active'
    )$$,
  '23P01', 'homeroom_assignment_overlap',
  'رائد فصل أساسي واحد خلال الفترة'
);
select lives_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      assignment_type, starts_on, ends_on, status
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000004',
      '44000000-0000-4000-8000-000000000003',
      'assistant_teacher', '2027-01-10', '2027-06-30', 'active'
    )$$,
  'المعلم المساعد لا يتطلب مادة'
);
select throws_ok(
  $$insert into public.teacher_assignments (
      school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
      subject_id, assignment_type, starts_on
    ) values (
      '10000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '57000000-0000-4000-8000-000000000001',
      '43000000-0000-4000-8000-000000000001',
      '44000000-0000-4000-8000-000000000001',
      '55000000-0000-4000-8000-000000000004',
      'subject_teacher', '2027-01-10'
    )$$,
  '23514', 'assignment_subject_unavailable',
  'المادة المؤرشفة لا تقبل تكليفًا'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000001', true);
select is((select count(*)::integer from public.subjects), 4, 'المدير يرى مواد مدرسته فقط');
select is((select count(*)::integer from public.teacher_assignments), 9, 'المدير يرى تكليفات مدرسته فقط');
select is((select count(*)::integer from public.teacher_assignments where school_id = '11000000-0000-4000-8000-000000000001'), 0, 'لا تتسرب تكليفات المدرسة الأخرى');
select lives_ok(
  $$select public.save_subject(null, '{"name":"الدراسات الاجتماعية","code":"SOCIAL","status":"active"}'::jsonb)$$,
  'إنشاء المادة عبر RPC ينجح'
);
select ok(
  exists (select 1 from public.audit_logs where action = 'subject.created'),
  'إنشاء المادة يسجل في التدقيق'
);
select lives_ok(
  $$select public.archive_subject(
    (select id from public.subjects where code = 'SOCIAL')
  )$$,
  'أرشفة مادة غير مرتبطة تنجح ذريًا'
);
select lives_ok(
  $$select public.archive_teacher_assignment(
    (
      select id from public.teacher_assignments
      where staff_id = '57000000-0000-4000-8000-000000000001'
        and assignment_type = 'assistant_teacher'
    )
  )$$,
  'أرشفة التكليف عبر RPC تنجح'
);
select lives_ok(
  $$select public.replace_homeroom_assignment(
    '56000000-0000-4000-8000-000000000001',
    '{
      "academic_year_id":"40000000-0000-4000-8000-000000000001",
      "academic_term_id":"",
      "staff_id":"54000000-0000-4000-8000-000000000002",
      "grade_level_id":"43000000-0000-4000-8000-000000000001",
      "classroom_id":"44000000-0000-4000-8000-000000000001",
      "assignment_type":"homeroom_teacher",
      "starts_on":"2027-01-10",
      "ends_on":"2027-06-30",
      "notes":"استبدال ذري"
    }'::jsonb
  )$$,
  'استبدال رائد الفصل يكمل القديم وينشئ الجديد ذريًا'
);

select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.teacher_assignments), 3, 'المعلم يرى تكليفاته فقط');
select is((select count(*)::integer from public.subjects), 1, 'المعلم يرى المواد المرتبطة بتكليفاته فقط');
select throws_ok(
  $$select public.save_teacher_assignment(null, '{}'::jsonb)$$,
  '42501', 'permission_denied', 'المعلم لا يعدل تكليفاته'
);

select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000003', true);
select is((select count(*)::integer from public.teacher_assignments), 1, 'معلم المدرسة الثانية يرى تكليفه فقط');

reset role;
select ok(
  not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename in ('subjects', 'teacher_assignments')
      and (coalesce(qual, '') = 'true' or coalesce(with_check, '') = 'true')
  ),
  'لا توجد using true في سياسات 3A'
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
  not has_function_privilege('anon', 'public.save_teacher_assignment(uuid,jsonb)', 'EXECUTE'),
  'anon لا ينفذ RPC التكليفات'
);

select * from finish();
rollback;
