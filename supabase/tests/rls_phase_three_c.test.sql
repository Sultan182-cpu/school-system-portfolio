begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('c3000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff-clerk@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c3000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff-no-member@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c3000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff-other-school@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c3000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff-inactive@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c3000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff-third-admin@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.profiles (id, full_name, active_school_id)
values
  ('c3000000-0000-4000-8000-000000000001', 'مسجل حضور موظفين', '10000000-0000-4000-8000-000000000001'),
  ('c3000000-0000-4000-8000-000000000002', 'مستخدم بلا عضوية', '10000000-0000-4000-8000-000000000001'),
  ('c3000000-0000-4000-8000-000000000003', 'مستخدم مدرسة أخرى', '11000000-0000-4000-8000-000000000001'),
  ('c3000000-0000-4000-8000-000000000004', 'عضو غير فعال', '10000000-0000-4000-8000-000000000001'),
  ('c3000000-0000-4000-8000-000000000005', 'مدير ثالث', '10000000-0000-4000-8000-000000000001');

insert into public.roles (id, school_id, key, name)
values ('c3100000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'attendance-clerk', 'مسجل حضور الموظفين');
insert into public.role_permissions (role_id, permission_id)
select 'c3100000-0000-4000-8000-000000000001', id
from public.permissions
where key in (
  'staff_attendance.view', 'staff_attendance.create',
  'staff_attendance.update', 'staff_attendance.submit'
);

insert into public.school_members (id, school_id, user_id, status)
values
  ('c3200000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-000000000001', 'active'),
  ('c3200000-0000-4000-8000-000000000003', '11000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-000000000003', 'active'),
  ('c3200000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-000000000004', 'disabled'),
  ('c3200000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-000000000005', 'active');
insert into public.school_member_roles (school_member_id, school_id, role_id)
values
  ('c3200000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'c3100000-0000-4000-8000-000000000001'),
  ('c3200000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001'),
  ('c3200000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001');

update public.staff set profile_id = 'c3000000-0000-4000-8000-000000000001'
where id = '54000000-0000-4000-8000-000000000001';

select has_table('public', 'staff_attendance_settings', 'جدول إعدادات حضور الموظفين موجود');
select has_table('public', 'staff_attendance_registers', 'جدول سجل حضور الموظفين موجود');
select has_table('public', 'staff_attendance_entries', 'جدول قيود حضور الموظفين موجود');
select has_table('public', 'staff_attendance_excuses', 'جدول أعذار الموظفين موجود');
select has_type('public', 'staff_attendance_status', 'نوع حالة حضور الموظف موجود');
select has_type('public', 'staff_excuse_status', 'نوع حالة عذر الموظف موجود');
select ok((select relrowsecurity from pg_class where oid = 'public.staff_attendance_settings'::regclass), 'RLS على الإعدادات');
select ok((select relrowsecurity from pg_class where oid = 'public.staff_attendance_registers'::regclass), 'RLS على السجلات');
select ok((select relrowsecurity from pg_class where oid = 'public.staff_attendance_entries'::regclass), 'RLS على القيود');
select ok((select relrowsecurity from pg_class where oid = 'public.staff_attendance_excuses'::regclass), 'RLS على الأعذار');
select ok(not has_table_privilege('anon', 'public.staff_attendance_registers', 'SELECT'), 'anon لا يقرأ السجلات');
select ok(not has_table_privilege('authenticated', 'public.staff_attendance_registers', 'INSERT'), 'الإنشاء المباشر ممنوع');
select ok(not has_table_privilege('authenticated', 'public.staff_attendance_entries', 'UPDATE'), 'التعديل المباشر ممنوع');
select ok(not has_table_privilege('authenticated', 'public.staff_attendance_excuses', 'DELETE'), 'الحذف المباشر ممنوع');
select ok(not has_function_privilege('anon', 'public.save_staff_attendance_draft(uuid,date,integer,jsonb,text)', 'EXECUTE'), 'anon لا ينفذ RPC الحفظ');
select is((select count(*)::integer from public.permissions where key like 'staff_attendance.%' or key like 'staff_excuses.%'), 12, 'أضيفت اثنتا عشرة صلاحية مستقلة');
select is(private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001'), (now() at time zone 'Asia/Riyadh')::date, 'اليوم يحسب بتوقيت المدرسة');
select ok(private.is_expected_staff('10000000-0000-4000-8000-000000000001', '54000000-0000-4000-8000-000000000001', '2026-07-31'), 'الموظف النشط المتوقع معتمد');
select ok(not private.is_expected_staff('10000000-0000-4000-8000-000000000001', '54000000-0000-4000-8000-000000000004', '2026-07-31'), 'الموظف غير النشط غير متوقع');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c3000000-0000-4000-8000-000000000001', true);
select throws_ok(
  $$select public.save_staff_attendance_draft(
    null, '2026-07-26', null,
    '[
      {"staff_id":"54000000-0000-4000-8000-000000000001","status":"present","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000002","status":"present","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000003","status":"present","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null}
    ]'::jsonb, null
  )$$,
  '42501', 'attendance_self_edit_forbidden', 'الموظف الإداري العادي لا يعدل قيده الشخصي'
);

select set_config('request.jwt.claim.sub', 'd9000000-0000-4000-8000-000000000001', true);
select lives_ok(
  $$select public.save_staff_attendance_draft(
    null, private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001'), null,
    '[
      {"staff_id":"54000000-0000-4000-8000-000000000001","status":"present","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000002","status":"absent","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000003","status":"late","arrival_time":"06:55","late_minutes":10,"leave_time":null,"note":null}
    ]'::jsonb, 'اختبار سجل اليوم'
  )$$,
  'الإداري المخول صراحة يعدل قيده ضمن السجل'
);
select is((select version from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 1, 'الإصدار الأول يساوي واحدًا');
select throws_ok(
  $$select public.save_staff_attendance_draft(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')),
    private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001'), 9,
    '[
      {"staff_id":"54000000-0000-4000-8000-000000000001","status":"present","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000002","status":"absent","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000003","status":"late","arrival_time":"06:55","late_minutes":10,"leave_time":null,"note":null}
    ]'::jsonb, null
  )$$,
  '40001', 'attendance_version_conflict', 'النسخة القديمة مرفوضة'
);
select lives_ok(
  $$select public.submit_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 1
  )$$,
  'السجل المكتمل يرسل للاعتماد'
);
select throws_ok(
  $$select public.approve_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 2
  )$$,
  '42501', 'attendance_self_approval_forbidden', 'منشئ السجل لا يعتمد عمله'
);

select set_config('request.jwt.claim.sub', 'd9000000-0000-4000-8000-000000000002', true);
select lives_ok(
  $$select public.approve_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 2
  )$$,
  'مدير آخر يعتمد السجل'
);
select is((select status::text from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 'approved', 'حالة الاعتماد صحيحة');
select throws_ok(
  $$select public.reopen_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 3, ''
  )$$,
  '22023', 'attendance_reason_required', 'إعادة الفتح بلا سبب ممنوعة'
);
select lives_ok(
  $$select public.reopen_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 3, 'تصحيح موثق'
  )$$,
  'إعادة الفتح بسبب مسموحة'
);
select lives_ok(
  $$select public.save_staff_attendance_draft(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')),
    private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001'), 4,
    '[
      {"staff_id":"54000000-0000-4000-8000-000000000001","status":"present","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000002","status":"absent","arrival_time":null,"late_minutes":null,"leave_time":null,"note":null},
      {"staff_id":"54000000-0000-4000-8000-000000000003","status":"late","arrival_time":"06:55","late_minutes":10,"leave_time":null,"note":null}
    ]'::jsonb, null
  )$$,
  'تحفظ المسودة بعد إعادة الفتح'
);
select lives_ok(
  $$select public.submit_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 5
  )$$,
  'يعاد إرسال السجل'
);

