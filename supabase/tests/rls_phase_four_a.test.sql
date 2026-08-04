begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('c4000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'followup-teacher@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c4000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'followup-clerk@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c4000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'followup-no-member@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c4000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'followup-inactive@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('c4000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'followup-other-school@example.invalid', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.profiles (id, full_name, active_school_id)
values
  ('c4000000-0000-4000-8000-000000000001', 'معلم متابعة تجريبي', '10000000-0000-4000-8000-000000000001'),
  ('c4000000-0000-4000-8000-000000000002', 'موظف متابعة تجريبي', '10000000-0000-4000-8000-000000000001'),
  ('c4000000-0000-4000-8000-000000000003', 'مستخدم بلا عضوية', '10000000-0000-4000-8000-000000000001'),
  ('c4000000-0000-4000-8000-000000000004', 'عضو متابعة غير فعال', '10000000-0000-4000-8000-000000000001'),
  ('c4000000-0000-4000-8000-000000000005', 'مدير مدرسة العزل', '11000000-0000-4000-8000-000000000001');

insert into public.roles (id, school_id, key, name)
values
  ('c4100000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'teacher', 'معلم متابعة'),
  ('c4100000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'follow-up-clerk', 'موظف متابعة'),
  ('c4100000-0000-4000-8000-000000000005', '11000000-0000-4000-8000-000000000001', 'school-admin', 'مدير مدرسة العزل');

insert into public.role_permissions (role_id, permission_id)
select 'c4100000-0000-4000-8000-000000000001', id
from public.permissions where key in (
  'follow_ups.view', 'follow_up_comments.view', 'follow_up_comments.create',
  'follow_up_categories.view'
);
insert into public.role_permissions (role_id, permission_id)
select 'c4100000-0000-4000-8000-000000000002', id
from public.permissions where key in (
  'follow_ups.view', 'follow_ups.create', 'follow_ups.update',
  'follow_ups.assign', 'follow_ups.change-status', 'follow_ups.scope-school',
  'follow_up_comments.view', 'follow_up_comments.create',
  'follow_up_categories.view'
);
insert into public.role_permissions (role_id, permission_id)
select 'c4100000-0000-4000-8000-000000000005', id
from public.permissions where key like 'follow_ups.%'
  or key like 'follow_up_comments.%'
  or key like 'follow_up_categories.%';

insert into public.school_members (id, school_id, user_id, status)
values
  ('c4200000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'c4000000-0000-4000-8000-000000000001', 'active'),
  ('c4200000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'c4000000-0000-4000-8000-000000000002', 'active'),
  ('c4200000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'c4000000-0000-4000-8000-000000000004', 'disabled'),
  ('c4200000-0000-4000-8000-000000000005', '11000000-0000-4000-8000-000000000001', 'c4000000-0000-4000-8000-000000000005', 'active');
insert into public.school_member_roles (school_member_id, school_id, role_id)
values
  ('c4200000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'c4100000-0000-4000-8000-000000000001'),
  ('c4200000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'c4100000-0000-4000-8000-000000000002'),
  ('c4200000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'c4100000-0000-4000-8000-000000000002'),
  ('c4200000-0000-4000-8000-000000000005', '11000000-0000-4000-8000-000000000001', 'c4100000-0000-4000-8000-000000000005');

insert into public.follow_up_assignees (
  school_id, follow_up_id, school_member_id, assignment_role, assigned_by
) values (
  '10000000-0000-4000-8000-000000000001',
  '69000000-0000-4000-8000-000000000001',
  'c4200000-0000-4000-8000-000000000001',
  'collaborator', 'd9000000-0000-4000-8000-000000000001'
);

select has_table('public', 'follow_up_categories', 'جدول التصنيفات موجود');
select has_table('public', 'follow_ups', 'جدول المتابعات موجود');
select has_table('public', 'follow_up_assignees', 'جدول المسؤولين موجود');
select has_table('public', 'follow_up_comments', 'جدول التعليقات موجود');
select has_table('public', 'follow_up_status_history', 'جدول تاريخ الحالات موجود');
select has_table('public', 'follow_up_events', 'جدول أحداث Timeline موجود');
select has_type('public', 'follow_up_status', 'نوع حالة المتابعة موجود');
select has_type('public', 'follow_up_visibility', 'نوع الرؤية موجود');
select has_type('public', 'follow_up_priority', 'نوع الأولوية موجود');
select is((select count(*)::integer from public.permissions where key like 'follow_ups.%' or key like 'follow_up_comments.%' or key like 'follow_up_categories.%'), 16, 'أضيفت ست عشرة صلاحية دقيقة');

select ok((select relrowsecurity from pg_class where oid = 'public.follow_up_categories'::regclass), 'RLS على التصنيفات');
select ok((select relrowsecurity from pg_class where oid = 'public.follow_ups'::regclass), 'RLS على المتابعات');
select ok((select relrowsecurity from pg_class where oid = 'public.follow_up_assignees'::regclass), 'RLS على المسؤولين');
select ok((select relrowsecurity from pg_class where oid = 'public.follow_up_comments'::regclass), 'RLS على التعليقات');
select ok((select relrowsecurity from pg_class where oid = 'public.follow_up_status_history'::regclass), 'RLS على تاريخ الحالات');
select ok((select relrowsecurity from pg_class where oid = 'public.follow_up_events'::regclass), 'RLS على الأحداث');
select ok(not has_table_privilege('anon', 'public.follow_ups', 'SELECT'), 'anon لا يقرأ المتابعات');
select ok(has_table_privilege('authenticated', 'public.follow_ups', 'SELECT'), 'authenticated يملك Grant قراءة صريحًا');
select ok(not has_table_privilege('authenticated', 'public.follow_ups', 'INSERT'), 'الإنشاء المباشر ممنوع');
select ok(not has_table_privilege('authenticated', 'public.follow_ups', 'UPDATE'), 'التعديل المباشر ممنوع');
select ok(not has_table_privilege('authenticated', 'public.follow_ups', 'DELETE'), 'الحذف المباشر ممنوع');
select ok(not has_table_privilege('authenticated', 'public.follow_up_comments', 'UPDATE'), 'تعديل التعليق المباشر ممنوع');
select ok(not has_function_privilege('anon', 'public.create_follow_up(jsonb)', 'EXECUTE'), 'anon لا ينفذ إنشاء متابعة');
select ok(exists (select 1 from pg_indexes where indexname = 'follow_ups_list_idx'), 'فهرس القائمة موجود');
select ok(exists (select 1 from pg_indexes where indexname = 'follow_ups_due_idx'), 'فهرس التأخر الجزئي موجود');
select ok(exists (select 1 from pg_indexes where indexname = 'follow_up_assignees_one_owner_idx'), 'فهرس المسؤول الأساسي المفرد موجود');
select ok(not exists (
  select 1 from pg_policies where schemaname = 'public'
    and tablename like 'follow_up%'
    and (coalesce(qual, '') = 'true' or coalesce(with_check, '') = 'true')
), 'لا توجد using true في سياسات 4A');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c4000000-0000-4000-8000-000000000001', true);
select is((select count(*)::integer from public.follow_ups), 1, 'المعلم يرى المتابعة المسندة إليه فقط');
select is((select count(*)::integer from public.follow_ups where visibility = 'restricted'), 0, 'المعلم لا يرى المقيدة دون صلاحية');
select lives_ok(
  $$select public.add_follow_up_comment('69000000-0000-4000-8000-000000000001', 'update', 'تحديث معلم آمن')$$,
  'المعلم يضيف تحديثًا إلى متابعة مسندة'
);
select throws_ok(
  $$select public.add_follow_up_comment('69000000-0000-4000-8000-000000000002', 'update', 'لا وصول')$$,
  'P0002', 'follow_up_not_found', 'المعلم لا يعلق على متابعة غير مسندة'
);
select throws_ok(
  $$select public.update_follow_up_assignee('69000000-0000-4000-8000-000000000001', 1, 'c4200000-0000-4000-8000-000000000002', 'reviewer', 'add')$$,
  '42501', 'permission_denied', 'المعلم لا يغير التعيين'
);

select set_config('request.jwt.claim.sub', 'c4000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.follow_ups where archived_at is null), 5, 'موظف النطاق العام يرى القياسية فقط');
select is((select count(*)::integer from public.follow_ups where visibility = 'restricted'), 0, 'الرؤية العامة لا تكشف المقيدة');
select throws_ok(
  $$select public.create_follow_up('{"target_type":"student","student_id":"50000000-0000-4000-8000-000000000001","category_id":"68000000-0000-4000-8000-000000000001","title":"متابعة مقيدة","summary":"ملخص إداري عام محدود","priority":"medium","visibility":"restricted","owner_member_id":"c4200000-0000-4000-8000-000000000002"}'::jsonb)$$,
  '42501', 'follow_up_restricted_permission_required', 'إنشاء المقيدة يحتاج صلاحية مستقلة'
);
select throws_ok(
  $$select public.complete_follow_up('69000000-0000-4000-8000-000000000002', 1, 'نتيجة مكتملة موثقة')$$,
  '42501', 'permission_denied', 'الإكمال يحتاج صلاحية مستقلة'
);

select set_config('request.jwt.claim.sub', 'c4000000-0000-4000-8000-000000000003', true);
select throws_ok(
  $$select public.create_follow_up('{}'::jsonb)$$,
  '42501', 'active_school_required', 'مستخدم بلا عضوية لا ينشئ'
);
select set_config('request.jwt.claim.sub', 'c4000000-0000-4000-8000-000000000004', true);
select throws_ok(
  $$select public.create_follow_up('{}'::jsonb)$$,
  '42501', 'active_school_required', 'العضو غير الفعال لا ينشئ'
);

select set_config('request.jwt.claim.sub', 'c4000000-0000-4000-8000-000000000005', true);
select is((select count(*)::integer from public.follow_ups), 1, 'مدرسة أخرى لا ترى بيانات المدرسة الأساسية');
select is((select count(*)::integer from public.follow_up_comments), 0, 'تعليقات المدرسة الأساسية معزولة');

select set_config('request.jwt.claim.sub', 'd9000000-0000-4000-8000-000000000001', true);
select is((select count(*)::integer from public.follow_ups where visibility = 'restricted'), 1, 'المدير المخول يرى المقيدة');
select lives_ok(
  $$select public.create_follow_up('{
    "target_type":"student",
    "student_id":"50000000-0000-4000-8000-000000000001",
    "category_id":"68000000-0000-4000-8000-000000000001",
    "title":"متابعة اختبار ذرية",
    "summary":"ملخص تشغيلي مصطنع لا يحتوي بيانات حساسة.",
    "priority":"high",
    "visibility":"standard",
    "owner_member_id":"d9100000-0000-4000-8000-000000000001",
    "collaborator_member_ids":["d9100000-0000-4000-8000-000000000002"],
    "due_at":"2026-08-10T08:00:00+03:00",
    "initial_comment":"أول تحديث آمن"
  }'::jsonb)$$,
  'إنشاء المتابعة والتعيين والتاريخ والتعليق ذري'
);
select matches((select reference_number from public.follow_ups where title = 'متابعة اختبار ذرية'), '^FU-[A-F0-9]{12}$', 'الرقم المرجعي يولد خادميًا');
select is((select count(*)::integer from public.follow_up_assignees where follow_up_id = (select id from public.follow_ups where title = 'متابعة اختبار ذرية') and removed_at is null), 2, 'المسؤول والمتعاون أنشئا ذريًا');
select is((select count(*)::integer from public.follow_up_status_history where follow_up_id = (select id from public.follow_ups where title = 'متابعة اختبار ذرية')), 1, 'سجل الحالة الأول أنشئ');
select throws_ok(
  $$select public.create_follow_up('{"target_type":"staff","staff_id":"54100000-0000-4000-8000-000000000001","category_id":"68000000-0000-4000-8000-000000000005","title":"ربط عابر","summary":"محاولة علاقة عابرة للمدرسة مرفوضة","owner_member_id":"d9100000-0000-4000-8000-000000000001"}'::jsonb)$$,
  '23503', null, 'ربط موظف من مدرسة أخرى ممنوع بقيد مركب'
);
select throws_ok(
  $$select public.create_follow_up('{"target_type":"staff","staff_id":"54000000-0000-4000-8000-000000000001","category_id":"68000000-0000-4000-8000-000000000001","title":"تصنيف خاطئ","summary":"تصنيف الطالب لا يستخدم للموظف","owner_member_id":"d9100000-0000-4000-8000-000000000001"}'::jsonb)$$,
  '23514', 'follow_up_category_scope_mismatch', 'نطاق التصنيف غير المتوافق مرفوض'
);
select throws_ok(
  $$select public.create_follow_up('{"target_type":"student","student_id":"50000000-0000-4000-8000-000000000001","category_id":"68100000-0000-4000-8000-000000000001","title":"تصنيف مدرسة أخرى","summary":"تصنيف عابر للمدرسة مرفوض","owner_member_id":"d9100000-0000-4000-8000-000000000001"}'::jsonb)$$,
  '23514', 'follow_up_category_unavailable', 'تصنيف مدرسة أخرى مرفوض'
);

select throws_ok(
  $$select public.update_follow_up('69000000-0000-4000-8000-000000000001', 99, '{"priority":"high"}'::jsonb)$$,
  '40001', 'follow_up_version_conflict', 'النسخة القديمة مرفوضة'
);
select lives_ok(
  $$select public.update_follow_up('69000000-0000-4000-8000-000000000001', 1, '{"priority":"high","due_at":"2026-08-12T08:00:00+03:00"}'::jsonb)$$,
  'التعديل الصحيح يزيد النسخة'
);
select is((select version from public.follow_ups where id = '69000000-0000-4000-8000-000000000001'), 2, 'رقم النسخة ازداد');
select lives_ok(
  $$select public.change_follow_up_owner('69000000-0000-4000-8000-000000000001', 2, 'd9100000-0000-4000-8000-000000000002')$$,
  'تغيير المسؤول الأساسي ذري'
);
select is((select count(*)::integer from public.follow_up_assignees where follow_up_id = '69000000-0000-4000-8000-000000000001' and assignment_role = 'owner' and removed_at is null), 1, 'يبقى مسؤول أساسي نشط واحد');
select throws_ok(
  $$select public.change_follow_up_owner('69000000-0000-4000-8000-000000000001', 3, 'd9200000-0000-4000-8000-000000000001')$$,
  '23514', 'follow_up_assignee_inactive', 'عضو مدرسة أخرى لا يعين'
);
select lives_ok(
  $$select public.add_follow_up_comment('69000000-0000-4000-8000-000000000001', 'note', 'تعليق إداري آمن')$$,
  'إضافة تعليق صحيحة'
);
select throws_ok(
  $$select public.add_follow_up_comment('69000000-0000-4000-8000-000000000001', 'note', '')$$,
  '23514', null, 'التعليق الفارغ مرفوض'
);
select throws_ok(
  $$select public.add_follow_up_comment('69000000-0000-4000-8000-000000000001', 'note', '<b>HTML</b>')$$,
  '23514', null, 'HTML في التعليق مرفوض'
);

select throws_ok(
  $$select public.complete_follow_up('69000000-0000-4000-8000-000000000001', 3, 'نتيجة قبل بدء العمل')$$,
  '23514', 'follow_up_transition_invalid', 'الانتقال من جديد إلى مكتمل مرفوض'
);
select lives_ok(
  $$select public.start_follow_up('69000000-0000-4000-8000-000000000001', 3, null)$$,
  'بدء العمل مسموح'
);
select lives_ok(
  $$select public.wait_follow_up('69000000-0000-4000-8000-000000000001', 4, 'بانتظار خطوة داخلية')$$,
  'الانتظار من قيد التنفيذ مسموح'
);
select throws_ok(
  $$select public.complete_follow_up('69000000-0000-4000-8000-000000000001', 5, '')$$,
  '22023', 'follow_up_completion_summary_required', 'الإكمال بلا نتيجة مرفوض'
);
select lives_ok(
  $$select public.complete_follow_up('69000000-0000-4000-8000-000000000001', 5, 'اكتملت الخطوات المحددة وتم توثيق النتيجة.')$$,
  'الإكمال بنتيجة موثقة مسموح'
);
select throws_ok(
  $$select public.reopen_follow_up('69000000-0000-4000-8000-000000000001', 6, '')$$,
  '22023', 'follow_up_transition_reason_required', 'إعادة الفتح بلا سبب مرفوضة'
);
select lives_ok(
  $$select public.reopen_follow_up('69000000-0000-4000-8000-000000000001', 6, 'ظهرت خطوة متابعة إضافية')$$,
  'إعادة الفتح بسبب موثق مسموحة'
);
select is((select count(*)::integer from public.follow_up_status_history where follow_up_id = '69000000-0000-4000-8000-000000000001' and outcome_summary is not null), 1, 'نتيجة الإكمال محفوظة في التاريخ بعد إعادة الفتح');
select throws_ok(
  $$select public.archive_follow_up('69000000-0000-4000-8000-000000000001', 7)$$,
  '23514', 'follow_up_archive_requires_terminal_status', 'أرشفة متابعة نشطة ممنوعة'
);
select lives_ok(
  $$select public.cancel_follow_up('69000000-0000-4000-8000-000000000001', 7, 'أُلغي المسار بعد تغير الحاجة')$$,
  'الإلغاء بسبب موثق مسموح'
);
select lives_ok(
  $$select public.archive_follow_up('69000000-0000-4000-8000-000000000001', 8)$$,
  'أرشفة متابعة نهائية مسموحة'
);

reset role;
select throws_ok(
  $$update public.follow_up_assignees set removed_at = now(), removed_by = 'd9000000-0000-4000-8000-000000000001' where id = '6a000000-0000-4000-8000-000000000002'$$,
  '23514', 'follow_up_owner_required', 'إزالة آخر مسؤول أساسي مباشرة ممنوعة'
);
select throws_ok(
  $$insert into public.follow_up_assignees (school_id, follow_up_id, school_member_id, assignment_role, assigned_by) values ('10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000002', 'd9100000-0000-4000-8000-000000000002', 'owner', 'd9000000-0000-4000-8000-000000000001')$$,
  '23505', null, 'مسؤولان أساسيان نشطان ممنوعان'
);
select throws_ok(
  $$update public.follow_up_comments set body = 'تعديل ممنوع' where id = '6b000000-0000-4000-8000-000000000001'$$,
  '42501', 'follow_up_history_is_append_only', 'التعليقات لا تعدل'
);
select throws_ok(
  $$delete from public.follow_up_comments where id = '6b000000-0000-4000-8000-000000000001'$$,
  '42501', 'follow_up_history_is_append_only', 'التعليقات لا تحذف'
);
select throws_ok(
  $$delete from public.follow_ups where id = '69000000-0000-4000-8000-000000000002'$$,
  '42501', 'follow_up_records_cannot_be_deleted', 'لا حذف نهائي للمتابعة'
);
select throws_ok(
  $$insert into public.follow_ups (school_id, reference_number, target_type, student_id, category_id, title, summary, created_by) values ('10000000-0000-4000-8000-000000000001', 'FU-C00000000001', 'student', '50000000-0000-4000-8000-000000000001', '68100000-0000-4000-8000-000000000001', 'علاقة تصنيف عابرة', 'هذه العلاقة يجب أن تفشل بقيد قاعدة البيانات', 'd9000000-0000-4000-8000-000000000001')$$,
  '23514', 'follow_up_category_unavailable', 'العلاقة المركبة تمنع تصنيف مدرسة أخرى'
);
select ok(exists (
  select 1 from public.follow_ups
  where id = '69000000-0000-4000-8000-000000000002'
    and due_at < now() and status not in ('completed', 'cancelled')
    and archived_at is null
), 'التأخر يحسب خادميًا من الموعد والحالة');
select ok(not exists (
  select 1 from public.follow_ups
  where id = '69000000-0000-4000-8000-000000000004'
    and due_at < now() and status not in ('completed', 'cancelled')
    and archived_at is null
), 'المكتملة لا تعتبر متأخرة');
select ok(not exists (
  select 1 from public.audit_logs
  where metadata::text like '%تعليق إداري آمن%'
), 'نص التعليق لا يسجل في Audit Log');

select * from finish();
rollback;
