begin;

create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '90000000-0000-4000-8000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'tenant-a@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '90000000-0000-4000-8000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'tenant-b@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '90000000-0000-4000-8000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'no-membership@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '90000000-0000-4000-8000-000000000004',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'inactive@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

insert into public.schools (id, name, code)
values
  ('91000000-0000-4000-8000-000000000001', 'مدرسة الاختبار الأولى', 'TEST-A'),
  ('91000000-0000-4000-8000-000000000002', 'مدرسة الاختبار الثانية', 'TEST-B');

insert into public.profiles (id, full_name, active_school_id)
values
  (
    '90000000-0000-4000-8000-000000000001',
    'مستخدم المدرسة الأولى',
    '91000000-0000-4000-8000-000000000001'
  ),
  (
    '90000000-0000-4000-8000-000000000002',
    'مستخدم المدرسة الثانية',
    '91000000-0000-4000-8000-000000000002'
  ),
  (
    '90000000-0000-4000-8000-000000000003',
    'مستخدم بلا عضوية',
    null
  ),
  (
    '90000000-0000-4000-8000-000000000004',
    'عضو غير فعال',
    null
  );

insert into public.school_members (id, school_id, user_id, status)
values
  (
    '92000000-0000-4000-8000-000000000001',
    '91000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000001',
    'active'
  ),
  (
    '92000000-0000-4000-8000-000000000002',
    '91000000-0000-4000-8000-000000000002',
    '90000000-0000-4000-8000-000000000002',
    'active'
  ),
  (
    '92000000-0000-4000-8000-000000000004',
    '91000000-0000-4000-8000-000000000001',
    '90000000-0000-4000-8000-000000000004',
    'disabled'
  );

insert into public.roles (id, school_id, key, name)
values (
  '93000000-0000-4000-8000-000000000001',
  '91000000-0000-4000-8000-000000000001',
  'test-admin',
  'مدير اختبار'
);

insert into public.role_permissions (role_id, permission_id)
select
  '93000000-0000-4000-8000-000000000001',
  id
from public.permissions
where key in ('dashboard.view', 'users.view', 'settings.view');

insert into public.school_member_roles (
  school_member_id,
  school_id,
  role_id
)
values (
  '92000000-0000-4000-8000-000000000001',
  '91000000-0000-4000-8000-000000000001',
  '93000000-0000-4000-8000-000000000001'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '90000000-0000-4000-8000-000000000001',
  true
);

select is(
  (select count(*)::integer from public.schools),
  1,
  'مستخدم المدرسة الأولى يرى مدرسته فقط'
);

select is(
  (
    select count(*)::integer
    from public.schools
    where id = '91000000-0000-4000-8000-000000000002'
  ),
  0,
  'لا يرى مدرسة أخرى'
);

select ok(
  private.has_school_permission(
    '91000000-0000-4000-8000-000000000001',
    'users.view'
  ),
  'الدور الصحيح يحصل على الصلاحية'
);

select lives_ok(
  $$select public.set_active_school('91000000-0000-4000-8000-000000000001')$$,
  'يمكن اختيار مدرسة مصرح بها'
);

select throws_ok(
  $$select public.set_active_school('91000000-0000-4000-8000-000000000002')$$,
  '42501',
  'school_membership_required',
  'لا يمكن اختيار مدرسة غير مصرح بها'
);

select throws_ok(
  $$insert into public.school_member_roles (school_member_id, school_id, role_id)
    values (
      '92000000-0000-4000-8000-000000000001',
      '91000000-0000-4000-8000-000000000001',
      '93000000-0000-4000-8000-000000000001'
    )$$,
  '42501',
  null,
  'المستخدم لا يستطيع منح نفسه دورًا'
);

select set_config(
  'request.jwt.claim.sub',
  '90000000-0000-4000-8000-000000000003',
  true
);

select is(
  (select count(*)::integer from public.schools),
  0,
  'المستخدم بلا عضوية لا يرى المدارس'
);

select set_config(
  'request.jwt.claim.sub',
  '90000000-0000-4000-8000-000000000004',
  true
);

select is(
  (select count(*)::integer from public.schools),
  0,
  'العضو غير الفعال لا يصل إلى البيانات'
);

reset role;
set local role anon;

select throws_ok(
  $$select * from public.schools$$,
  '42501',
  null,
  'anon لا يقرأ الجداول التشغيلية'
);

reset role;

select ok(
  not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') = 'true'
        or coalesce(with_check, '') = 'true'
      )
  ),
  'لا توجد سياسة RLS عامة بقيمة true'
);

select ok(
  not has_table_privilege('anon', 'public.audit_logs', 'SELECT'),
  'لا يوجد وصول anon إلى سجل التدقيق'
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
  'جميع وظائف security definer تضبط search_path'
);

select * from finish();
rollback;
