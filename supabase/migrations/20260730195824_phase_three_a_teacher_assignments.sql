begin;

create type public.subject_status as enum ('active', 'inactive', 'archived');
create type public.teacher_assignment_type as enum (
  'subject_teacher', 'homeroom_teacher', 'attendance_recorder',
  'assistant_teacher'
);
create type public.teacher_assignment_status as enum (
  'active', 'inactive', 'completed', 'archived'
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 100),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'),
  description text check (
    description is null or char_length(btrim(description)) <= 500
  ),
  status public.subject_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id, code),
  unique (school_id, id),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  )
);

create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  academic_year_id uuid not null,
  academic_term_id uuid,
  staff_id uuid not null,
  grade_level_id uuid not null,
  classroom_id uuid not null,
  subject_id uuid,
  assignment_type public.teacher_assignment_type not null,
  starts_on date not null,
  ends_on date,
  status public.teacher_assignment_status not null default 'active',
  notes text check (notes is null or char_length(btrim(notes)) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, academic_year_id)
    references public.academic_years(school_id, id) on delete restrict,
  foreign key (school_id, academic_term_id)
    references public.academic_terms(school_id, id) on delete restrict,
  foreign key (school_id, staff_id)
    references public.staff(school_id, id) on delete restrict,
  foreign key (school_id, grade_level_id)
    references public.grade_levels(school_id, id) on delete restrict,
  foreign key (school_id, classroom_id)
    references public.classrooms(school_id, id) on delete restrict,
  foreign key (school_id, subject_id)
    references public.subjects(school_id, id) on delete restrict,
  unique (school_id, id),
  check (ends_on is null or ends_on >= starts_on),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  ),
  check (
    (assignment_type = 'subject_teacher' and subject_id is not null)
    or assignment_type <> 'subject_teacher'
  ),
  check (
    (assignment_type in ('homeroom_teacher', 'attendance_recorder')
      and subject_id is null)
    or assignment_type not in ('homeroom_teacher', 'attendance_recorder')
  )
);

create index subjects_school_status_name_idx
  on public.subjects (school_id, status, name);
create index teacher_assignments_list_idx
  on public.teacher_assignments (
    school_id, academic_year_id, status, assignment_type, classroom_id
  );
create index teacher_assignments_staff_history_idx
  on public.teacher_assignments (school_id, staff_id, starts_on desc);
create index teacher_assignments_classroom_history_idx
  on public.teacher_assignments (school_id, classroom_id, starts_on desc);
create unique index teacher_assignments_no_exact_duplicate_idx
  on public.teacher_assignments (
    school_id, academic_year_id, academic_term_id, staff_id, grade_level_id,
    classroom_id, subject_id, assignment_type, starts_on, ends_on
  ) nulls not distinct
  where archived_at is null and status in ('active', 'inactive');

create function private.validate_teacher_assignment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_year public.academic_years%rowtype;
  target_term public.academic_terms%rowtype;
  target_classroom public.classrooms%rowtype;
  target_grade public.grade_levels%rowtype;
  target_staff public.staff%rowtype;
  target_subject public.subjects%rowtype;
  effective_end date;
