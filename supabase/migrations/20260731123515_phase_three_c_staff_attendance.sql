begin;

create type public.staff_attendance_status as enum (
  'present', 'absent', 'late', 'early_leave'
);
create type public.staff_excuse_status as enum (
  'pending', 'approved', 'rejected'
);

create table public.staff_attendance_settings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null unique references public.schools(id) on delete restrict,
  timezone text not null default 'Asia/Riyadh'
    check (char_length(timezone) between 3 and 80),
  workday_start_time time not null default '06:30',
  late_after_time time not null default '06:45',
  entry_end_time time not null default '09:00',
  admin_backdate_limit_days smallint not null default 30
    check (admin_backdate_limit_days between 0 and 365),
  auto_lock_after_days smallint not null default 7
    check (auto_lock_after_days between 0 and 365),
  weekend_days smallint[] not null default array[5, 6]::smallint[]
    check (
      cardinality(weekend_days) between 1 and 6
      and weekend_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete restrict,
  unique (school_id, id),
  check (late_after_time >= workday_start_time),
  check (entry_end_time > workday_start_time)
);

create table public.staff_attendance_registers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  attendance_date date not null,
  status public.attendance_register_status not null default 'draft',
  version integer not null default 1 check (version > 0),
  notes text check (notes is null or char_length(btrim(notes)) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  submitted_at timestamptz,
  submitted_by uuid references auth.users(id) on delete restrict,
  returned_at timestamptz,
  returned_by uuid references auth.users(id) on delete restrict,
  return_reason text check (
    return_reason is null or char_length(btrim(return_reason)) between 3 and 500
  ),
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete restrict,
  reopened_at timestamptz,
  reopened_by uuid references auth.users(id) on delete restrict,
  reopen_reason text check (
    reopen_reason is null or char_length(btrim(reopen_reason)) between 3 and 500
  ),
  locked_at timestamptz,
  locked_by uuid references auth.users(id) on delete restrict,
  unique (school_id, attendance_date),
  unique (school_id, id),
  check (
    status = 'draft'
    or (status = 'submitted' and submitted_at is not null and submitted_by is not null)
    or (status = 'approved' and approved_at is not null and approved_by is not null)
    or (
      status = 'locked' and approved_at is not null and approved_by is not null
      and locked_at is not null and locked_by is not null
    )
  )
);

create table public.staff_attendance_entries (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  register_id uuid not null,
  staff_id uuid not null,
  status public.staff_attendance_status not null,
  arrival_time time,
  late_minutes smallint,
  leave_time time,
  note text check (note is null or char_length(btrim(note)) <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id, register_id)
    references public.staff_attendance_registers(school_id, id) on delete restrict,
  foreign key (school_id, staff_id)
    references public.staff(school_id, id) on delete restrict,
  unique (register_id, staff_id),
  unique (school_id, id),
  check (
    (
      status = 'late' and arrival_time is not null
      and late_minutes between 1 and 360 and leave_time is null
    )
    or (
      status = 'early_leave' and leave_time is not null
      and arrival_time is null and late_minutes is null
    )
    or (
      status in ('present', 'absent') and arrival_time is null
      and late_minutes is null and leave_time is null
    )
  )
);

create table public.staff_attendance_excuses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  attendance_entry_id uuid not null,
  staff_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status public.staff_excuse_status not null default 'pending',
  review_note text check (
    review_note is null or char_length(btrim(review_note)) between 3 and 500
  ),
  submitted_by uuid not null references auth.users(id) on delete restrict,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, attendance_entry_id)
    references public.staff_attendance_entries(school_id, id) on delete restrict,
  foreign key (school_id, staff_id)
    references public.staff(school_id, id) on delete restrict,
  unique (school_id, id),
  check (
    (status = 'pending' and reviewed_at is null and reviewed_by is null)
    or (
      status in ('approved', 'rejected')
      and reviewed_at is not null and reviewed_by is not null
    )
  ),
  check (status <> 'rejected' or review_note is not null)
);

create unique index staff_excuses_one_active_entry_idx
  on public.staff_attendance_excuses (attendance_entry_id)
  where archived_at is null;
create index staff_attendance_registers_list_idx
  on public.staff_attendance_registers (school_id, attendance_date desc, status);
create index staff_attendance_registers_submitted_idx
  on public.staff_attendance_registers (school_id, submitted_at)
  where status = 'submitted';
