begin;

alter table public.permissions drop constraint permissions_key_check;
alter table public.permissions add constraint permissions_key_check
  check (key ~ '^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$');

insert into public.permissions (key, description) values
  ('reports.view', 'عرض مركز التقارير التشغيلية'),
  ('reports.export', 'تصدير التقارير التشغيلية'),
  ('reports.academic.view', 'عرض التقرير الأكاديمي'),
  ('reports.academic.export', 'تصدير التقرير الأكاديمي'),
  ('reports.student-attendance.view', 'عرض تقرير حضور الطلاب'),
  ('reports.student-attendance.export', 'تصدير تقرير حضور الطلاب'),
  ('reports.staff-attendance.view', 'عرض تقرير حضور الموظفين'),
  ('reports.staff-attendance.export', 'تصدير تقرير حضور الموظفين'),
  ('reports.follow-ups.view', 'عرض تقرير المتابعات'),
  ('reports.follow-ups.export', 'تصدير تقرير المتابعات'),
  ('reports.safety.view', 'عرض تقرير السلامة'),
  ('reports.safety.export', 'تصدير تقرير السلامة'),
  ('reports.assets.view', 'عرض تقرير الأصول'),
  ('reports.assets.export', 'تصدير تقرير الأصول'),
  ('reports.maintenance.view', 'عرض تقرير الصيانة'),
  ('reports.maintenance.export', 'تصدير تقرير الصيانة'),
  ('reports.restricted.view', 'إدراج المجاميع المقيدة في التقارير'),
  ('reports.restricted.export', 'تصدير المجاميع المقيدة من التقارير')
on conflict (key) do update set description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key = 'school-admin' and permission.key like 'reports.%'
on conflict (role_id, permission_id) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key = 'school-deputy'
  and permission.key in (
    'reports.view', 'reports.export',
    'reports.academic.view', 'reports.academic.export',
    'reports.student-attendance.view', 'reports.student-attendance.export',
    'reports.staff-attendance.view', 'reports.staff-attendance.export',
    'reports.follow-ups.view', 'reports.follow-ups.export',
    'reports.safety.view', 'reports.safety.export',
    'reports.assets.view', 'reports.assets.export',
    'reports.maintenance.view', 'reports.maintenance.export'
  )
on conflict (role_id, permission_id) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where (
  role.key in ('student-counselor', 'counselor')
  and permission.key in ('reports.view', 'reports.student-attendance.view', 'reports.follow-ups.view')
) or (
  role.key in ('safety-officer', 'safety_officer')
  and permission.key in ('reports.view', 'reports.safety.view')
) or (
  role.key in ('assets-officer', 'assets_officer')
  and permission.key in ('reports.view', 'reports.assets.view')
) or (
  role.key in ('maintenance-officer', 'maintenance_officer')
  and permission.key in ('reports.view', 'reports.maintenance.view')
)
on conflict (role_id, permission_id) do nothing;

create function private.operational_report_module_permission(report_key text, action_key text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case report_key
    when 'academic' then 'reports.academic.' || action_key
    when 'student_attendance' then 'reports.student-attendance.' || action_key
    when 'staff_attendance' then 'reports.staff-attendance.' || action_key
    when 'follow_ups' then 'reports.follow-ups.' || action_key
    when 'safety' then 'reports.safety.' || action_key
    when 'assets' then 'reports.assets.' || action_key
    when 'maintenance' then 'reports.maintenance.' || action_key
  end
$$;

create function private.operational_report_source_permission(report_key text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case report_key
    when 'academic' then 'academic_structure.view'
    when 'student_attendance' then 'student_attendance.view'
    when 'staff_attendance' then 'staff_attendance.view'
    when 'follow_ups' then 'follow_ups.view'
    when 'safety' then 'safety_inspections.view'
    when 'assets' then 'assets.view'
    when 'maintenance' then 'maintenance_requests.view'
  end
$$;

create function private.validate_operational_report_request(
  report_key text,
  period_start date,
  period_end date,
  filters jsonb
)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if private.operational_report_source_permission(report_key) is null then
    raise exception 'report_not_supported' using errcode = '22023';
  end if;
  if period_start is null or period_end is null or period_end <= period_start
    or period_end - period_start > 731
  then
    raise exception 'report_period_invalid' using errcode = '22023';
  end if;
  if filters is null or jsonb_typeof(filters) <> 'object' then
    raise exception 'report_filters_invalid' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_object_keys(filters) as item(key)
    where item.key not in (
      'status', 'priority', 'category_id', 'location_id',
      'classroom_id', 'grade_id'
    )
  ) then
    raise exception 'report_filter_not_allowed' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(filters) as item(key, value)
    where jsonb_typeof(item.value) not in ('string', 'null')
  ) then
    raise exception 'report_filter_value_invalid' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each_text(filters) as item(key, value)
    where item.key in ('category_id', 'location_id', 'classroom_id', 'grade_id')
      and item.value !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  ) then
    raise exception 'report_filter_uuid_invalid' using errcode = '22023';
  end if;
