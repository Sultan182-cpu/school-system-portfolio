begin;

create type public.student_attendance_status as enum (
  'present', 'absent', 'late', 'early_leave'
);
create type public.attendance_register_status as enum (
  'draft', 'submitted', 'approved', 'locked'
);
create type public.student_excuse_status as enum (
  'pending', 'approved', 'rejected'
);

create table public.attendance_settings (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null unique references public.schools(id) on delete restrict,
  timezone text not null default 'Asia/Riyadh'
    check (char_length(timezone) between 3 and 80),
  entry_starts_at time not null default '06:30',
  entry_ends_at time not null default '09:00',
  teacher_same_day_only boolean not null default true,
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
  check (entry_ends_at > entry_starts_at)
);

create table public.student_attendance_registers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  academic_year_id uuid not null,
  academic_term_id uuid,
  classroom_id uuid not null,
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
  foreign key (school_id, academic_year_id)
    references public.academic_years(school_id, id) on delete restrict,
  foreign key (school_id, academic_term_id)
    references public.academic_terms(school_id, id) on delete restrict,
  foreign key (school_id, classroom_id)
    references public.classrooms(school_id, id) on delete restrict,
  unique (school_id, classroom_id, attendance_date),
  unique (school_id, id),
  check (
    (status = 'draft')
    or (status = 'submitted' and submitted_at is not null and submitted_by is not null)
    or (
      status = 'approved' and approved_at is not null and approved_by is not null
    )
    or (
      status = 'locked' and approved_at is not null and approved_by is not null
      and locked_at is not null and locked_by is not null
    )
  )
);

create table public.student_attendance_entries (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  register_id uuid not null,
  student_id uuid not null,
  enrollment_id uuid not null,
  status public.student_attendance_status not null,
  late_minutes smallint,
  arrival_time time,
  leave_time time,
  note text check (note is null or char_length(btrim(note)) <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id, register_id)
    references public.student_attendance_registers(school_id, id)
    on delete restrict,
  foreign key (school_id, student_id)
    references public.students(school_id, id) on delete restrict,
  foreign key (school_id, enrollment_id)
    references public.student_enrollments(school_id, id) on delete restrict,
  unique (register_id, student_id),
  unique (school_id, id),
  check (
    (
      status = 'late' and late_minutes between 1 and 360
      and arrival_time is not null and leave_time is null
    )
    or (
      status = 'early_leave' and leave_time is not null
      and late_minutes is null and arrival_time is null
    )
    or (
      status in ('present', 'absent') and late_minutes is null
      and arrival_time is null and leave_time is null
    )
  )
);

create table public.student_attendance_excuses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  entry_id uuid not null,
  student_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status public.student_excuse_status not null default 'pending',
  review_note text check (
    review_note is null or char_length(btrim(review_note)) between 3 and 500
  ),
  submitted_at timestamptz not null default now(),
  submitted_by uuid not null references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, entry_id)
    references public.student_attendance_entries(school_id, id)
    on delete restrict,
  foreign key (school_id, student_id)
    references public.students(school_id, id) on delete restrict,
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

create unique index attendance_excuses_one_active_entry_idx
  on public.student_attendance_excuses (entry_id)
  where archived_at is null;
create index attendance_registers_list_idx
  on public.student_attendance_registers (
    school_id, attendance_date desc, status, academic_year_id, classroom_id
  );
create index attendance_registers_approval_queue_idx
  on public.student_attendance_registers (school_id, submitted_at)
  where status = 'submitted';
create index attendance_entries_register_status_idx
  on public.student_attendance_entries (school_id, register_id, status);
create index attendance_entries_student_history_idx
  on public.student_attendance_entries (school_id, student_id, created_at desc);
create index attendance_entries_enrollment_idx
  on public.student_attendance_entries (school_id, enrollment_id);
create index attendance_excuses_review_queue_idx
  on public.student_attendance_excuses (school_id, submitted_at)
  where status = 'pending' and archived_at is null;
create index attendance_excuses_student_idx
  on public.student_attendance_excuses (school_id, student_id, created_at desc);