create index staff_attendance_registers_approved_idx
  on public.staff_attendance_registers (school_id, approved_at)
  where status in ('approved', 'locked');
create index staff_attendance_entries_register_status_idx
  on public.staff_attendance_entries (school_id, register_id, status);
create index staff_attendance_entries_staff_history_idx
  on public.staff_attendance_entries (school_id, staff_id, created_at desc);
create index staff_excuses_review_queue_idx
  on public.staff_attendance_excuses (school_id, submitted_at)
  where status = 'pending' and archived_at is null;
create index staff_excuses_staff_history_idx
  on public.staff_attendance_excuses (school_id, staff_id, created_at desc);

create function private.validate_staff_attendance_settings()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from pg_catalog.pg_timezone_names where name = new.timezone
  ) then
    raise exception 'attendance_timezone_invalid' using errcode = '22023';
  end if;
  return new;
end;
$$;

create function private.staff_attendance_school_today(target_school_id uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce(
    (
      select settings.timezone
      from public.staff_attendance_settings as settings
      where settings.school_id = target_school_id
    ),
    (
      select settings.timezone
      from public.attendance_settings as settings
      where settings.school_id = target_school_id
    ),
    'Asia/Riyadh'
  ))::date;
$$;

create function private.is_expected_staff(
  target_school_id uuid,
  target_staff_id uuid,
  target_date date
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff as employee
    where employee.school_id = target_school_id
      and employee.id = target_staff_id
      and employee.status = 'active'
      and employee.archived_at is null
      and (employee.hire_date is null or employee.hire_date <= target_date)
  );
$$;

create function private.validate_staff_attendance_register()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.attendance_date > private.staff_attendance_school_today(new.school_id) then
    raise exception 'future_attendance_forbidden' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' then
    if (new.school_id, new.attendance_date)
      is distinct from (old.school_id, old.attendance_date)
    then
      raise exception 'attendance_register_identity_immutable' using errcode = '23514';
    end if;
    if new.status <> old.status and not (
      (old.status = 'draft' and new.status = 'submitted')
      or (old.status = 'submitted' and new.status in ('draft', 'approved'))
      or (old.status = 'approved' and new.status in ('draft', 'locked'))
    ) then
      raise exception 'attendance_transition_invalid' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create function private.validate_staff_attendance_entry()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_register public.staff_attendance_registers%rowtype;
  target_profile_id uuid;
begin
  select * into target_register
  from public.staff_attendance_registers
  where school_id = new.school_id and id = new.register_id
  for update;
  if target_register.id is null or target_register.status <> 'draft' then
    raise exception 'attendance_register_not_editable' using errcode = '23514';
  end if;
  if not private.is_expected_staff(
    new.school_id, new.staff_id, target_register.attendance_date
  ) then
    raise exception 'attendance_staff_not_expected' using errcode = '23514';
  end if;
  select profile_id into target_profile_id
  from public.staff
  where school_id = new.school_id and id = new.staff_id;
  if auth.uid() is not null
    and target_profile_id = auth.uid()
    and not private.has_school_permission(
      new.school_id, 'staff_attendance.approve', auth.uid()
    )
  then
    raise exception 'attendance_self_edit_forbidden' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and (
    new.school_id, new.register_id, new.staff_id, new.created_by
  ) is distinct from (
    old.school_id, old.register_id, old.staff_id, old.created_by
  ) then
    raise exception 'attendance_entry_identity_immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_staff_attendance_excuse()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_entry public.staff_attendance_entries%rowtype;
begin
  select * into target_entry
  from public.staff_attendance_entries
  where school_id = new.school_id and id = new.attendance_entry_id;
  if target_entry.id is null
    or target_entry.staff_id <> new.staff_id
    or target_entry.status not in ('absent', 'late', 'early_leave')
  then
    raise exception 'excuse_attendance_status_invalid' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and (
    new.school_id, new.attendance_entry_id, new.staff_id, new.submitted_by
  ) is distinct from (
    old.school_id, old.attendance_entry_id, old.staff_id, old.submitted_by
  ) then
    raise exception 'excuse_identity_immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger staff_attendance_settings_updated_at
