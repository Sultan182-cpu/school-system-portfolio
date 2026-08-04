begin;

create extension if not exists pgtap with schema extensions;
select plan(58);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('c0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'attendance-teacher@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'attendance-admin@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c0000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000000', 'authenticated', 'authenticated', 'attendance-other@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c0000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'attendance-subject@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.profiles (id, full_name, active_school_id)
values
  ('c0000000-0000-4000-8000-000000000001', 'معلم حضور', '10000000-0000-4000-8000-000000000001'),
  ('c0000000-0000-4000-8000-000000000002', 'مدير حضور', '10000000-0000-4000-8000-000000000001'),
  ('c0000000-0000-4000-8000-000000000003', 'عضو مدرسة أخرى', '11000000-0000-4000-8000-000000000001'),
  ('c0000000-0000-4000-8000-000000000004', 'معلم مادة فقط', '10000000-0000-4000-8000-000000000001');

insert into public.school_members (id, school_id, user_id, status)
values
  ('c1000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'active'),
  ('c1000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 'active'),
  ('c1000000-0000-4000-8000-000000000003', '11000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003', 'active'),
  ('c1000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004', 'active');

insert into public.school_member_roles (school_member_id, school_id, role_id)
values (
  'c1000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001'
);

update public.staff set profile_id = 'c0000000-0000-4000-8000-000000000001'
where id = '54000000-0000-4000-8000-000000000001';
update public.staff set profile_id = 'c0000000-0000-4000-8000-000000000004'
where id = '54000000-0000-4000-8000-000000000002';
insert into public.teacher_assignments (
  id, school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
  assignment_type, starts_on, ends_on, status
)
values (
  'c5600000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000001',
  '54000000-0000-4000-8000-000000000001',
  '43000000-0000-4000-8000-000000000001',
  '44000000-0000-4000-8000-000000000001',
  'attendance_recorder', '2026-01-01', '2026-08-15', 'active'
);

select has_table('public', 'attendance_settings', 'جدول إعدادات الحضور موجود');
select has_table('public', 'student_attendance_registers', 'جدول سجلات الحضور موجود');
select has_table('public', 'student_attendance_entries', 'جدول إدخالات الحضور موجود');
select has_table('public', 'student_attendance_excuses', 'جدول الأعذار موجود');
select has_type('public', 'student_attendance_status', 'نوع حالة حضور الطالب موجود');
select has_type('public', 'attendance_register_status', 'نوع حالة السجل موجود');
select has_type('public', 'student_excuse_status', 'نوع حالة العذر موجود');

select ok((select relrowsecurity from pg_class where oid = 'public.attendance_settings'::regclass), 'RLS على الإعدادات');
select ok((select relrowsecurity from pg_class where oid = 'public.student_attendance_registers'::regclass), 'RLS على السجلات');
select ok((select relrowsecurity from pg_class where oid = 'public.student_attendance_entries'::regclass), 'RLS على الإدخالات');
select ok((select relrowsecurity from pg_class where oid = 'public.student_attendance_excuses'::regclass), 'RLS على الأعذار');
select ok(not has_table_privilege('anon', 'public.student_attendance_registers', 'SELECT'), 'anon لا يقرأ السجلات');
select ok(not has_table_privilege('authenticated', 'public.student_attendance_registers', 'INSERT'), 'الإنشاء المباشر ممنوع');
select ok(not has_table_privilege('authenticated', 'public.student_attendance_entries', 'UPDATE'), 'تعديل الإدخالات المباشر ممنوع');
select ok(not has_table_privilege('authenticated', 'public.student_attendance_excuses', 'DELETE'), 'حذف الأعذار المباشر ممنوع');
select ok(not has_function_privilege('anon', 'public.save_student_attendance_draft(uuid,uuid,date,integer,jsonb,text)', 'EXECUTE'), 'anon لا ينفذ حفظ الحضور');
select is((select count(*)::integer from public.permissions where key like 'student_attendance.%' or key like 'student_excuses.%'), 12, 'أضيفت صلاحيات 3B الاثنتا عشرة');
select is((select timezone from public.attendance_settings where school_id = '10000000-0000-4000-8000-000000000001'), 'Asia/Riyadh', 'التوقيت الافتراضي للمدرسة هو الرياض');
select is(private.attendance_school_today('10000000-0000-4000-8000-000000000001'), (now() at time zone 'Asia/Riyadh')::date, 'اليوم يحسب على خادم قاعدة البيانات بتوقيت المدرسة');
select ok(private.has_attendance_assignment('10000000-0000-4000-8000-000000000001', '44000000-0000-4000-8000-000000000001', private.attendance_school_today('10000000-0000-4000-8000-000000000001'), 'c0000000-0000-4000-8000-000000000001'), 'رائد الفصل يملك مسار حضور فصله');
select ok(not private.has_attendance_assignment('10000000-0000-4000-8000-000000000001', '44000000-0000-4000-8000-000000000002', private.attendance_school_today('10000000-0000-4000-8000-000000000001'), 'c0000000-0000-4000-8000-000000000004'), 'معلم المادة لا يملك مسار الحضور');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000001', true);
select lives_ok(
  $$select public.save_student_attendance_draft(
    null,
    '44000000-0000-4000-8000-000000000001',
    private.attendance_school_today('10000000-0000-4000-8000-000000000001'),
    null,
    '[{"student_id":"50000000-0000-4000-8000-000000000001","enrollment_id":"53000000-0000-4000-8000-000000000001","status":"absent","late_minutes":null,"arrival_time":null,"leave_time":null,"note":"غياب"}]'::jsonb,
    'سجل اختبار المعلم'
  )$$,
  'المعلم المكلّف ينشئ مسودة مكتملة'
);
select is(
  (select version from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')),
  1,
  'الإصدار الأول للمسودة يساوي واحدًا'
);
select throws_ok(
  $$select public.save_student_attendance_draft(
    (select id from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')),
    '44000000-0000-4000-8000-000000000001', private.attendance_school_today('10000000-0000-4000-8000-000000000001'), 9,
    '[{"student_id":"50000000-0000-4000-8000-000000000001","enrollment_id":"53000000-0000-4000-8000-000000000001","status":"absent","late_minutes":null,"arrival_time":null,"leave_time":null,"note":null}]'::jsonb, null
  )$$,
  '40001', 'attendance_version_conflict', 'تعارض الإصدار يمنع الكتابة المفقودة'
);
select lives_ok(
  $$select public.submit_student_attendance(
    (select id from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')), 1
  )$$,
  'المعلم المكلّف يرسل السجل'
);
select is(
  (select status::text from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')),
  'submitted',
  'حالة السجل بعد الإرسال صحيحة'
);
select throws_ok(
  $$select public.approve_student_attendance(
    (select id from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')), 2
  )$$,
  '42501', 'permission_denied', 'المعلم لا يعتمد السجل'
);
select throws_ok(
  $$select public.save_attendance_settings('{"timezone":"Asia/Riyadh"}'::jsonb)$$,
  '42501', 'permission_denied', 'المعلم لا يغير إعدادات الحضور'
);

select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000002', true);
select lives_ok(
  $$select public.approve_student_attendance(
    (select id from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')), 2
  )$$,
  'مدير آخر يعتمد سجل المعلم'
);
select is(
  (select status::text from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')),
  'approved',
  'حالة السجل بعد الاعتماد صحيحة'
);
select lives_ok(
  $$select public.lock_student_attendance(
    (select id from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')), 3
  )$$,
  'المدير يقفل السجل المعتمد'
);
select is(
  (select status::text from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')),
  'locked',
  'حالة السجل المقفل صحيحة'
);
select throws_ok(
  $$select public.reopen_student_attendance(
    (select id from public.student_attendance_registers where classroom_id = '44000000-0000-4000-8000-000000000001' and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')), 4, 'محاولة فتح'
  )$$,
  '23514', 'attendance_transition_invalid', 'لا يوجد فتح مخفي بعد القفل'
);
select throws_ok(
  $$select public.save_student_attendance_draft(
    null, '44000000-0000-4000-8000-000000000002',
    (private.attendance_school_today('10000000-0000-4000-8000-000000000001') + 1),
    null,
    '[{"student_id":"50000000-0000-4000-8000-000000000002","enrollment_id":"53000000-0000-4000-8000-000000000002","status":"present","late_minutes":null,"arrival_time":null,"leave_time":null,"note":null}]'::jsonb,
    null
  )$$,
  '23514', 'future_attendance_forbidden', 'يمنع إنشاء سجل مستقبلي'
);
select lives_ok(
  $$select public.save_attendance_settings(
    '{"timezone":"Asia/Riyadh","entry_starts_at":"06:15","entry_ends_at":"09:15","teacher_same_day_only":true,"admin_backdate_limit_days":30,"auto_lock_after_days":7,"weekend_days":[5,6]}'::jsonb
  )$$,
  'المدير يحدّث إعدادات الحضور'
);
select lives_ok(
  $$select public.submit_student_excuse(
    (select id from public.student_attendance_entries where register_id = (
      select id from public.student_attendance_registers
      where classroom_id = '44000000-0000-4000-8000-000000000001'
        and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')
    )),
    'عذر اختباري موثق'
  )$$,
  'إنشاء عذر للغياب بعد الإرسال'
);
select throws_ok(
  $$select public.submit_student_excuse(
    '62000000-0000-4000-8000-000000000001', 'عذر غير صالح'
  )$$,
  'P0002', 'attendance_entry_not_found', 'لا ينشأ عذر لإدخال مسودة غير مرسل'
);
select throws_ok(
  $$select public.review_student_excuse(
    (select id from public.student_attendance_excuses where reason = 'عذر اختباري موثق'),
    'rejected', null
  )$$,
  '22023', 'excuse_review_invalid', 'الرفض يتطلب سببًا'
);
select lives_ok(
  $$select public.review_student_excuse(
    (select id from public.student_attendance_excuses where reason = 'عذر اختباري موثق'),
    'approved', 'تم التحقق'
  )$$,
  'يمكن قبول العذر'
);
select is(
  (select status::text from public.student_attendance_excuses where reason = 'عذر اختباري موثق'),
  'approved',
  'حالة العذر المقبول صحيحة'
);
select throws_ok(
  $$select public.submit_student_excuse(
    (select id from public.student_attendance_entries where register_id = (
      select id from public.student_attendance_registers
      where classroom_id = '44000000-0000-4000-8000-000000000001'
        and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')
    )),
    'عذر مكرر'
  )$$,
  '23505', null, 'عذر نشط واحد فقط لكل إدخال'
);
select throws_ok(
  $$delete from public.student_attendance_registers
    where classroom_id = '44000000-0000-4000-8000-000000000001'
      and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')$$,
  '42501', null, 'الدور المصادق لا يملك حذف السجل'
);
select is(
  (select status::text from public.student_attendance_entries where register_id = (
    select id from public.student_attendance_registers
    where classroom_id = '44000000-0000-4000-8000-000000000001'
      and attendance_date = private.attendance_school_today('10000000-0000-4000-8000-000000000001')
  )),
  'absent',
  'قبول العذر لا يغير حالة الغياب'
);

select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000004', true);
select throws_ok(
  $$select public.save_student_attendance_draft(
    null, '44000000-0000-4000-8000-000000000002', private.attendance_school_today('10000000-0000-4000-8000-000000000001'), null,
    '[{"student_id":"50000000-0000-4000-8000-000000000002","enrollment_id":"53000000-0000-4000-8000-000000000002","status":"present","late_minutes":null,"arrival_time":null,"leave_time":null,"note":null}]'::jsonb, null
  )$$,
  '42501', 'permission_denied', 'معلم المادة لا ينشئ سجل حضور'
);

select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', true);
select is((select count(*)::integer from public.student_attendance_registers), 0, 'مدرسة أخرى لا ترى سجلات المدرسة الأساسية');
select is((select count(*)::integer from public.student_attendance_entries), 0, 'مدرسة أخرى لا ترى إدخالات المدرسة الأساسية');
select is((select count(*)::integer from public.student_attendance_excuses), 0, 'مدرسة أخرى لا ترى أعذار المدرسة الأساسية');

reset role;
select throws_ok(
  $$insert into public.student_attendance_excuses (
    school_id, entry_id, student_id, reason, submitted_by
  ) values (
    '10000000-0000-4000-8000-000000000001',
    '62000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000001',
    'عذر لحاضر',
    'd9000000-0000-4000-8000-000000000001'
  )$$,
  '23514', 'excuse_attendance_status_invalid', 'لا يقبل الطالب الحاضر عذرًا'
);
select throws_ok(
  $$delete from public.student_attendance_registers
    where id = '61000000-0000-4000-8000-000000000001'$$,
  '42501', 'attendance_records_cannot_be_deleted', 'trigger يمنع الحذف حتى من مالك الجدول'
);
select ok(
  not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename in (
        'attendance_settings', 'student_attendance_registers',
        'student_attendance_entries', 'student_attendance_excuses'
      )
      and (coalesce(qual, '') = 'true' or coalesce(with_check, '') = 'true')
  ),
  'لا توجد using true في سياسات 3B'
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
  'كل وظائف security definer تضبط search_path فارغًا'
);
select ok(
  exists (
    select 1 from pg_indexes
    where schemaname = 'public'
      and indexname = 'attendance_registers_list_idx'
  ),
  'فهرس قائمة السجلات موجود'
);
select ok(
  exists (
    select 1 from pg_indexes
    where schemaname = 'public'
      and indexname = 'attendance_entries_student_history_idx'
  ),
  'فهرس تاريخ الطالب موجود'
);
select ok(
  exists (
    select 1 from pg_indexes
    where schemaname = 'public'
      and indexname = 'attendance_excuses_review_queue_idx'
  ),
  'فهرس قائمة مراجعة الأعذار موجود'
);
select ok(
  not has_function_privilege('anon', 'public.review_student_excuse(uuid,student_excuse_status,text)', 'EXECUTE'),
  'anon لا يراجع الأعذار'
);
select is(
  (select count(*)::integer from public.student_attendance_registers where status = 'locked'),
  2,
  'السجل المقفل يحفظ مع سجل البذور'
);
select is(
  (select count(*)::integer from public.audit_logs where action like 'student_attendance.%' or action like 'student_excuse.%'),
  7,
  'العمليات الناجحة الحساسة مدققة'
);
select ok(
  (select count(distinct status) = 4 from public.student_attendance_registers
    where id in (
      '61000000-0000-4000-8000-000000000001',
      '61000000-0000-4000-8000-000000000002',
      '61000000-0000-4000-8000-000000000003',
      '61000000-0000-4000-8000-000000000004'
    )),
  'بيانات البذور تغطي حالات السجل الأربع'
);

select * from finish();
rollback;
