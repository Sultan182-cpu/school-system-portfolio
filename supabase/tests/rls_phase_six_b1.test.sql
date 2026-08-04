begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

select has_function('public', 'bootstrap_staging_schools', array['jsonb'], 'دالة تجهيز مدارس Staging موجودة');
select has_function('public', 'bootstrap_staging_member', array['jsonb'], 'دالة تجهيز عضو Staging موجودة');
select has_function('public', 'bootstrap_staging_demo_records', array['jsonb'], 'دالة تجهيز السجلات الوهمية موجودة');
select ok(has_function_privilege('service_role', 'public.bootstrap_staging_schools(jsonb)', 'EXECUTE'), 'service_role ينفذ تجهيز المدارس');
select ok(has_function_privilege('service_role', 'public.bootstrap_staging_member(jsonb)', 'EXECUTE'), 'service_role ينفذ تجهيز العضوية');
select ok(has_function_privilege('service_role', 'public.bootstrap_staging_demo_records(jsonb)', 'EXECUTE'), 'service_role ينفذ تجهيز السجلات الوهمية');
select ok(not has_function_privilege('anon', 'public.bootstrap_staging_schools(jsonb)', 'EXECUTE'), 'anon لا ينفذ Bootstrap');
select ok(not has_function_privilege('authenticated', 'public.bootstrap_staging_schools(jsonb)', 'EXECUTE'), 'authenticated لا ينفذ Bootstrap');
select ok(not has_function_privilege('anon', 'public.bootstrap_staging_member(jsonb)', 'EXECUTE'), 'anon لا ينفذ Bootstrap العضوية');
select ok(not has_function_privilege('anon', 'public.bootstrap_staging_demo_records(jsonb)', 'EXECUTE'), 'anon لا ينفذ Bootstrap السجلات');
select ok(not has_function_privilege('authenticated', 'public.bootstrap_staging_demo_records(jsonb)', 'EXECUTE'), 'authenticated لا ينفذ Bootstrap السجلات');
select is(
  (select count(*)::integer from information_schema.routine_privileges
   where grantee = 'PUBLIC' and privilege_type = 'EXECUTE'
     and routine_schema in ('public', 'private')),
  0,
  'لا توجد صلاحية EXECUTE موروثة من PUBLIC على دوال التطبيق'
);
select is(
  (select count(*)::integer from information_schema.routine_privileges
   where grantee = 'anon' and privilege_type = 'EXECUTE'
     and routine_schema in ('public', 'private')),
  0,
  'لا توجد صلاحية EXECUTE مباشرة لـ anon على دوال التطبيق'
);
select ok(
  has_function_privilege('authenticated', 'private.active_school_member(uuid,uuid)', 'EXECUTE'),
  'authenticated ينفذ helper العزل المطلوب فقط'
);
select ok(
  not has_function_privilege('anon', 'private.active_school_member(uuid,uuid)', 'EXECUTE'),
  'anon لا ينفذ helper العزل'
);

select lives_ok(
  $$select public.bootstrap_staging_schools('{"environment":"staging","confirmation":"CREATE_STAGING_DEMO_DATA","classification":"synthetic"}'::jsonb)$$,
  'التشغيل الأول ينجح'
);
select is((select count(*)::integer from public.schools where code in ('STAGE-ALPHA', 'STAGE-BETA')), 2, 'أنشئت مدرستان وهميتان فقط');
select lives_ok(
  $$select public.bootstrap_staging_schools('{"environment":"staging","confirmation":"CREATE_STAGING_DEMO_DATA","classification":"synthetic"}'::jsonb)$$,
  'التشغيل الثاني idempotent ينجح'
);
select is((select count(*)::integer from public.schools where code in ('STAGE-ALPHA', 'STAGE-BETA')), 2, 'لا تتكرر المدارس بعد التشغيل الثاني');

select lives_ok(
  $$select public.bootstrap_staging_demo_records('{"environment":"staging","confirmation":"CREATE_STAGING_DEMO_DATA","classification":"synthetic"}'::jsonb)$$,
  'إنشاء السجلات الوهمية ينجح'
);
select is(
  (select count(*)::integer from public.academic_years year
   join public.schools school on school.id = year.school_id
   where school.code in ('STAGE-ALPHA', 'STAGE-BETA')
     and year.name = '2026/2027 — بيانات Staging'),
  2,
  'يوجد هيكل أكاديمي وهمي مستقل للمدرستين'
);
select is(
  (select count(*)::integer from public.students
   where student_number in ('STAGE-A-STU-001', 'STAGE-B-STU-001')),
  2,
  'يوجد طالبان وهميان فقط للاختبار'
);
select is(
  (select count(*)::integer from public.staff
   where employee_number in ('STAGE-A-EMP-001', 'STAGE-B-EMP-001')),
  2,
  'يوجد سجلان وظيفيان وهميان فقط للاختبار'
);
select lives_ok(
  $$select public.bootstrap_staging_demo_records('{"environment":"staging","confirmation":"CREATE_STAGING_DEMO_DATA","classification":"synthetic"}'::jsonb)$$,
  'إعادة إنشاء السجلات الوهمية idempotent تنجح'
);
select is(
  (select count(*)::integer from public.students
   where student_number in ('STAGE-A-STU-001', 'STAGE-B-STU-001')),
  2,
  'لا يتكرر الطلاب بعد إعادة التشغيل'
);

select * from finish();
rollback;