before update on public.staff_attendance_settings
for each row execute function private.set_updated_at();
create trigger staff_attendance_settings_validate
before insert or update on public.staff_attendance_settings
for each row execute function private.validate_staff_attendance_settings();
create trigger staff_attendance_settings_school_immutable
before update on public.staff_attendance_settings
for each row execute function private.prevent_school_change();
create trigger staff_attendance_registers_updated_at
before update on public.staff_attendance_registers
for each row execute function private.set_updated_at();
create trigger staff_attendance_registers_validate
before insert or update on public.staff_attendance_registers
for each row execute function private.validate_staff_attendance_register();
create trigger staff_attendance_entries_updated_at
before update on public.staff_attendance_entries
for each row execute function private.set_updated_at();
create trigger staff_attendance_entries_validate
before insert or update on public.staff_attendance_entries
for each row execute function private.validate_staff_attendance_entry();
create trigger staff_attendance_excuses_updated_at
before update on public.staff_attendance_excuses
for each row execute function private.set_updated_at();
create trigger staff_attendance_excuses_validate
before insert or update on public.staff_attendance_excuses
for each row execute function private.validate_staff_attendance_excuse();
create trigger staff_attendance_registers_no_delete
before delete on public.staff_attendance_registers
for each row execute function private.prevent_row_delete();
create trigger staff_attendance_entries_no_delete
before delete on public.staff_attendance_entries
for each row execute function private.prevent_row_delete();
create trigger staff_attendance_excuses_no_delete
before delete on public.staff_attendance_excuses
for each row execute function private.prevent_row_delete();