create function private.prevent_row_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'attendance_records_cannot_be_deleted' using errcode = '42501';
end;
$$;

create function private.validate_attendance_settings()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from pg_catalog.pg_timezone_names
    where name = new.timezone
  ) then
    raise exception 'attendance_timezone_invalid' using errcode = '22023';
  end if;
  return new;
end;
$$;

create function private.attendance_school_today(target_school_id uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce(
    (
      select settings.timezone
      from public.attendance_settings as settings
      where settings.school_id = target_school_id
    ),
    'Asia/Riyadh'
  ))::date;
$$;

create function private.has_attendance_assignment(
  target_school_id uuid,
  target_classroom_id uuid,
  target_date date,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.teacher_assignments as assignment
    join public.staff as employee
      on employee.school_id = assignment.school_id
      and employee.id = assignment.staff_id
    join public.classrooms as classroom
      on classroom.school_id = assignment.school_id
      and classroom.id = assignment.classroom_id
    where assignment.school_id = target_school_id
      and assignment.classroom_id = target_classroom_id
      and assignment.academic_year_id = classroom.academic_year_id
      and assignment.assignment_type in (
        'homeroom_teacher', 'attendance_recorder'
      )
      and assignment.status = 'active'
      and assignment.archived_at is null
      and employee.profile_id = target_user_id
      and employee.status = 'active'
      and employee.archived_at is null
      and target_date between assignment.starts_on
        and coalesce(assignment.ends_on, target_date)
      and private.is_active_school_member(target_school_id, target_user_id)
  );
$$;