begin
  if new.assignment_type = 'subject_teacher' and new.subject_id is null then
    raise exception 'assignment_subject_required' using errcode = '23514';
  end if;
  if new.assignment_type in ('homeroom_teacher', 'attendance_recorder')
    and new.subject_id is not null
  then
    raise exception 'assignment_subject_forbidden' using errcode = '23514';
  end if;

  select * into target_year from public.academic_years
  where school_id = new.school_id and id = new.academic_year_id;
  select * into target_classroom from public.classrooms
  where school_id = new.school_id and id = new.classroom_id
  for update;
  select * into target_grade from public.grade_levels
  where school_id = new.school_id and id = new.grade_level_id;
  select * into target_staff from public.staff
  where school_id = new.school_id and id = new.staff_id;

  if target_year.id is null
    or target_year.status not in ('planned', 'active')
    or target_year.archived_at is not null
  then
    raise exception 'assignment_year_unavailable' using errcode = '23514';
  end if;
  if target_classroom.id is null
    or target_classroom.academic_year_id <> new.academic_year_id
    or target_classroom.grade_level_id <> new.grade_level_id
    or target_classroom.status <> 'active'
    or target_classroom.archived_at is not null
  then
    raise exception 'assignment_classroom_mismatch' using errcode = '23514';
  end if;
  if target_grade.id is null
    or not target_grade.is_active
    or target_grade.archived_at is not null
  then
    raise exception 'assignment_grade_unavailable' using errcode = '23514';
  end if;
  if target_staff.id is null
    or target_staff.status <> 'active'
    or target_staff.archived_at is not null
  then
    raise exception 'assignment_staff_unavailable' using errcode = '23514';
  end if;

  if new.assignment_type in (
    'subject_teacher', 'homeroom_teacher', 'assistant_teacher'
  ) and target_staff.staff_type <> 'teacher' then
    raise exception 'assignment_staff_type_invalid' using errcode = '23514';
  end if;
  if new.assignment_type = 'attendance_recorder'
    and target_staff.staff_type not in ('teacher', 'administrator')
  then
    raise exception 'assignment_staff_type_invalid' using errcode = '23514';
  end if;

  if new.subject_id is not null then
    select * into target_subject from public.subjects
    where school_id = new.school_id and id = new.subject_id;
    if target_subject.id is null
      or target_subject.status <> 'active'
      or target_subject.archived_at is not null
    then
      raise exception 'assignment_subject_unavailable' using errcode = '23514';
    end if;
  end if;

  effective_end := coalesce(new.ends_on, target_year.end_date);
  if new.starts_on < target_year.start_date
    or new.starts_on > target_year.end_date
    or effective_end > target_year.end_date
  then
    raise exception 'assignment_dates_outside_year' using errcode = '23514';
  end if;

  if new.academic_term_id is not null then
    select * into target_term from public.academic_terms
    where school_id = new.school_id
      and id = new.academic_term_id
      and academic_year_id = new.academic_year_id;
    if target_term.id is null or target_term.archived_at is not null then
      raise exception 'assignment_term_mismatch' using errcode = '23514';
    end if;
    if new.starts_on < target_term.start_date
      or effective_end > target_term.end_date
    then
      raise exception 'assignment_dates_outside_term' using errcode = '23514';
    end if;
  end if;

  if new.assignment_type = 'homeroom_teacher'
    and new.status = 'active'
    and new.archived_at is null
    and exists (
      select 1
      from public.teacher_assignments as existing
      where existing.school_id = new.school_id
        and existing.classroom_id = new.classroom_id
        and existing.academic_year_id = new.academic_year_id
        and existing.assignment_type = 'homeroom_teacher'
        and existing.status = 'active'
        and existing.archived_at is null
        and existing.id <> new.id
        and daterange(
          existing.starts_on,
          coalesce(existing.ends_on, target_year.end_date),
          '[]'
        ) && daterange(new.starts_on, effective_end, '[]')
    )
  then
    raise exception 'homeroom_assignment_overlap' using errcode = '23P01';
  end if;

  return new;
end;
$$;

create trigger subjects_updated_at
before update on public.subjects
for each row execute function private.set_updated_at();
create trigger subjects_school_immutable
before update on public.subjects
for each row execute function private.prevent_school_change();
create trigger teacher_assignments_updated_at
before update on public.teacher_assignments
for each row execute function private.set_updated_at();
create trigger teacher_assignments_school_immutable
before update on public.teacher_assignments
for each row execute function private.prevent_school_change();
create trigger teacher_assignments_validate
before insert or update on public.teacher_assignments
for each row execute function private.validate_teacher_assignment();