select set_config('request.jwt.claim.sub', 'c3000000-0000-4000-8000-000000000005', true);
select lives_ok(
  $$select public.approve_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 6
  )$$,
  'مدير ثالث يفصل الاعتماد عن الإنشاء والتعديل'
);
select lives_ok(
  $$select public.lock_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 7
  )$$,
  'السجل المعتمد يقفل نهائيًا'
);
select throws_ok(
  $$select public.reopen_staff_attendance(
    (select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')), 8, 'محاولة فتح مقفل'
  )$$,
  '23514', 'attendance_transition_invalid', 'السجل المقفل لا يعاد فتحه'
);
select throws_ok(
  $$select public.save_staff_attendance_draft(
    null, private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001') + 1, null, '[]'::jsonb, null
  )$$,
  '23514', 'future_attendance_forbidden', 'التاريخ المستقبلي ممنوع'
);

select set_config('request.jwt.claim.sub', 'd9000000-0000-4000-8000-000000000002', true);
select lives_ok(
  $$select public.submit_staff_excuse(
    (select id from public.staff_attendance_entries where register_id = (
      select id from public.staff_attendance_registers where attendance_date = private.staff_attendance_school_today('10000000-0000-4000-8000-000000000001')
    ) and staff_id = '54000000-0000-4000-8000-000000000002'),
    'عذر إداري مختصر'
  )$$,
  'العذر ينشأ للحالة المؤهلة'
);
select throws_ok(
  $$select public.review_staff_excuse(
    (select id from public.staff_attendance_excuses where reason = 'عذر إداري مختصر'), 'rejected', null
  )$$,
  '22023', 'excuse_review_invalid', 'رفض العذر يتطلب سببًا'
);
select lives_ok(
  $$select public.review_staff_excuse(
    (select id from public.staff_attendance_excuses where reason = 'عذر إداري مختصر'), 'approved', 'تم التحقق'
  )$$,
  'المخول يقبل العذر'
);
select is(
  (select entry.status::text from public.staff_attendance_entries as entry join public.staff_attendance_excuses as excuse on excuse.attendance_entry_id = entry.id where excuse.reason = 'عذر إداري مختصر'),
  'absent', 'قبول العذر لا يغير حقيقة الغياب'
);

select set_config('request.jwt.claim.sub', 'c3000000-0000-4000-8000-000000000002', true);
select throws_ok(
  $$select public.save_staff_attendance_draft(null, '2026-07-25', null, '[]'::jsonb, null)$$,
  '42501', 'active_school_required', 'مستخدم بلا عضوية لا يكتب'
);
select set_config('request.jwt.claim.sub', 'c3000000-0000-4000-8000-000000000004', true);
select throws_ok(
  $$select public.save_staff_attendance_draft(null, '2026-07-25', null, '[]'::jsonb, null)$$,
  '42501', 'active_school_required', 'العضو غير الفعال لا يكتب'
);
select set_config('request.jwt.claim.sub', 'c3000000-0000-4000-8000-000000000003', true);
select is((select count(*)::integer from public.staff_attendance_registers), 0, 'مدرسة أخرى لا ترى سجلات المدرسة الأساسية');
select is((select count(*)::integer from public.staff_attendance_entries), 0, 'مدرسة أخرى لا ترى قيود المدرسة الأساسية');
select is((select count(*)::integer from public.staff_attendance_excuses), 0, 'مدرسة أخرى لا ترى أعذار المدرسة الأساسية');

reset role;
select throws_ok(
  $$insert into public.staff_attendance_registers (school_id, attendance_date, created_by)
    values ('10000000-0000-4000-8000-000000000001', '2026-07-27', 'd9000000-0000-4000-8000-000000000001')$$,
  '23505', null, 'سجل واحد فقط لكل مدرسة وتاريخ'
);
select throws_ok(
  $$insert into public.staff_attendance_entries (
    school_id, register_id, staff_id, status, created_by, updated_by
  ) values (
    '10000000-0000-4000-8000-000000000001',
    '65000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000004', 'present',
    'd9000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000001'
  )$$,
  '23514', 'attendance_staff_not_expected', 'الموظف غير المتوقع لا يضاف'
);
select throws_ok(
  $$insert into public.staff_attendance_entries (
    school_id, register_id, staff_id, status, late_minutes,
    created_by, updated_by
  ) values (
    '10000000-0000-4000-8000-000000000001',
    '65000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000001', 'present', 5,
    'd9000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000001'
  )$$,
  '23514', null, 'دقائق التأخر لا تستخدم مع حاضر'
);
select throws_ok(
  $$insert into public.staff_attendance_excuses (
    school_id, attendance_entry_id, staff_id, reason, submitted_by
  ) values (
    '10000000-0000-4000-8000-000000000001',
    '66000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000001', 'عذر لحاضر',
    'd9000000-0000-4000-8000-000000000001'
  )$$,
  '23514', 'excuse_attendance_status_invalid', 'الحاضر لا يقبل عذرًا'
);
select throws_ok(
  $$delete from public.staff_attendance_registers where id = '65000000-0000-4000-8000-000000000001'$$,
  '42501', 'attendance_records_cannot_be_deleted', 'لا يوجد حذف نهائي حتى لمالك الجدول'
);
select ok(
  not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename in (
        'staff_attendance_settings', 'staff_attendance_registers',
        'staff_attendance_entries', 'staff_attendance_excuses'
      )
      and (coalesce(qual, '') = 'true' or coalesce(with_check, '') = 'true')
  ),
  'لا توجد using true في سياسات 3C'
);
select ok(exists (select 1 from pg_indexes where indexname = 'staff_attendance_registers_list_idx'), 'فهرس قائمة السجلات موجود');
select ok(exists (select 1 from pg_indexes where indexname = 'staff_attendance_entries_staff_history_idx'), 'فهرس تاريخ الموظف موجود');
select ok(exists (select 1 from pg_indexes where indexname = 'staff_excuses_review_queue_idx'), 'فهرس مراجعة الأعذار موجود');
select ok((select count(distinct status) = 4 from public.staff_attendance_registers where id between '65000000-0000-4000-8000-000000000001' and '65000000-0000-4000-8000-000000000004'), 'Seed يغطي حالات السجل الأربع');
select ok((select count(*) >= 1 from public.audit_logs where action like 'staff_attendance.register.%' and metadata->>'self_entry_edited' = 'true'), 'تعديل الإداري لقيده الشخصي مدقق');

select * from finish();
rollback;