create function public.save_staff_attendance_settings(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('staff_attendance.approve');
  saved_id uuid;
begin
  if jsonb_typeof(payload) <> 'object' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  insert into public.staff_attendance_settings (
    school_id, timezone, workday_start_time, late_after_time, entry_end_time,
    admin_backdate_limit_days, auto_lock_after_days, weekend_days, updated_by
  ) values (
    selected_school_id,
    coalesce(nullif(payload->>'timezone', ''), 'Asia/Riyadh'),
    coalesce(nullif(payload->>'workday_start_time', '')::time, '06:30'::time),
    coalesce(nullif(payload->>'late_after_time', '')::time, '06:45'::time),
    coalesce(nullif(payload->>'entry_end_time', '')::time, '09:00'::time),
    coalesce((payload->>'admin_backdate_limit_days')::smallint, 30),
    coalesce((payload->>'auto_lock_after_days')::smallint, 7),
    coalesce(
      (
        select array_agg(value::smallint order by value::smallint)
        from jsonb_array_elements_text(payload->'weekend_days')
      ),
      array[5, 6]::smallint[]
    ),
    auth.uid()
  )
  on conflict (school_id) do update set
    timezone = excluded.timezone,
    workday_start_time = excluded.workday_start_time,
    late_after_time = excluded.late_after_time,
    entry_end_time = excluded.entry_end_time,
    admin_backdate_limit_days = excluded.admin_backdate_limit_days,
    auto_lock_after_days = excluded.auto_lock_after_days,
    weekend_days = excluded.weekend_days,
    updated_by = auth.uid()
  returning id into saved_id;
  perform private.write_audit(
    selected_school_id, 'staff_attendance.settings.updated',
    'staff_attendance_settings', saved_id
  );
  return saved_id;
end;
$$;

create function public.save_staff_attendance_draft(
  target_register_id uuid,
  target_attendance_date date,
  expected_version integer,
  entries jsonb,
  register_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.current_active_school();
  saved_register public.staff_attendance_registers%rowtype;
  school_today date;
  backdate_limit integer;
  expected_count integer;
  payload_count integer;
  distinct_staff_count integer;
  row_data record;
  self_edit_count integer;
begin
  if auth.uid() is null
    or target_attendance_date is null
    or jsonb_typeof(entries) <> 'array'
  then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  perform private.require_school_permission(
    case when target_register_id is null
      then 'staff_attendance.create' else 'staff_attendance.update' end
  );
  perform pg_advisory_xact_lock(hashtextextended(
    selected_school_id::text || ':' || target_attendance_date::text, 0
  ));
  school_today := private.staff_attendance_school_today(selected_school_id);
  if target_attendance_date > school_today then
    raise exception 'future_attendance_forbidden' using errcode = '23514';
  end if;
  select coalesce(settings.admin_backdate_limit_days, 30)
  into backdate_limit
  from public.staff_attendance_settings as settings
  where settings.school_id = selected_school_id;
  backdate_limit := coalesce(backdate_limit, 30);
  if target_attendance_date < school_today - backdate_limit then
    raise exception 'attendance_date_not_editable' using errcode = '42501';
  end if;

  select count(*) into expected_count
  from public.staff as employee
  where employee.school_id = selected_school_id
    and employee.status = 'active'
    and employee.archived_at is null
    and (employee.hire_date is null or employee.hire_date <= target_attendance_date);
  select count(*), count(distinct staff_id)
  into payload_count, distinct_staff_count
  from jsonb_to_recordset(entries) as item(staff_id uuid);
  if expected_count = 0
    or payload_count <> expected_count
    or distinct_staff_count <> expected_count
    or exists (
      select 1
      from jsonb_to_recordset(entries) as item(staff_id uuid)
      where not private.is_expected_staff(
        selected_school_id, item.staff_id, target_attendance_date
      )
    )
  then
    raise exception 'attendance_roster_changed' using errcode = '40001';
  end if;

  select count(*) into self_edit_count
  from jsonb_to_recordset(entries) as item(staff_id uuid)
  join public.staff as employee
    on employee.school_id = selected_school_id and employee.id = item.staff_id
  where employee.profile_id = auth.uid();
  if self_edit_count > 0 and not private.has_school_permission(
    selected_school_id, 'staff_attendance.approve', auth.uid()
  ) then
    raise exception 'attendance_self_edit_forbidden' using errcode = '42501';
  end if;

  if target_register_id is null then
    insert into public.staff_attendance_registers (
      school_id, attendance_date, status, version, notes, created_by
    ) values (
      selected_school_id, target_attendance_date, 'draft', 1,
      nullif(btrim(register_notes), ''), auth.uid()
    )
    returning * into saved_register;
  else
    select * into saved_register
    from public.staff_attendance_registers as register
    where register.school_id = selected_school_id
      and register.id = target_register_id
      and register.attendance_date = target_attendance_date
    for update;
    if saved_register.id is null then
      raise exception 'attendance_register_not_found' using errcode = 'P0002';
    end if;
    if saved_register.status <> 'draft' then
      raise exception 'attendance_register_not_editable' using errcode = '23514';
    end if;
    if expected_version is null or saved_register.version <> expected_version then
      raise exception 'attendance_version_conflict' using errcode = '40001';
    end if;
    update public.staff_attendance_registers set
      notes = nullif(btrim(register_notes), ''),
      version = version + 1
    where id = saved_register.id
    returning * into saved_register;
  end if;

  for row_data in
    select *
    from jsonb_to_recordset(entries) as item(
      staff_id uuid,
      status public.staff_attendance_status,
      arrival_time time,
      late_minutes smallint,
      leave_time time,
      note text
    )
  loop
    insert into public.staff_attendance_entries (
      school_id, register_id, staff_id, status, arrival_time, late_minutes,
      leave_time, note, created_by, updated_by
    ) values (
      selected_school_id, saved_register.id, row_data.staff_id,
      row_data.status, row_data.arrival_time, row_data.late_minutes,
      row_data.leave_time, nullif(btrim(row_data.note), ''),
      auth.uid(), auth.uid()
    )
    on conflict (register_id, staff_id) do update set
      status = excluded.status,
      arrival_time = excluded.arrival_time,
      late_minutes = excluded.late_minutes,
      leave_time = excluded.leave_time,
      note = excluded.note,
      updated_by = auth.uid();
  end loop;

  perform private.write_audit(
    selected_school_id,
    case when target_register_id is null
      then 'staff_attendance.register.created'
      else 'staff_attendance.register.updated' end,
    'staff_attendance_register', saved_register.id,
    jsonb_build_object(
      'attendance_date', target_attendance_date,
      'entry_count', expected_count,
      'version', saved_register.version,
      'self_entry_edited', self_edit_count > 0
    )
  );
  return saved_register.id;
end;
$$;

create function private.transition_staff_attendance_register(
  target_register_id uuid,
  expected_version integer,
  action_name text,
  reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.current_active_school();
  target public.staff_attendance_registers%rowtype;
  permission_key text;
  next_status public.attendance_register_status;
  expected_status public.attendance_register_status;
  expected_count integer;
  entry_count integer;
begin
  select * into target
  from public.staff_attendance_registers
  where school_id = selected_school_id and id = target_register_id
  for update;
  if target.id is null then
    raise exception 'attendance_register_not_found' using errcode = 'P0002';
  end if;
  case action_name
    when 'submit' then
      permission_key := 'staff_attendance.submit';
      expected_status := 'draft';
      next_status := 'submitted';
    when 'return' then
      permission_key := 'staff_attendance.return';
      expected_status := 'submitted';
      next_status := 'draft';
    when 'approve' then
      permission_key := 'staff_attendance.approve';
      expected_status := 'submitted';
      next_status := 'approved';
    when 'reopen' then
      permission_key := 'staff_attendance.reopen';
      expected_status := 'approved';
      next_status := 'draft';
    when 'lock' then
      permission_key := 'staff_attendance.lock';
      expected_status := 'approved';
      next_status := 'locked';
    else
      raise exception 'attendance_action_invalid' using errcode = '22023';
  end case;
  perform private.require_school_permission(permission_key);
  if target.version <> expected_version then
    raise exception 'attendance_version_conflict' using errcode = '40001';
  end if;
  if target.status <> expected_status then
    raise exception 'attendance_transition_invalid' using errcode = '23514';
  end if;
  if action_name in ('return', 'reopen')
    and (reason is null or char_length(btrim(reason)) < 3)
  then
    raise exception 'attendance_reason_required' using errcode = '22023';
  end if;
  if action_name = 'approve' and (
    target.created_by = auth.uid()
    or exists (
      select 1 from public.staff_attendance_entries as entry
      where entry.school_id = selected_school_id
        and entry.register_id = target.id
        and entry.updated_by = auth.uid()
    )
  ) then
    raise exception 'attendance_self_approval_forbidden' using errcode = '42501';
  end if;
  if action_name in ('submit', 'approve') then
    select count(*) into expected_count
    from public.staff as employee
    where employee.school_id = selected_school_id
      and employee.status = 'active'
      and employee.archived_at is null
      and (employee.hire_date is null or employee.hire_date <= target.attendance_date);
    select count(*) into entry_count
    from public.staff_attendance_entries
    where school_id = selected_school_id and register_id = target.id;
    if expected_count = 0 or entry_count <> expected_count
      or exists (
        select 1
        from public.staff_attendance_entries as entry
        where entry.school_id = selected_school_id
          and entry.register_id = target.id
          and not private.is_expected_staff(
            selected_school_id, entry.staff_id, target.attendance_date
          )
      )
    then
      raise exception 'attendance_register_incomplete' using errcode = '23514';
    end if;
  end if;

  update public.staff_attendance_registers set
    status = next_status,
    version = version + 1,
    submitted_at = case when action_name = 'submit' then now() else submitted_at end,
    submitted_by = case when action_name = 'submit' then auth.uid() else submitted_by end,
    returned_at = case when action_name = 'return' then now() else returned_at end,
    returned_by = case when action_name = 'return' then auth.uid() else returned_by end,
    return_reason = case when action_name = 'return' then btrim(reason) else return_reason end,
    approved_at = case when action_name = 'approve' then now() else approved_at end,
    approved_by = case when action_name = 'approve' then auth.uid() else approved_by end,
    reopened_at = case when action_name = 'reopen' then now() else reopened_at end,
    reopened_by = case when action_name = 'reopen' then auth.uid() else reopened_by end,
    reopen_reason = case when action_name = 'reopen' then btrim(reason) else reopen_reason end,
    locked_at = case when action_name = 'lock' then now() else locked_at end,
    locked_by = case when action_name = 'lock' then auth.uid() else locked_by end
  where id = target.id;
  perform private.write_audit(
    selected_school_id,
    'staff_attendance.register.' || action_name,
    'staff_attendance_register', target.id,
    jsonb_build_object(
      'from', expected_status,
      'to', next_status,
      'reason_summary', case when reason is null then null else left(btrim(reason), 120) end
    )
  );
end;
$$;

create function public.submit_staff_attendance(
  target_register_id uuid, expected_version integer
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_staff_attendance_register(
    target_register_id, expected_version, 'submit', null
  );
$$;
create function public.return_staff_attendance(
  target_register_id uuid, expected_version integer, reason text
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_staff_attendance_register(
    target_register_id, expected_version, 'return', reason
  );
$$;
create function public.approve_staff_attendance(
  target_register_id uuid, expected_version integer
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_staff_attendance_register(
    target_register_id, expected_version, 'approve', null
  );
$$;
create function public.reopen_staff_attendance(
  target_register_id uuid, expected_version integer, reason text
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_staff_attendance_register(
    target_register_id, expected_version, 'reopen', reason
  );
$$;
create function public.lock_staff_attendance(
  target_register_id uuid, expected_version integer
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_staff_attendance_register(
    target_register_id, expected_version, 'lock', null
  );
$$;

create function public.submit_staff_excuse(target_entry_id uuid, reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('staff_excuses.create');
  target_entry public.staff_attendance_entries%rowtype;
  excuse_id uuid := gen_random_uuid();
begin
  if reason is null or char_length(btrim(reason)) < 3 then
    raise exception 'excuse_reason_required' using errcode = '22023';
  end if;
  select entry.* into target_entry
  from public.staff_attendance_entries as entry
  join public.staff_attendance_registers as register
    on register.school_id = entry.school_id and register.id = entry.register_id
  where entry.school_id = selected_school_id and entry.id = target_entry_id
    and register.status in ('submitted', 'approved', 'locked')
  for update of entry;
  if target_entry.id is null then
    raise exception 'attendance_entry_not_found' using errcode = 'P0002';
  end if;
  insert into public.staff_attendance_excuses (
    id, school_id, attendance_entry_id, staff_id, reason, status, submitted_by
  ) values (
    excuse_id, selected_school_id, target_entry.id, target_entry.staff_id,
    btrim(reason), 'pending', auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'staff_excuse.submitted',
    'staff_attendance_excuse', excuse_id
  );
  return excuse_id;
end;
$$;

create function public.review_staff_excuse(
  target_excuse_id uuid,
  decision public.staff_excuse_status,
  review_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('staff_excuses.review');
begin
  if decision not in ('approved', 'rejected')
    or (
      decision = 'rejected'
      and (review_note is null or char_length(btrim(review_note)) < 3)
    )
  then
    raise exception 'excuse_review_invalid' using errcode = '22023';
  end if;
  update public.staff_attendance_excuses set
    status = decision,
    review_note = nullif(btrim(review_staff_excuse.review_note), ''),
    reviewed_at = now(),
    reviewed_by = auth.uid()
  where school_id = selected_school_id
    and id = target_excuse_id
    and status = 'pending'
    and archived_at is null;
  if not found then
    raise exception 'excuse_not_reviewable' using errcode = '23514';
  end if;
  perform private.write_audit(
    selected_school_id, 'staff_excuse.' || decision::text,
    'staff_attendance_excuse', target_excuse_id
  );
end;
$$;

create function public.archive_staff_excuse(target_excuse_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('staff_excuses.archive');
begin
  update public.staff_attendance_excuses set
    archived_at = now(), archived_by = auth.uid()
  where school_id = selected_school_id
    and id = target_excuse_id and archived_at is null;
  if not found then
    raise exception 'excuse_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'staff_excuse.archived',
    'staff_attendance_excuse', target_excuse_id
  );
end;
$$;

insert into public.permissions (key, description)
values
  ('staff_attendance.view', 'عرض حضور المعلمين والموظفين'),
  ('staff_attendance.create', 'إنشاء سجل حضور الموظفين'),
  ('staff_attendance.update', 'تعديل مسودة حضور الموظفين'),
  ('staff_attendance.submit', 'إرسال حضور الموظفين للاعتماد'),
  ('staff_attendance.return', 'إعادة سجل حضور الموظفين للمسودة'),
  ('staff_attendance.approve', 'اعتماد حضور الموظفين'),
  ('staff_attendance.reopen', 'إعادة فتح حضور الموظفين المعتمد'),
  ('staff_attendance.lock', 'قفل حضور الموظفين'),
  ('staff_excuses.view', 'عرض أعذار حضور الموظفين'),
  ('staff_excuses.create', 'إنشاء أعذار حضور الموظفين'),
  ('staff_excuses.review', 'مراجعة أعذار حضور الموظفين'),
  ('staff_excuses.archive', 'أرشفة أعذار حضور الموظفين')
on conflict (key) do update set description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key in ('school-admin', 'school-deputy')
  and (
    permission.key like 'staff_attendance.%'
    or permission.key like 'staff_excuses.%'
  )
on conflict (role_id, permission_id) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key in ('administrative-staff', 'attendance-clerk')
  and permission.key in (
    'staff_attendance.view', 'staff_attendance.create',
    'staff_attendance.update', 'staff_attendance.submit'
  )
on conflict (role_id, permission_id) do nothing;

alter table public.staff_attendance_settings enable row level security;
alter table public.staff_attendance_registers enable row level security;
alter table public.staff_attendance_entries enable row level security;
alter table public.staff_attendance_excuses enable row level security;

create policy staff_attendance_settings_select_authorized
on public.staff_attendance_settings for select to authenticated
using (
  private.has_school_permission(school_id, 'staff_attendance.view')
  or private.has_school_permission(school_id, 'staff_attendance.approve')
);
create policy staff_attendance_registers_select_authorized
on public.staff_attendance_registers for select to authenticated
using (private.has_school_permission(school_id, 'staff_attendance.view'));
create policy staff_attendance_entries_select_authorized
on public.staff_attendance_entries for select to authenticated
using (private.has_school_permission(school_id, 'staff_attendance.view'));
create policy staff_attendance_excuses_select_authorized
on public.staff_attendance_excuses for select to authenticated
using (private.has_school_permission(school_id, 'staff_excuses.view'));
create policy staff_select_attendance_authorized
on public.staff for select to authenticated
using (private.has_school_permission(school_id, 'staff_attendance.view'));

revoke all on table
  public.staff_attendance_settings, public.staff_attendance_registers,
  public.staff_attendance_entries, public.staff_attendance_excuses
from public, anon, authenticated;
grant select on table
  public.staff_attendance_settings, public.staff_attendance_registers,
  public.staff_attendance_entries, public.staff_attendance_excuses
to authenticated;

revoke all on function private.validate_staff_attendance_settings() from public;
revoke all on function private.staff_attendance_school_today(uuid) from public;
revoke all on function private.is_expected_staff(uuid, uuid, date) from public;
revoke all on function private.validate_staff_attendance_register() from public;
revoke all on function private.validate_staff_attendance_entry() from public;
revoke all on function private.validate_staff_attendance_excuse() from public;
revoke all on function private.transition_staff_attendance_register(
  uuid, integer, text, text
) from public;
revoke all on function public.save_staff_attendance_settings(jsonb)
  from public, anon;
revoke all on function public.save_staff_attendance_draft(
  uuid, date, integer, jsonb, text
) from public, anon;
revoke all on function public.submit_staff_attendance(uuid, integer)
  from public, anon;
revoke all on function public.return_staff_attendance(uuid, integer, text)
  from public, anon;
revoke all on function public.approve_staff_attendance(uuid, integer)
  from public, anon;
revoke all on function public.reopen_staff_attendance(uuid, integer, text)
  from public, anon;
revoke all on function public.lock_staff_attendance(uuid, integer)
  from public, anon;
revoke all on function public.submit_staff_excuse(uuid, text)
  from public, anon;
revoke all on function public.review_staff_excuse(
  uuid, public.staff_excuse_status, text
) from public, anon;
revoke all on function public.archive_staff_excuse(uuid) from public, anon;

grant execute on function public.save_staff_attendance_settings(jsonb)
  to authenticated;
grant execute on function public.save_staff_attendance_draft(
  uuid, date, integer, jsonb, text
) to authenticated;
grant execute on function public.submit_staff_attendance(uuid, integer)
  to authenticated;
grant execute on function public.return_staff_attendance(uuid, integer, text)
  to authenticated;
grant execute on function public.approve_staff_attendance(uuid, integer)
  to authenticated;
grant execute on function public.reopen_staff_attendance(uuid, integer, text)
  to authenticated;
grant execute on function public.lock_staff_attendance(uuid, integer)
  to authenticated;
grant execute on function public.submit_staff_excuse(uuid, text)
  to authenticated;
grant execute on function public.review_staff_excuse(
  uuid, public.staff_excuse_status, text
) to authenticated;
grant execute on function public.archive_staff_excuse(uuid)
  to authenticated;
grant execute on function private.staff_attendance_school_today(uuid)
  to authenticated;
grant execute on function private.is_expected_staff(uuid, uuid, date)
  to authenticated;

insert into public.staff_attendance_settings (school_id, timezone)
select school.id, coalesce(settings.timezone, 'Asia/Riyadh')
from public.schools as school
left join public.attendance_settings as settings on settings.school_id = school.id
on conflict (school_id) do nothing;

commit;
