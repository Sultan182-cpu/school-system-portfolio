begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select is(
  (
    select count(*)::integer
    from (
      select schemaname, tablename, roles, cmd
      from pg_policies
      where schemaname = 'public'
        and 'authenticated' = any(roles)
      group by schemaname, tablename, roles, cmd
      having count(*) > 1
    ) duplicated
  ),
  0,
  'لا توجد سياسات سماحية متعددة للعملية نفسها على جداول public'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'academic_terms', 'academic_years', 'classrooms', 'grade_levels',
        'profiles', 'school_members', 'staff', 'student_enrollments', 'students'
      )
      and cmd = 'SELECT'
      and 'authenticated' = any(roles)
  ),
  9,
  'لكل جدول مشدد سياسة SELECT موحدة للمستخدم المصادق'
);

select is(
  (
    select count(*)::integer
    from pg_class relation
    join pg_namespace namespace on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relkind in ('r', 'p')
      and not relation.relrowsecurity
  ),
  0,
  'RLS مفعل على جميع جداول public'
);

select is(
  (
    select count(*)::integer
    from pg_proc function
    join pg_namespace namespace on namespace.oid = function.pronamespace
    where namespace.nspname in ('public', 'private')
      and function.prosecdef
      and not exists (
        select 1
        from unnest(coalesce(function.proconfig, array[]::text[])) setting
        where setting in ('search_path=', 'search_path=""')
      )
  ),
  0,
  'كل وظيفة SECURITY DEFINER تضبط search_path فارغًا'
);

select is(
  (
    select count(*)::integer
    from pg_policies
    where schemaname = 'public'
      and coalesce(qual, '') ~* 'auth\.role\s*\('
  ),
  0,
  'لا تستخدم سياسات RLS الدالة auth.role المهملة'
);

select * from finish();
rollback;