create function public.save_subject(subject_id uuid, payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  permission_key text := case when subject_id is null
    then 'subjects.create' else 'subjects.update' end;
  selected_school_id uuid := private.require_school_permission(permission_key);
  saved_id uuid := coalesce(subject_id, gen_random_uuid());
begin
  if jsonb_typeof(payload) <> 'object' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if subject_id is null then
    insert into public.subjects (
      id, school_id, name, code, description, status, created_by
    ) values (
      saved_id, selected_school_id, btrim(payload->>'name'),
      upper(btrim(payload->>'code')),
      nullif(btrim(payload->>'description'), ''),
      (payload->>'status')::public.subject_status, auth.uid()
    );
  else
    update public.subjects set
      name = btrim(payload->>'name'),
      code = upper(btrim(payload->>'code')),
      description = nullif(btrim(payload->>'description'), ''),
      status = (payload->>'status')::public.subject_status
    where id = subject_id and school_id = selected_school_id
      and archived_at is null;
    if not found then
      raise exception 'subject_not_found' using errcode = 'P0002';
    end if;
  end if;
  perform private.write_audit(
    selected_school_id,
    case when subject_id is null then 'subject.created' else 'subject.updated' end,
    'subject', saved_id
  );
  return saved_id;
end;
$$;

create function public.archive_subject(target_subject_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('subjects.archive');
begin
  update public.subjects set
    status = 'archived', archived_at = now(), archived_by = auth.uid()
  where id = target_subject_id and school_id = selected_school_id
    and archived_at is null
    and not exists (
      select 1 from public.teacher_assignments
      where school_id = selected_school_id
        and teacher_assignments.subject_id = target_subject_id
        and status = 'active' and archived_at is null
    );
  if not found then
    raise exception 'subject_not_archivable' using errcode = '23514';
  end if;
  perform private.write_audit(
    selected_school_id, 'subject.archived', 'subject', target_subject_id
  );
end;
$$;

create function public.save_teacher_assignment(
  assignment_id uuid,
  payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  permission_key text := case when assignment_id is null
    then 'teacher_assignments.create' else 'teacher_assignments.update' end;
  selected_school_id uuid := private.require_school_permission(permission_key);
  saved_id uuid := coalesce(assignment_id, gen_random_uuid());
begin
  if jsonb_typeof(payload) <> 'object' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if assignment_id is null then
    insert into public.teacher_assignments (
      id, school_id, academic_year_id, academic_term_id, staff_id,
      grade_level_id, classroom_id, subject_id, assignment_type, starts_on,
      ends_on, status, notes, created_by
    ) values (
      saved_id, selected_school_id, (payload->>'academic_year_id')::uuid,
      nullif(payload->>'academic_term_id', '')::uuid,
      (payload->>'staff_id')::uuid, (payload->>'grade_level_id')::uuid,
      (payload->>'classroom_id')::uuid,
      nullif(payload->>'subject_id', '')::uuid,
      (payload->>'assignment_type')::public.teacher_assignment_type,
      (payload->>'starts_on')::date, nullif(payload->>'ends_on', '')::date,
      (payload->>'status')::public.teacher_assignment_status,
      nullif(btrim(payload->>'notes'), ''), auth.uid()
    );
  else
    update public.teacher_assignments set
      academic_year_id = (payload->>'academic_year_id')::uuid,
      academic_term_id = nullif(payload->>'academic_term_id', '')::uuid,
      staff_id = (payload->>'staff_id')::uuid,
      grade_level_id = (payload->>'grade_level_id')::uuid,
      classroom_id = (payload->>'classroom_id')::uuid,
      subject_id = nullif(payload->>'subject_id', '')::uuid,
      assignment_type =
        (payload->>'assignment_type')::public.teacher_assignment_type,
      starts_on = (payload->>'starts_on')::date,
      ends_on = nullif(payload->>'ends_on', '')::date,
      status = (payload->>'status')::public.teacher_assignment_status,
      notes = nullif(btrim(payload->>'notes'), '')
    where id = assignment_id and school_id = selected_school_id
      and archived_at is null;
    if not found then
      raise exception 'assignment_not_found' using errcode = 'P0002';
    end if;
  end if;
  perform private.write_audit(
    selected_school_id,
    case when assignment_id is null
      then 'teacher_assignment.created' else 'teacher_assignment.updated' end,
    'teacher_assignment', saved_id,
    jsonb_build_object('assignment_type', payload->>'assignment_type')
  );
  return saved_id;
end;
$$;

create function public.archive_teacher_assignment(assignment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('teacher_assignments.archive');
begin
  update public.teacher_assignments set
    status = 'archived', archived_at = now(), archived_by = auth.uid()
  where id = assignment_id and school_id = selected_school_id
    and archived_at is null;
  if not found then
    raise exception 'assignment_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'teacher_assignment.archived',
    'teacher_assignment', assignment_id
  );
end;
$$;

create function public.replace_homeroom_assignment(
  current_assignment_id uuid,
  payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('teacher_assignments.update');
  new_id uuid := gen_random_uuid();
  target_classroom_id uuid := (payload->>'classroom_id')::uuid;
begin
  if payload->>'assignment_type' <> 'homeroom_teacher' then
    raise exception 'homeroom_payload_required' using errcode = '22023';
  end if;
  perform 1 from public.classrooms
  where school_id = selected_school_id and id = target_classroom_id
  for update;
  if not found then
    raise exception 'assignment_classroom_mismatch' using errcode = '23514';
  end if;
  update public.teacher_assignments set
    status = 'completed',
    ends_on = least(
      coalesce(ends_on, (payload->>'starts_on')::date - 1),
      (payload->>'starts_on')::date - 1
    )
  where id = current_assignment_id and school_id = selected_school_id
    and assignment_type = 'homeroom_teacher'
    and status = 'active' and archived_at is null;
  if not found then
    raise exception 'assignment_not_found' using errcode = 'P0002';
  end if;
  insert into public.teacher_assignments (
    id, school_id, academic_year_id, academic_term_id, staff_id,
    grade_level_id, classroom_id, subject_id, assignment_type, starts_on,
    ends_on, status, notes, created_by
  ) values (
    new_id, selected_school_id, (payload->>'academic_year_id')::uuid,
    nullif(payload->>'academic_term_id', '')::uuid,
    (payload->>'staff_id')::uuid, (payload->>'grade_level_id')::uuid,
    target_classroom_id, null, 'homeroom_teacher',
    (payload->>'starts_on')::date, nullif(payload->>'ends_on', '')::date,
    'active', nullif(btrim(payload->>'notes'), ''), auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'teacher_assignment.homeroom_replaced',
    'teacher_assignment', new_id,
    jsonb_build_object('replaced_assignment_id', current_assignment_id)
  );
  return new_id;
end;
$$;

insert into public.permissions (key, description)
values
  ('subjects.view', 'عرض المواد الدراسية'),
  ('subjects.create', 'إنشاء المواد الدراسية'),
  ('subjects.update', 'تعديل المواد الدراسية'),
  ('subjects.archive', 'أرشفة المواد الدراسية'),
  ('teacher_assignments.view', 'عرض تكليفات المعلمين'),
  ('teacher_assignments.create', 'إنشاء تكليفات المعلمين'),
  ('teacher_assignments.update', 'تعديل تكليفات المعلمين'),
  ('teacher_assignments.archive', 'أرشفة تكليفات المعلمين')
on conflict (key) do update set description = excluded.description;

alter table public.subjects enable row level security;
alter table public.teacher_assignments enable row level security;

create policy subjects_select_authorized on public.subjects
for select to authenticated
using (
  private.has_school_permission(school_id, 'subjects.view')
  or (
    private.is_active_school_member(school_id)
    and exists (
      select 1
      from public.teacher_assignments as assignment
      join public.staff on public.staff.school_id = assignment.school_id
        and public.staff.id = assignment.staff_id
      where assignment.school_id = subjects.school_id
        and assignment.subject_id = subjects.id
        and assignment.archived_at is null
        and public.staff.profile_id = (select auth.uid())
    )
  )
);

create policy teacher_assignments_select_authorized
on public.teacher_assignments
for select to authenticated
using (
  private.has_school_permission(school_id, 'teacher_assignments.view')
  or (
    private.is_active_school_member(school_id)
    and exists (
      select 1 from public.staff
      where public.staff.school_id = teacher_assignments.school_id
        and public.staff.id = teacher_assignments.staff_id
        and public.staff.profile_id = (select auth.uid())
    )
  )
);

create policy staff_select_self_assignment on public.staff
for select to authenticated
using (
  profile_id = (select auth.uid())
  and private.is_active_school_member(school_id)
);
create policy classrooms_select_own_assignment on public.classrooms
for select to authenticated
using (
  private.is_active_school_member(school_id)
  and exists (
    select 1 from public.teacher_assignments
    join public.staff on public.staff.school_id = teacher_assignments.school_id
      and public.staff.id = teacher_assignments.staff_id
    where teacher_assignments.school_id = classrooms.school_id
      and teacher_assignments.classroom_id = classrooms.id
      and teacher_assignments.archived_at is null
      and public.staff.profile_id = (select auth.uid())
  )
);
create policy grades_select_own_assignment on public.grade_levels
for select to authenticated
using (
  private.is_active_school_member(school_id)
  and exists (
    select 1 from public.teacher_assignments
    join public.staff on public.staff.school_id = teacher_assignments.school_id
      and public.staff.id = teacher_assignments.staff_id
    where teacher_assignments.school_id = grade_levels.school_id
      and teacher_assignments.grade_level_id = grade_levels.id
      and teacher_assignments.archived_at is null
      and public.staff.profile_id = (select auth.uid())
  )
);
create policy years_select_own_assignment on public.academic_years
for select to authenticated
using (
  private.is_active_school_member(school_id)
  and exists (
    select 1 from public.teacher_assignments
    join public.staff on public.staff.school_id = teacher_assignments.school_id
      and public.staff.id = teacher_assignments.staff_id
    where teacher_assignments.school_id = academic_years.school_id
      and teacher_assignments.academic_year_id = academic_years.id
      and teacher_assignments.archived_at is null
      and public.staff.profile_id = (select auth.uid())
  )
);
create policy terms_select_own_assignment on public.academic_terms
for select to authenticated
using (
  private.is_active_school_member(school_id)
  and exists (
    select 1 from public.teacher_assignments
    join public.staff on public.staff.school_id = teacher_assignments.school_id
      and public.staff.id = teacher_assignments.staff_id
    where teacher_assignments.school_id = academic_terms.school_id
      and teacher_assignments.academic_term_id = academic_terms.id
      and teacher_assignments.archived_at is null
      and public.staff.profile_id = (select auth.uid())
  )
);

revoke all on table public.subjects, public.teacher_assignments
from public, anon, authenticated;
grant select on table public.subjects, public.teacher_assignments
to authenticated;

revoke all on function private.validate_teacher_assignment() from public;
revoke all on function public.save_subject(uuid, jsonb) from public, anon;
revoke all on function public.archive_subject(uuid) from public, anon;
revoke all on function public.save_teacher_assignment(uuid, jsonb)
  from public, anon;
revoke all on function public.archive_teacher_assignment(uuid)
  from public, anon;
revoke all on function public.replace_homeroom_assignment(uuid, jsonb)
  from public, anon;

grant execute on function public.save_subject(uuid, jsonb) to authenticated;
grant execute on function public.archive_subject(uuid) to authenticated;
grant execute on function public.save_teacher_assignment(uuid, jsonb)
  to authenticated;
grant execute on function public.archive_teacher_assignment(uuid)
  to authenticated;
grant execute on function public.replace_homeroom_assignment(uuid, jsonb)
  to authenticated;

commit;