create function private.can_view_attendance_classroom(
  target_school_id uuid,
  target_classroom_id uuid,
  target_date date,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_school_permission(
    target_school_id, 'student_attendance.view', target_user_id
  ) or private.has_attendance_assignment(
    target_school_id, target_classroom_id, target_date, target_user_id
  );
$$;

create function private.require_attendance_access(
  target_classroom_id uuid,
  target_date date,
  permission_key text
)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.current_active_school();
begin
  if private.has_school_permission(
    selected_school_id, permission_key, auth.uid()
  ) then
    return selected_school_id;
  end if;
  if permission_key in (
    'student_attendance.view',
    'student_attendance.create',
    'student_attendance.update',
    'student_attendance.submit'
  ) and private.has_attendance_assignment(
    selected_school_id, target_classroom_id, target_date, auth.uid()
  ) then
    return selected_school_id;
  end if;
  raise exception 'permission_denied' using errcode = '42501';
end;
$$;

create function private.validate_attendance_register()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_year public.academic_years%rowtype;
  target_term public.academic_terms%rowtype;
  target_classroom public.classrooms%rowtype;
begin
  select * into target_year
  from public.academic_years
  where school_id = new.school_id and id = new.academic_year_id;
  select * into target_classroom
  from public.classrooms
  where school_id = new.school_id and id = new.classroom_id;

  if target_year.id is null
    or target_classroom.id is null
    or target_classroom.academic_year_id <> new.academic_year_id
    or target_classroom.status <> 'active'
    or target_classroom.archived_at is not null
    or target_year.status not in ('active', 'completed')
    or target_year.archived_at is not null
  then
    raise exception 'attendance_academic_context_invalid' using errcode = '23514';
  end if;
  if new.attendance_date not between target_year.start_date and target_year.end_date then
    raise exception 'attendance_date_outside_year' using errcode = '23514';
  end if;
  if new.attendance_date > private.attendance_school_today(new.school_id) then
    raise exception 'future_attendance_forbidden' using errcode = '23514';
  end if;

  if new.academic_term_id is not null then
    select * into target_term
    from public.academic_terms
    where school_id = new.school_id
      and id = new.academic_term_id
      and academic_year_id = new.academic_year_id;
    if target_term.id is null
      or new.attendance_date not between target_term.start_date and target_term.end_date
    then
      raise exception 'attendance_term_mismatch' using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    if (new.school_id, new.academic_year_id, new.academic_term_id,
        new.classroom_id, new.attendance_date)
      is distinct from
       (old.school_id, old.academic_year_id, old.academic_term_id,
        old.classroom_id, old.attendance_date)
    then
      raise exception 'attendance_register_identity_immutable'
        using errcode = '23514';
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

create function private.validate_attendance_entry()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_register public.student_attendance_registers%rowtype;
  target_enrollment public.student_enrollments%rowtype;
begin
  select * into target_register
  from public.student_attendance_registers
  where school_id = new.school_id and id = new.register_id
  for update;
  if target_register.id is null or target_register.status <> 'draft' then
    raise exception 'attendance_register_not_editable' using errcode = '23514';
  end if;
  select * into target_enrollment
  from public.student_enrollments
  where school_id = new.school_id and id = new.enrollment_id;
  if target_enrollment.id is null
    or target_enrollment.student_id <> new.student_id
    or target_enrollment.classroom_id <> target_register.classroom_id
    or target_enrollment.academic_year_id <> target_register.academic_year_id
    or target_enrollment.effective_from > target_register.attendance_date
    or (
      target_enrollment.effective_to is not null
      and target_enrollment.effective_to < target_register.attendance_date
    )
    or target_enrollment.archived_at is not null
  then
    raise exception 'attendance_enrollment_invalid' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and (
    new.school_id, new.register_id, new.student_id, new.enrollment_id
  ) is distinct from (
    old.school_id, old.register_id, old.student_id, old.enrollment_id
  ) then
    raise exception 'attendance_entry_identity_immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_attendance_excuse()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_entry public.student_attendance_entries%rowtype;
begin
  select * into target_entry
  from public.student_attendance_entries
  where school_id = new.school_id and id = new.entry_id;
  if target_entry.id is null
    or target_entry.student_id <> new.student_id
    or target_entry.status not in ('absent', 'late', 'early_leave')
  then
    raise exception 'excuse_attendance_status_invalid' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and (
    new.school_id, new.entry_id, new.student_id, new.submitted_by
  ) is distinct from (
    old.school_id, old.entry_id, old.student_id, old.submitted_by
  ) then
    raise exception 'excuse_identity_immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger attendance_settings_updated_at
before update on public.attendance_settings
for each row execute function private.set_updated_at();
create trigger attendance_settings_validate
before insert or update on public.attendance_settings
for each row execute function private.validate_attendance_settings();
create trigger attendance_settings_school_immutable
before update on public.attendance_settings
for each row execute function private.prevent_school_change();
create trigger attendance_registers_updated_at
before update on public.student_attendance_registers
for each row execute function private.set_updated_at();
create trigger attendance_registers_validate
before insert or update on public.student_attendance_registers
for each row execute function private.validate_attendance_register();
create trigger attendance_entries_updated_at
before update on public.student_attendance_entries
for each row execute function private.set_updated_at();
create trigger attendance_entries_validate
before insert or update on public.student_attendance_entries
for each row execute function private.validate_attendance_entry();
create trigger attendance_excuses_updated_at
before update on public.student_attendance_excuses
for each row execute function private.set_updated_at();
create trigger attendance_excuses_validate
before insert or update on public.student_attendance_excuses
for each row execute function private.validate_attendance_excuse();
create trigger attendance_registers_no_delete
before delete on public.student_attendance_registers
for each row execute function private.prevent_row_delete();
create trigger attendance_entries_no_delete
before delete on public.student_attendance_entries
for each row execute function private.prevent_row_delete();
create trigger attendance_excuses_no_delete
before delete on public.student_attendance_excuses
for each row execute function private.prevent_row_delete();

create function public.save_attendance_settings(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('student_attendance.approve');
  saved_id uuid;
begin
  if jsonb_typeof(payload) <> 'object' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  insert into public.attendance_settings (
    school_id, timezone, entry_starts_at, entry_ends_at,
    teacher_same_day_only, admin_backdate_limit_days,
    auto_lock_after_days, weekend_days, updated_by
  ) values (
    selected_school_id, coalesce(nullif(payload->>'timezone', ''), 'Asia/Riyadh'),
    coalesce(nullif(payload->>'entry_starts_at', '')::time, '06:30'::time),
    coalesce(nullif(payload->>'entry_ends_at', '')::time, '09:00'::time),
    coalesce((payload->>'teacher_same_day_only')::boolean, true),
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
    entry_starts_at = excluded.entry_starts_at,
    entry_ends_at = excluded.entry_ends_at,
    teacher_same_day_only = excluded.teacher_same_day_only,
    admin_backdate_limit_days = excluded.admin_backdate_limit_days,
    auto_lock_after_days = excluded.auto_lock_after_days,
    weekend_days = excluded.weekend_days,
    updated_by = auth.uid()
  returning id into saved_id;
  perform private.write_audit(
    selected_school_id, 'student_attendance.settings.updated',
    'attendance_settings', saved_id
  );
  return saved_id;
end;
$$;

create function public.save_student_attendance_draft(
  target_register_id uuid,
  target_classroom_id uuid,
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
  selected_school_id uuid;
  saved_register public.student_attendance_registers%rowtype;
  target_classroom public.classrooms%rowtype;
  target_year public.academic_years%rowtype;
  target_term_id uuid;
  expected_count integer;
  payload_count integer;
  distinct_enrollment_count integer;
  is_admin boolean;
  school_today date;
  backdate_limit integer;
  same_day_only boolean;
  row_data record;
begin
  if target_classroom_id is null or target_attendance_date is null
    or jsonb_typeof(entries) <> 'array'
  then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  selected_school_id := private.require_attendance_access(
    target_classroom_id, target_attendance_date,
    case when target_register_id is null
      then 'student_attendance.create' else 'student_attendance.update' end
  );
  perform pg_advisory_xact_lock(hashtextextended(
    selected_school_id::text || ':' || target_classroom_id::text
      || ':' || target_attendance_date::text,
    0
  ));
  select * into target_classroom
  from public.classrooms
  where school_id = selected_school_id
    and id = target_classroom_id
    and status = 'active' and archived_at is null
  for update;
  if target_classroom.id is null then
    raise exception 'attendance_classroom_invalid' using errcode = '23514';
  end if;
  select * into target_year
  from public.academic_years
  where school_id = selected_school_id
    and id = target_classroom.academic_year_id;
  if target_year.id is null
    or target_attendance_date not between target_year.start_date and target_year.end_date
  then
    raise exception 'attendance_date_outside_year' using errcode = '23514';
  end if;
  select term.id into target_term_id
  from public.academic_terms as term
  where term.school_id = selected_school_id
    and term.academic_year_id = target_year.id
    and target_attendance_date between term.start_date and term.end_date
    and term.archived_at is null
  order by term.sequence
  limit 1;

  school_today := private.attendance_school_today(selected_school_id);
  if target_attendance_date > school_today then
    raise exception 'future_attendance_forbidden' using errcode = '23514';
  end if;
  is_admin := private.has_school_permission(
    selected_school_id, 'student_attendance.update'
  );
  select coalesce(settings.admin_backdate_limit_days, 30),
    coalesce(settings.teacher_same_day_only, true)
  into backdate_limit, same_day_only
  from (
    select *
    from public.attendance_settings
    where school_id = selected_school_id
    union all
    select gen_random_uuid(), selected_school_id, 'Asia/Riyadh', '06:30'::time,
      '09:00'::time, true, 30::smallint, 7::smallint,
      array[5,6]::smallint[], now(), now(), null::uuid
    where not exists (
      select 1 from public.attendance_settings where school_id = selected_school_id
    )
  ) as settings
  limit 1;
  if (not is_admin and same_day_only and target_attendance_date <> school_today)
    or (
      is_admin
      and target_attendance_date < school_today - backdate_limit
    )
  then
    raise exception 'attendance_date_not_editable' using errcode = '42501';
  end if;

  select count(*) into expected_count
  from public.student_enrollments as enrollment
  join public.students as student
    on student.school_id = enrollment.school_id
    and student.id = enrollment.student_id
  where enrollment.school_id = selected_school_id
    and enrollment.academic_year_id = target_year.id
    and enrollment.classroom_id = target_classroom_id
    and enrollment.archived_at is null
    and enrollment.effective_from <= target_attendance_date
    and (
      enrollment.effective_to is null
      or enrollment.effective_to >= target_attendance_date
    )
    and student.status <> 'archived'
    and student.archived_at is null;
  select count(*), count(distinct enrollment_id)
  into payload_count, distinct_enrollment_count
  from jsonb_to_recordset(entries) as item(enrollment_id uuid);
  if payload_count <> expected_count
    or distinct_enrollment_count <> expected_count
    or exists (
      select 1
      from jsonb_to_recordset(entries)
        as item(enrollment_id uuid, student_id uuid)
      where not exists (
        select 1
        from public.student_enrollments as enrollment
        where enrollment.school_id = selected_school_id
          and enrollment.id = item.enrollment_id
          and enrollment.student_id = item.student_id
          and enrollment.academic_year_id = target_year.id
          and enrollment.classroom_id = target_classroom_id
          and enrollment.archived_at is null
          and enrollment.effective_from <= target_attendance_date
          and (
            enrollment.effective_to is null
            or enrollment.effective_to >= target_attendance_date
          )
      )
    )
  then
    raise exception 'attendance_roster_changed' using errcode = '40001';
  end if;

  if target_register_id is null then
    insert into public.student_attendance_registers (
      school_id, academic_year_id, academic_term_id, classroom_id,
      attendance_date, status, version, notes, created_by
    ) values (
      selected_school_id, target_year.id, target_term_id, target_classroom_id,
      target_attendance_date, 'draft', 1,
      nullif(btrim(register_notes), ''), auth.uid()
    )
    returning * into saved_register;
  else
    select * into saved_register
    from public.student_attendance_registers as register
    where register.school_id = selected_school_id
      and register.id = target_register_id
      and register.classroom_id = target_classroom_id
      and register.attendance_date = target_attendance_date
    for update;
    if saved_register.id is null then
      raise exception 'attendance_register_not_found' using errcode = 'P0002';
    end if;
    if saved_register.status <> 'draft' then
      raise exception 'attendance_register_not_editable' using errcode = '23514';
    end if;
    if saved_register.version <> save_student_attendance_draft.expected_version then
      raise exception 'attendance_version_conflict' using errcode = '40001';
    end if;
    update public.student_attendance_registers set
      notes = nullif(btrim(register_notes), ''),
      version = version + 1
    where id = saved_register.id
    returning * into saved_register;
  end if;

  for row_data in
    select *
    from jsonb_to_recordset(entries) as item(
      student_id uuid,
      enrollment_id uuid,
      status public.student_attendance_status,
      late_minutes smallint,
      arrival_time time,
      leave_time time,
      note text
    )
  loop
    insert into public.student_attendance_entries (
      school_id, register_id, student_id, enrollment_id, status,
      late_minutes, arrival_time, leave_time, note, created_by, updated_by
    ) values (
      selected_school_id, saved_register.id, row_data.student_id,
      row_data.enrollment_id, row_data.status, row_data.late_minutes,
      row_data.arrival_time, row_data.leave_time,
      nullif(btrim(row_data.note), ''), auth.uid(), auth.uid()
    )
    on conflict (register_id, student_id) do update set
      status = excluded.status,
      late_minutes = excluded.late_minutes,
      arrival_time = excluded.arrival_time,
      leave_time = excluded.leave_time,
      note = excluded.note,
      updated_by = auth.uid();
  end loop;
  perform private.write_audit(
    selected_school_id,
    case when target_register_id is null
      then 'student_attendance.register.created'
      else 'student_attendance.register.updated' end,
    'student_attendance_register', saved_register.id,
    jsonb_build_object(
      'attendance_date', target_attendance_date,
      'entry_count', expected_count,
      'version', saved_register.version
    )
  );
  return saved_register.id;
end;
$$;

create function private.transition_attendance_register(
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
  target public.student_attendance_registers%rowtype;
  permission_key text;
  next_status public.attendance_register_status;
  expected_status public.attendance_register_status;
  roster_count integer;
  entry_count integer;
begin
  select * into target
  from public.student_attendance_registers
  where school_id = selected_school_id and id = target_register_id
  for update;
  if target.id is null then
    raise exception 'attendance_register_not_found' using errcode = 'P0002';
  end if;
  case action_name
    when 'submit' then
      permission_key := 'student_attendance.submit';
      expected_status := 'draft';
      next_status := 'submitted';
    when 'return' then
      permission_key := 'student_attendance.return';
      expected_status := 'submitted';
      next_status := 'draft';
    when 'approve' then
      permission_key := 'student_attendance.approve';
      expected_status := 'submitted';
      next_status := 'approved';
    when 'reopen' then
      permission_key := 'student_attendance.reopen';
      expected_status := 'approved';
      next_status := 'draft';
    when 'lock' then
      permission_key := 'student_attendance.lock';
      expected_status := 'approved';
      next_status := 'locked';
    else
      raise exception 'attendance_action_invalid' using errcode = '22023';
  end case;
  perform private.require_attendance_access(
    target.classroom_id, target.attendance_date, permission_key
  );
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
  if action_name = 'approve' and target.created_by = auth.uid() then
    raise exception 'attendance_self_approval_forbidden' using errcode = '42501';
  end if;
  if action_name = 'submit' then
    select count(*) into roster_count
    from public.student_enrollments as enrollment
    where enrollment.school_id = selected_school_id
      and enrollment.academic_year_id = target.academic_year_id
      and enrollment.classroom_id = target.classroom_id
      and enrollment.archived_at is null
      and enrollment.effective_from <= target.attendance_date
      and (
        enrollment.effective_to is null
        or enrollment.effective_to >= target.attendance_date
      );
    select count(*) into entry_count
    from public.student_attendance_entries
    where school_id = selected_school_id and register_id = target.id;
    if roster_count = 0 or entry_count <> roster_count then
      raise exception 'attendance_register_incomplete' using errcode = '23514';
    end if;
  end if;

  update public.student_attendance_registers set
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
    'student_attendance.register.' || action_name,
    'student_attendance_register', target.id,
    jsonb_build_object('from', expected_status, 'to', next_status, 'reason', reason)
  );
end;
$$;

create function public.submit_student_attendance(
  target_register_id uuid, expected_version integer
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_attendance_register(
    target_register_id, expected_version, 'submit', null
  );
$$;
create function public.return_student_attendance(
  target_register_id uuid, expected_version integer, reason text
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_attendance_register(
    target_register_id, expected_version, 'return', reason
  );
$$;
create function public.approve_student_attendance(
  target_register_id uuid, expected_version integer
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_attendance_register(
    target_register_id, expected_version, 'approve', null
  );
$$;
create function public.reopen_student_attendance(
  target_register_id uuid, expected_version integer, reason text
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_attendance_register(
    target_register_id, expected_version, 'reopen', reason
  );
$$;
create function public.lock_student_attendance(
  target_register_id uuid, expected_version integer
)
returns void language sql security definer set search_path = ''
as $$
  select private.transition_attendance_register(
    target_register_id, expected_version, 'lock', null
  );
$$;

create function public.submit_student_excuse(target_entry_id uuid, reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('student_excuses.create');
  target_entry public.student_attendance_entries%rowtype;
  excuse_id uuid := gen_random_uuid();
begin
  if reason is null or char_length(btrim(reason)) < 3 then
    raise exception 'excuse_reason_required' using errcode = '22023';
  end if;
  select entry.* into target_entry
  from public.student_attendance_entries as entry
  join public.student_attendance_registers as register
    on register.school_id = entry.school_id and register.id = entry.register_id
  where entry.school_id = selected_school_id and entry.id = target_entry_id
    and register.status in ('submitted', 'approved', 'locked')
  for update of entry;
  if target_entry.id is null then
    raise exception 'attendance_entry_not_found' using errcode = 'P0002';
  end if;
  insert into public.student_attendance_excuses (
    id, school_id, entry_id, student_id, reason, status,
    submitted_by
  ) values (
    excuse_id, selected_school_id, target_entry.id, target_entry.student_id,
    btrim(reason), 'pending', auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'student_excuse.submitted',
    'student_attendance_excuse', excuse_id
  );
  return excuse_id;
end;
$$;

create function public.review_student_excuse(
  target_excuse_id uuid,
  decision public.student_excuse_status,
  review_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('student_excuses.review');
begin
  if decision not in ('approved', 'rejected')
    or (
      decision = 'rejected'
      and (review_note is null or char_length(btrim(review_note)) < 3)
    )
  then
    raise exception 'excuse_review_invalid' using errcode = '22023';
  end if;
  update public.student_attendance_excuses set
    status = decision,
    review_note = nullif(btrim(review_student_excuse.review_note), ''),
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
    selected_school_id, 'student_excuse.' || decision::text,
    'student_attendance_excuse', target_excuse_id
  );
end;
$$;

create function public.archive_student_excuse(target_excuse_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('student_excuses.archive');
begin
  update public.student_attendance_excuses set
    archived_at = now(), archived_by = auth.uid()
  where school_id = selected_school_id
    and id = target_excuse_id and archived_at is null;
  if not found then
    raise exception 'excuse_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'student_excuse.archived',
    'student_attendance_excuse', target_excuse_id
  );
end;
$$;

insert into public.permissions (key, description)
values
  ('student_attendance.view', 'عرض حضور الطلاب'),
  ('student_attendance.create', 'إنشاء سجل حضور الطلاب'),
  ('student_attendance.update', 'تعديل مسودة حضور الطلاب'),
  ('student_attendance.submit', 'إرسال حضور الطلاب للاعتماد'),
  ('student_attendance.return', 'إعادة سجل حضور الطلاب للمسودة'),
  ('student_attendance.approve', 'اعتماد حضور الطلاب'),
  ('student_attendance.reopen', 'إعادة فتح حضور الطلاب المعتمد'),
  ('student_attendance.lock', 'قفل حضور الطلاب'),
  ('student_excuses.view', 'عرض أعذار حضور الطلاب'),
  ('student_excuses.create', 'إنشاء أعذار حضور الطلاب'),
  ('student_excuses.review', 'مراجعة أعذار حضور الطلاب'),
  ('student_excuses.archive', 'أرشفة أعذار حضور الطلاب')
on conflict (key) do update set description = excluded.description;

alter table public.attendance_settings enable row level security;
alter table public.student_attendance_registers enable row level security;
alter table public.student_attendance_entries enable row level security;
alter table public.student_attendance_excuses enable row level security;

create policy attendance_settings_select_authorized
on public.attendance_settings for select to authenticated
using (
  private.has_school_permission(school_id, 'student_attendance.view')
  or private.has_school_permission(school_id, 'student_attendance.approve')
  or private.is_active_school_member(school_id)
);
create policy attendance_registers_select_authorized
on public.student_attendance_registers for select to authenticated
using (
  private.can_view_attendance_classroom(
    school_id, classroom_id, attendance_date
  )
);
create policy attendance_entries_select_authorized
on public.student_attendance_entries for select to authenticated
using (
  exists (
    select 1
    from public.student_attendance_registers as register
    where register.school_id = student_attendance_entries.school_id
      and register.id = student_attendance_entries.register_id
      and private.can_view_attendance_classroom(
        register.school_id, register.classroom_id, register.attendance_date
      )
  )
);
create policy attendance_excuses_select_authorized
on public.student_attendance_excuses for select to authenticated
using (
  private.has_school_permission(school_id, 'student_excuses.view')
  or exists (
    select 1
    from public.student_attendance_entries as entry
    join public.student_attendance_registers as register
      on register.school_id = entry.school_id and register.id = entry.register_id
    where entry.school_id = student_attendance_excuses.school_id
      and entry.id = student_attendance_excuses.entry_id
      and private.has_attendance_assignment(
        register.school_id, register.classroom_id, register.attendance_date
      )
  )
);
create policy students_select_attendance_assignment
on public.students for select to authenticated
using (
  exists (
    select 1
    from public.student_enrollments as enrollment
    where enrollment.school_id = students.school_id
      and enrollment.student_id = students.id
      and private.has_attendance_assignment(
        enrollment.school_id, enrollment.classroom_id,
        greatest(enrollment.effective_from, private.attendance_school_today(enrollment.school_id))
      )
  )
);
create policy enrollments_select_attendance_assignment
on public.student_enrollments for select to authenticated
using (
  private.has_attendance_assignment(
    school_id, classroom_id,
    greatest(effective_from, private.attendance_school_today(school_id))
  )
);

revoke all on table
  public.attendance_settings, public.student_attendance_registers,
  public.student_attendance_entries, public.student_attendance_excuses
from public, anon, authenticated;
grant select on table
  public.attendance_settings, public.student_attendance_registers,
  public.student_attendance_entries, public.student_attendance_excuses
to authenticated;

revoke all on function private.prevent_row_delete() from public;
revoke all on function private.validate_attendance_settings() from public;
revoke all on function private.attendance_school_today(uuid) from public;
revoke all on function private.has_attendance_assignment(uuid, uuid, date, uuid)
  from public;
revoke all on function private.can_view_attendance_classroom(uuid, uuid, date, uuid)
  from public;
revoke all on function private.require_attendance_access(uuid, date, text)
  from public;
revoke all on function private.validate_attendance_register() from public;
revoke all on function private.validate_attendance_entry() from public;
revoke all on function private.validate_attendance_excuse() from public;
revoke all on function private.transition_attendance_register(uuid, integer, text, text)
  from public;
revoke all on function public.save_attendance_settings(jsonb) from public, anon;
revoke all on function public.save_student_attendance_draft(
  uuid, uuid, date, integer, jsonb, text
) from public, anon;
revoke all on function public.submit_student_attendance(uuid, integer)
  from public, anon;
revoke all on function public.return_student_attendance(uuid, integer, text)
  from public, anon;
revoke all on function public.approve_student_attendance(uuid, integer)
  from public, anon;
revoke all on function public.reopen_student_attendance(uuid, integer, text)
  from public, anon;
revoke all on function public.lock_student_attendance(uuid, integer)
  from public, anon;
revoke all on function public.submit_student_excuse(uuid, text)
  from public, anon;
revoke all on function public.review_student_excuse(
  uuid, public.student_excuse_status, text
) from public, anon;
revoke all on function public.archive_student_excuse(uuid) from public, anon;

grant execute on function public.save_attendance_settings(jsonb) to authenticated;
grant execute on function public.save_student_attendance_draft(
  uuid, uuid, date, integer, jsonb, text
) to authenticated;
grant execute on function public.submit_student_attendance(uuid, integer)
  to authenticated;
grant execute on function public.return_student_attendance(uuid, integer, text)
  to authenticated;
grant execute on function public.approve_student_attendance(uuid, integer)
  to authenticated;
grant execute on function public.reopen_student_attendance(uuid, integer, text)
  to authenticated;
grant execute on function public.lock_student_attendance(uuid, integer)
  to authenticated;
grant execute on function public.submit_student_excuse(uuid, text)
  to authenticated;
grant execute on function public.review_student_excuse(
  uuid, public.student_excuse_status, text
) to authenticated;
grant execute on function public.archive_student_excuse(uuid)
  to authenticated;
grant execute on function private.attendance_school_today(uuid)
  to authenticated;
grant execute on function private.has_attendance_assignment(uuid, uuid, date, uuid)
  to authenticated;
grant execute on function private.can_view_attendance_classroom(uuid, uuid, date, uuid)
  to authenticated;

insert into public.attendance_settings (school_id)
select school.id from public.schools as school
on conflict (school_id) do nothing;

commit;