end;
$$;

create function private.operational_report_slice(
  report_key text,
  target_school_id uuid,
  period_start date,
  period_end date,
  filters jsonb,
  include_restricted boolean,
  row_limit integer default 5000
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  metrics jsonb := '{}'::jsonb;
  rows_data jsonb := '[]'::jsonb;
  can_inventory boolean := private.has_school_permission(target_school_id, 'inventory.view');
begin
  if row_limit < 1 or row_limit > 5000 then
    raise exception 'report_row_limit_invalid' using errcode = '22023';
  end if;

  if report_key = 'academic' then
    select jsonb_build_object(
      'active_students', count(*) filter (where student.status = 'active'),
      'new_students', count(*) filter (where (student.created_at at time zone 'Asia/Riyadh')::date >= period_start and (student.created_at at time zone 'Asia/Riyadh')::date < period_end),
      'active_enrollments', (select count(*) from public.student_enrollments enrollment where enrollment.school_id = target_school_id and enrollment.status = 'active' and enrollment.archived_at is null),
      'active_classrooms', (select count(*) from public.classrooms classroom where classroom.school_id = target_school_id and classroom.status = 'active' and classroom.archived_at is null),
      'students_without_active_enrollment', count(*) filter (where student.status = 'active' and not exists (select 1 from public.student_enrollments enrollment where enrollment.school_id = target_school_id and enrollment.student_id = student.id and enrollment.status = 'active' and enrollment.archived_at is null))
    ) into metrics
    from public.students as student
    where student.school_id = target_school_id and student.archived_at is null;

    select coalesce(jsonb_agg(to_jsonb(item) order by item.stage_name, item.grade_name, item.classroom_name), '[]'::jsonb)
    into rows_data
    from (
      select stage.name as stage_name, grade.name as grade_name,
        classroom.name as classroom_name, classroom.code as classroom_code,
        count(enrollment.id)::integer as enrolled, classroom.capacity::integer as capacity,
        round(count(enrollment.id)::numeric * 100 / nullif(classroom.capacity, 0), 1) as utilization_percent
      from public.classrooms as classroom
      join public.grade_levels as grade on grade.id = classroom.grade_level_id and grade.school_id = classroom.school_id
      join public.education_stages as stage on stage.id = grade.education_stage_id and stage.school_id = grade.school_id
      left join public.student_enrollments as enrollment on enrollment.classroom_id = classroom.id and enrollment.school_id = classroom.school_id and enrollment.status = 'active' and enrollment.archived_at is null
      where classroom.school_id = target_school_id and classroom.archived_at is null
        and (not (filters ? 'classroom_id') or classroom.id = (filters ->> 'classroom_id')::uuid)
        and (not (filters ? 'grade_id') or grade.id = (filters ->> 'grade_id')::uuid)
        and (not (filters ? 'status') or classroom.status::text = filters ->> 'status')
      group by stage.name, grade.name, classroom.name, classroom.code, classroom.capacity
      order by stage.name, grade.name, classroom.name limit row_limit
    ) as item;

  elsif report_key = 'student_attendance' then
    select jsonb_build_object(
      'registers', count(distinct register.id),
      'approved_registers', count(distinct register.id) filter (where register.status in ('approved', 'locked')),
      'present', count(entry.id) filter (where entry.status = 'present'),
      'absent', count(entry.id) filter (where entry.status = 'absent'),
      'late', count(entry.id) filter (where entry.status = 'late'),
      'early_leave', count(entry.id) filter (where entry.status = 'early_leave'),
      'approved_excuses', count(distinct excuse.id) filter (where excuse.status = 'approved' and excuse.archived_at is null),
      'expected_registers', (
        select count(*) from generate_series(period_start, period_end - 1, interval '1 day') as day(value)
        cross join public.classrooms as classroom
        where classroom.school_id = target_school_id and classroom.status = 'active' and classroom.archived_at is null
          and extract(dow from day.value)::smallint <> all(coalesce((select setting.weekend_days from public.attendance_settings setting where setting.school_id = target_school_id), array[5,6]::smallint[]))
      )
    ) into metrics
    from public.student_attendance_registers as register
    left join public.student_attendance_entries as entry on entry.register_id = register.id and entry.school_id = register.school_id
    left join public.student_attendance_excuses as excuse on excuse.entry_id = entry.id and excuse.school_id = entry.school_id and excuse.archived_at is null
    where register.school_id = target_school_id and register.attendance_date >= period_start and register.attendance_date < period_end
      and (not (filters ? 'classroom_id') or register.classroom_id = (filters ->> 'classroom_id')::uuid)
      and (not (filters ? 'status') or entry.status::text = filters ->> 'status' or register.status::text = filters ->> 'status');

    select coalesce(jsonb_agg(to_jsonb(item) order by item.attendance_date desc, item.status), '[]'::jsonb)
    into rows_data from (
      select register.attendance_date, entry.status::text as status, count(*)::integer as total
      from public.student_attendance_registers register
      join public.student_attendance_entries entry on entry.register_id = register.id and entry.school_id = register.school_id
      where register.school_id = target_school_id and register.attendance_date >= period_start and register.attendance_date < period_end
        and (not (filters ? 'classroom_id') or register.classroom_id = (filters ->> 'classroom_id')::uuid)
        and (not (filters ? 'status') or entry.status::text = filters ->> 'status')
      group by register.attendance_date, entry.status order by register.attendance_date desc, entry.status limit row_limit
    ) item;

  elsif report_key = 'staff_attendance' then
    select jsonb_build_object(
      'registers', count(distinct register.id),
      'approved_registers', count(distinct register.id) filter (where register.status in ('approved', 'locked')),
      'present', count(entry.id) filter (where entry.status = 'present'),
      'absent', count(entry.id) filter (where entry.status = 'absent'),
      'late', count(entry.id) filter (where entry.status = 'late'),
      'early_leave', count(entry.id) filter (where entry.status = 'early_leave'),
      'approved_excuses', count(distinct excuse.id) filter (where excuse.status = 'approved' and excuse.archived_at is null),
      'expected_workdays', (
        select count(*) from generate_series(period_start, period_end - 1, interval '1 day') as day(value)
        where extract(dow from day.value)::smallint <> all(coalesce((select setting.weekend_days from public.staff_attendance_settings setting where setting.school_id = target_school_id), array[5,6]::smallint[]))
      )
    ) into metrics
    from public.staff_attendance_registers register
    left join public.staff_attendance_entries entry on entry.register_id = register.id and entry.school_id = register.school_id
    left join public.staff_attendance_excuses excuse on excuse.attendance_entry_id = entry.id and excuse.school_id = entry.school_id and excuse.archived_at is null
    where register.school_id = target_school_id and register.attendance_date >= period_start and register.attendance_date < period_end
      and (not (filters ? 'status') or entry.status::text = filters ->> 'status' or register.status::text = filters ->> 'status');

    select coalesce(jsonb_agg(to_jsonb(item) order by item.attendance_date desc, item.status), '[]'::jsonb)
    into rows_data from (
      select register.attendance_date, entry.status::text as status, count(*)::integer as total
      from public.staff_attendance_registers register
      join public.staff_attendance_entries entry on entry.register_id = register.id and entry.school_id = register.school_id
      where register.school_id = target_school_id and register.attendance_date >= period_start and register.attendance_date < period_end
        and (not (filters ? 'status') or entry.status::text = filters ->> 'status')
      group by register.attendance_date, entry.status order by register.attendance_date desc, entry.status limit row_limit
    ) item;

  elsif report_key = 'follow_ups' then
    select jsonb_build_object(
      'created', count(*),
      'open', count(*) filter (where follow_up.status not in ('completed', 'cancelled')),
      'completed', count(*) filter (where follow_up.status = 'completed'),
      'overdue', count(*) filter (where follow_up.status not in ('completed', 'cancelled') and follow_up.due_at < now()),
      'high_priority', count(*) filter (where follow_up.priority in ('high', 'urgent')),
      'restricted_included', count(*) filter (where follow_up.visibility = 'restricted')
    ) into metrics
    from public.follow_ups follow_up
    where follow_up.school_id = target_school_id and follow_up.archived_at is null
      and (follow_up.created_at at time zone 'Asia/Riyadh')::date >= period_start
      and (follow_up.created_at at time zone 'Asia/Riyadh')::date < period_end
      and private.can_view_follow_up(follow_up.id, target_school_id, auth.uid())
      and (follow_up.visibility = 'standard' or include_restricted)
      and (not (filters ? 'status') or follow_up.status::text = filters ->> 'status')
      and (not (filters ? 'priority') or follow_up.priority::text = filters ->> 'priority')
      and (not (filters ? 'category_id') or follow_up.category_id = (filters ->> 'category_id')::uuid);

    select coalesce(jsonb_agg(to_jsonb(item) order by item.status, item.priority), '[]'::jsonb)
    into rows_data from (
      select follow_up.status::text as status, follow_up.priority::text as priority,
        follow_up.target_type::text as target_type, count(*)::integer as total
      from public.follow_ups follow_up
      where follow_up.school_id = target_school_id and follow_up.archived_at is null
        and (follow_up.created_at at time zone 'Asia/Riyadh')::date >= period_start
        and (follow_up.created_at at time zone 'Asia/Riyadh')::date < period_end
        and private.can_view_follow_up(follow_up.id, target_school_id, auth.uid())
        and (follow_up.visibility = 'standard' or include_restricted)
        and (not (filters ? 'status') or follow_up.status::text = filters ->> 'status')
        and (not (filters ? 'priority') or follow_up.priority::text = filters ->> 'priority')
        and (not (filters ? 'category_id') or follow_up.category_id = (filters ->> 'category_id')::uuid)
      group by follow_up.status, follow_up.priority, follow_up.target_type
      order by follow_up.status, follow_up.priority limit row_limit
    ) item;

  elsif report_key = 'safety' then
    select jsonb_build_object(
      'inspections', count(*),
      'completed_inspections', count(*) filter (where inspection.status = 'completed'),
      'pending_review', count(*) filter (where inspection.status = 'submitted'),
      'overdue_inspections', count(*) filter (where inspection.status not in ('completed', 'cancelled') and inspection.scheduled_for < now()),
      'open_findings', (select count(*) from public.safety_findings finding where finding.school_id = target_school_id and finding.archived_at is null and finding.status not in ('closed', 'cancelled') and (finding.detected_at at time zone 'Asia/Riyadh')::date >= period_start and (finding.detected_at at time zone 'Asia/Riyadh')::date < period_end and private.can_view_safety_finding(finding.id, target_school_id) and (finding.visibility = 'standard' or include_restricted)),
      'critical_findings', (select count(*) from public.safety_findings finding where finding.school_id = target_school_id and finding.archived_at is null and finding.risk_level = 'critical' and (finding.detected_at at time zone 'Asia/Riyadh')::date >= period_start and (finding.detected_at at time zone 'Asia/Riyadh')::date < period_end and private.can_view_safety_finding(finding.id, target_school_id) and (finding.visibility = 'standard' or include_restricted))
    ) into metrics
    from public.safety_inspections inspection
    where inspection.school_id = target_school_id and inspection.archived_at is null
      and (coalesce(inspection.scheduled_for, inspection.created_at) at time zone 'Asia/Riyadh')::date >= period_start
      and (coalesce(inspection.scheduled_for, inspection.created_at) at time zone 'Asia/Riyadh')::date < period_end
      and private.can_view_safety_inspection(inspection.id, target_school_id)
      and (not (filters ? 'status') or inspection.status::text = filters ->> 'status')
      and (not (filters ? 'priority') or inspection.priority::text = filters ->> 'priority')
      and (not (filters ? 'location_id') or inspection.location_id = (filters ->> 'location_id')::uuid);

    select coalesce(jsonb_agg(to_jsonb(item) order by item.status, item.risk_level), '[]'::jsonb)
    into rows_data from (
      select finding.status::text as status, finding.risk_level::text as risk_level,
        finding.severity::text as severity, count(*)::integer as total
      from public.safety_findings finding
      where finding.school_id = target_school_id and finding.archived_at is null
        and (finding.detected_at at time zone 'Asia/Riyadh')::date >= period_start
        and (finding.detected_at at time zone 'Asia/Riyadh')::date < period_end
        and private.can_view_safety_finding(finding.id, target_school_id)
        and (finding.visibility = 'standard' or include_restricted)
        and (not (filters ? 'status') or finding.status::text = filters ->> 'status')
        and (not (filters ? 'location_id') or finding.location_id = (filters ->> 'location_id')::uuid)
      group by finding.status, finding.risk_level, finding.severity
      order by finding.status, finding.risk_level limit row_limit
    ) item;

  elsif report_key = 'assets' then
    select jsonb_build_object(
      'total_assets', count(*),
      'operational', count(*) filter (where asset.operational_status = 'operational'),
      'under_maintenance', count(*) filter (where asset.operational_status = 'under_maintenance'),
      'missing', count(*) filter (where asset.operational_status = 'missing'),
      'active_assignments', (select count(*) from public.asset_assignments assignment where assignment.school_id = target_school_id and assignment.status = 'active'),
      'acquired_in_period', count(*) filter (where coalesce(asset.acquired_on, (asset.created_at at time zone 'Asia/Riyadh')::date) >= period_start and coalesce(asset.acquired_on, (asset.created_at at time zone 'Asia/Riyadh')::date) < period_end),
      'inventory_differences', case when can_inventory then (select count(*) from public.inventory_count_items item where item.school_id = target_school_id and item.result in ('found_different_location', 'found_condition_changed', 'not_found') and item.resolution = 'pending') else null end
    ) into metrics
    from public.assets asset
    where asset.school_id = target_school_id and asset.archived_at is null
      and (not (filters ? 'status') or asset.operational_status::text = filters ->> 'status')
      and (not (filters ? 'category_id') or asset.category_id = (filters ->> 'category_id')::uuid)
      and (not (filters ? 'location_id') or asset.current_location_id = (filters ->> 'location_id')::uuid);

    select coalesce(jsonb_agg(to_jsonb(item) order by item.operational_status, item.condition), '[]'::jsonb)
    into rows_data from (
      select asset.operational_status::text as operational_status, asset.condition::text as condition,
        asset.criticality::text as criticality, count(*)::integer as total
      from public.assets asset
      where asset.school_id = target_school_id and asset.archived_at is null
        and (not (filters ? 'status') or asset.operational_status::text = filters ->> 'status')
        and (not (filters ? 'category_id') or asset.category_id = (filters ->> 'category_id')::uuid)
        and (not (filters ? 'location_id') or asset.current_location_id = (filters ->> 'location_id')::uuid)
      group by asset.operational_status, asset.condition, asset.criticality
      order by asset.operational_status, asset.condition limit row_limit
    ) item;

  elsif report_key = 'maintenance' then
    select jsonb_build_object(
      'created', count(*),
      'open', count(*) filter (where request.status not in ('closed', 'cancelled', 'archived')),
      'urgent', count(*) filter (where request.priority = 'urgent' and request.status not in ('closed', 'cancelled', 'archived')),
      'overdue', count(*) filter (where request.status not in ('closed', 'cancelled', 'archived') and request.due_at < now()),
      'resolved', count(*) filter (where request.status in ('resolved', 'verified', 'closed')),
      'restricted_included', count(*) filter (where request.visibility = 'restricted'),
      'active_work_orders', (select count(*) from public.maintenance_work_orders work_order join public.maintenance_requests source on source.id = work_order.maintenance_request_id and source.school_id = work_order.school_id where work_order.school_id = target_school_id and work_order.status in ('planned', 'assigned', 'in_progress', 'on_hold') and private.can_view_maintenance(source.id, target_school_id) and (source.visibility = 'standard' or include_restricted))
    ) into metrics
    from public.maintenance_requests request
    where request.school_id = target_school_id and request.archived_at is null
      and (request.created_at at time zone 'Asia/Riyadh')::date >= period_start
      and (request.created_at at time zone 'Asia/Riyadh')::date < period_end
      and private.can_view_maintenance(request.id, target_school_id)
      and (request.visibility = 'standard' or include_restricted)
      and (not (filters ? 'status') or request.status::text = filters ->> 'status')
      and (not (filters ? 'priority') or request.priority::text = filters ->> 'priority')
      and (not (filters ? 'location_id') or request.location_id = (filters ->> 'location_id')::uuid);

    select coalesce(jsonb_agg(to_jsonb(item) order by item.status, item.priority), '[]'::jsonb)
    into rows_data from (
      select request.status::text as status, request.priority::text as priority,
        request.request_type::text as request_type, count(*)::integer as total
      from public.maintenance_requests request
      where request.school_id = target_school_id and request.archived_at is null
        and (request.created_at at time zone 'Asia/Riyadh')::date >= period_start
        and (request.created_at at time zone 'Asia/Riyadh')::date < period_end
        and private.can_view_maintenance(request.id, target_school_id)
        and (request.visibility = 'standard' or include_restricted)
        and (not (filters ? 'status') or request.status::text = filters ->> 'status')
        and (not (filters ? 'priority') or request.priority::text = filters ->> 'priority')
        and (not (filters ? 'location_id') or request.location_id = (filters ->> 'location_id')::uuid)
      group by request.status, request.priority, request.request_type
      order by request.status, request.priority limit row_limit
    ) item;
  end if;

  return jsonb_build_object('metrics', metrics, 'rows', rows_data);
end;
$$;

create function public.get_operational_report(
  report_key text,
  period_start date,
  period_end date,
  filters jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('reports.view');
  source_permission text;
  module_permission text;
  duration integer;
  include_restricted boolean := false;
  current_slice jsonb;
  previous_slice jsonb;
begin
  perform private.validate_operational_report_request(report_key, period_start, period_end, filters);
  source_permission := private.operational_report_source_permission(report_key);
  module_permission := private.operational_report_module_permission(report_key, 'view');
  if not private.has_school_permission(selected_school_id, module_permission)
    or not private.has_school_permission(selected_school_id, source_permission)
  then
    raise exception 'permission_denied' using errcode = '42501';
  end if;
  include_restricted := private.has_school_permission(selected_school_id, 'reports.restricted.view')
    and case report_key
      when 'follow_ups' then private.has_school_permission(selected_school_id, 'follow_ups.restricted-view')
      when 'safety' then private.has_school_permission(selected_school_id, 'safety_restricted.view')
      when 'maintenance' then private.has_school_permission(selected_school_id, 'maintenance_restricted.view')
      else false
    end;
  duration := period_end - period_start;
  current_slice := private.operational_report_slice(report_key, selected_school_id, period_start, period_end, filters, include_restricted, 5000);
  previous_slice := private.operational_report_slice(report_key, selected_school_id, period_start - duration, period_start, filters, include_restricted, 5000);
  return jsonb_build_object(
    'report', report_key,
    'period', jsonb_build_object('start', period_start, 'end', period_end),
    'comparison_period', jsonb_build_object('start', period_start - duration, 'end', period_start),
    'generated_at', to_char(now() at time zone 'Asia/Riyadh', 'YYYY-MM-DD"T"HH24:MI:SS'),
    'timezone', 'Asia/Riyadh',
    'restricted_included', include_restricted,
    'metrics', current_slice -> 'metrics',
    'comparison_metrics', previous_slice -> 'metrics',
    'rows', current_slice -> 'rows'
  );
end;
$$;

create function public.export_operational_report(
  report_key text,
  period_start date,
  period_end date,
  filters jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('reports.export');
  source_permission text;
  module_permission text;
  include_restricted boolean := false;
  exported jsonb;
begin
  perform private.validate_operational_report_request(report_key, period_start, period_end, filters);
  source_permission := private.operational_report_source_permission(report_key);
  module_permission := private.operational_report_module_permission(report_key, 'export');
  if not private.has_school_permission(selected_school_id, 'reports.view')
    or not private.has_school_permission(selected_school_id, module_permission)
    or not private.has_school_permission(selected_school_id, source_permission)
  then
    raise exception 'permission_denied' using errcode = '42501';
  end if;
  include_restricted := private.has_school_permission(selected_school_id, 'reports.restricted.export')
    and case report_key
      when 'follow_ups' then private.has_school_permission(selected_school_id, 'follow_ups.restricted-view')
      when 'safety' then private.has_school_permission(selected_school_id, 'safety_restricted.view')
      when 'maintenance' then private.has_school_permission(selected_school_id, 'maintenance_restricted.view')
      else false
    end;
  exported := private.operational_report_slice(report_key, selected_school_id, period_start, period_end, filters, include_restricted, 5000);
  perform private.write_audit(
    selected_school_id, 'report.exported', 'operational_report', null,
    jsonb_build_object(
      'report', report_key, 'period_start', period_start, 'period_end', period_end,
      'row_count', jsonb_array_length(exported -> 'rows'),
      'restricted_included', include_restricted,
      'format', 'csv'
    )
  );
  return jsonb_build_object(
    'report', report_key, 'period_start', period_start, 'period_end', period_end,
    'generated_at', to_char(clock_timestamp() at time zone 'Asia/Riyadh', 'YYYY-MM-DD"T"HH24:MI:SS'),
    'timezone', 'Asia/Riyadh', 'restricted_included', include_restricted,
    'rows', exported -> 'rows', 'max_rows', 5000
  );
end;
$$;

create index if not exists follow_ups_report_period_idx
  on public.follow_ups (school_id, created_at, status, priority)
  where archived_at is null;
create index if not exists safety_findings_report_period_idx
  on public.safety_findings (school_id, detected_at, status, risk_level)
  where archived_at is null;
create index if not exists maintenance_requests_report_period_idx
  on public.maintenance_requests (school_id, created_at, status, priority)
  where archived_at is null;

revoke all on function private.operational_report_module_permission(text, text) from public, anon, authenticated;
revoke all on function private.operational_report_source_permission(text) from public, anon, authenticated;
revoke all on function private.validate_operational_report_request(text, date, date, jsonb) from public, anon, authenticated;
revoke all on function private.operational_report_slice(text, uuid, date, date, jsonb, boolean, integer) from public, anon, authenticated;
revoke all on function public.get_operational_report(text, date, date, jsonb) from public, anon;
revoke all on function public.export_operational_report(text, date, date, jsonb) from public, anon;
grant execute on function public.get_operational_report(text, date, date, jsonb) to authenticated;
grant execute on function public.export_operational_report(text, date, date, jsonb) to authenticated;

commit;
