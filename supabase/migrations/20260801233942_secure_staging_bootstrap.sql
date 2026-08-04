begin;

create function public.bootstrap_staging_schools(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  primary_school_id uuid;
  secondary_school_id uuid;
  primary_admin_role_id uuid;
  primary_teacher_role_id uuid;
  secondary_admin_role_id uuid;
begin
  if payload->>'environment' <> 'staging'
    or payload->>'confirmation' <> 'CREATE_STAGING_DEMO_DATA'
    or payload->>'classification' <> 'synthetic'
  then
    raise exception 'staging_bootstrap_confirmation_required' using errcode = '42501';
  end if;

  insert into public.schools (name, code)
  values ('مدرسة الأفق التجريبية', 'STAGE-ALPHA')
  on conflict (code) do update set name = excluded.name
  returning id into primary_school_id;

  insert into public.schools (name, code)
  values ('مدرسة الرواد التجريبية', 'STAGE-BETA')
  on conflict (code) do update set name = excluded.name
  returning id into secondary_school_id;

  insert into public.roles (school_id, key, name)
  values (primary_school_id, 'school-admin', 'مدير المدرسة')
  on conflict (school_id, key) do update set name = excluded.name
  returning id into primary_admin_role_id;

  insert into public.roles (school_id, key, name)
  values (primary_school_id, 'teacher', 'معلم')
  on conflict (school_id, key) do update set name = excluded.name
  returning id into primary_teacher_role_id;

  insert into public.roles (school_id, key, name)
  values (secondary_school_id, 'school-admin', 'مدير المدرسة')
  on conflict (school_id, key) do update set name = excluded.name
  returning id into secondary_admin_role_id;

  insert into public.role_permissions (role_id, permission_id)
  select primary_admin_role_id, permission.id from public.permissions permission
  on conflict do nothing;

  insert into public.role_permissions (role_id, permission_id)
  select secondary_admin_role_id, permission.id from public.permissions permission
  on conflict do nothing;

  insert into public.role_permissions (role_id, permission_id)
  select primary_teacher_role_id, permission.id
  from public.permissions permission
  where permission.key in (
    'dashboard.view', 'students.view', 'staff.view',
    'student_attendance.view', 'student_attendance.create',
    'student_attendance.update', 'student_attendance.submit',
    'follow_ups.view', 'follow_ups.create', 'follow_up_comments.view',
    'follow_up_comments.create', 'safety_inspections.view',
    'maintenance_requests.view', 'maintenance_requests.create',
    'reports.view'
  )
  on conflict do nothing;

  return jsonb_build_object(
    'primary_school_id', primary_school_id,
    'secondary_school_id', secondary_school_id,
    'primary_admin_role_id', primary_admin_role_id,
    'primary_teacher_role_id', primary_teacher_role_id,
    'secondary_admin_role_id', secondary_admin_role_id
  );
end;
$$;

create function public.bootstrap_staging_member(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_user_id uuid := (payload->>'user_id')::uuid;
  selected_school_id uuid;
  selected_role_id uuid;
  selected_member_id uuid;
  assignment_created integer := 0;
begin
  if payload->>'environment' <> 'staging'
    or payload->>'confirmation' <> 'CREATE_STAGING_DEMO_DATA'
    or payload->>'classification' <> 'synthetic'
    or char_length(btrim(payload->>'full_name')) not between 2 and 120
  then
    raise exception 'staging_bootstrap_confirmation_required' using errcode = '42501';
  end if;

  if not exists (select 1 from auth.users where id = selected_user_id) then
    raise exception 'staging_bootstrap_auth_user_required' using errcode = '23503';
  end if;

  select school.id into selected_school_id
  from public.schools school where school.code = payload->>'school_code';

  select role.id into selected_role_id
  from public.roles role
  where role.school_id = selected_school_id and role.key = payload->>'role_key';

  if selected_school_id is null or selected_role_id is null then
    raise exception 'staging_bootstrap_target_missing' using errcode = '23503';
  end if;

  insert into public.profiles (id, full_name, active_school_id)
  values (selected_user_id, btrim(payload->>'full_name'), selected_school_id)
  on conflict (id) do update
  set full_name = excluded.full_name, active_school_id = excluded.active_school_id;

  insert into public.school_members (school_id, user_id, status)
  values (selected_school_id, selected_user_id, 'active')
  on conflict (school_id, user_id) do update set status = 'active'
  returning id into selected_member_id;

  insert into public.school_member_roles (school_member_id, school_id, role_id)
  values (selected_member_id, selected_school_id, selected_role_id)
  on conflict do nothing;
  get diagnostics assignment_created = row_count;

  if assignment_created = 1 then
    insert into public.audit_logs (school_id, actor_user_id, action, entity_type, entity_id, metadata)
    values (
      selected_school_id, selected_user_id, 'staging.bootstrap.member-created',
      'school_member', selected_member_id,
      jsonb_build_object('classification', 'synthetic', 'role_key', payload->>'role_key')
    );
  end if;

  return jsonb_build_object(
    'school_id', selected_school_id,
    'member_id', selected_member_id,
    'role_id', selected_role_id,
    'assignment_created', assignment_created = 1
  );
end;
$$;

revoke all on function public.bootstrap_staging_schools(jsonb) from public, anon, authenticated;
revoke all on function public.bootstrap_staging_member(jsonb) from public, anon, authenticated;
grant execute on function public.bootstrap_staging_schools(jsonb) to service_role;
grant execute on function public.bootstrap_staging_member(jsonb) to service_role;

commit;
