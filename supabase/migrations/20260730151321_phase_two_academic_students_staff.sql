begin;

alter table public.permissions drop constraint permissions_key_check;
alter table public.permissions add constraint permissions_key_check
  check (key ~ '^[a-z][a-z0-9_-]*\.[a-z][a-z0-9-]*$');

create type public.academic_year_status as enum (
  'planned', 'active', 'completed', 'archived'
);
create type public.academic_term_status as enum (
  'planned', 'active', 'completed', 'archived'
);
create type public.classroom_status as enum ('active', 'inactive', 'archived');
create type public.student_status as enum (
  'active', 'transferred', 'withdrawn', 'graduated', 'suspended', 'archived'
);
create type public.guardian_status as enum ('active', 'inactive', 'archived');
create type public.guardian_relationship as enum (
  'father', 'mother', 'brother', 'sister', 'grandfather', 'grandmother',
  'uncle', 'aunt', 'legal_guardian', 'other'
);
create type public.enrollment_status as enum (
  'active', 'transferred', 'withdrawn', 'completed', 'cancelled'
);
create type public.staff_type as enum (
  'teacher', 'administrator', 'counselor', 'safety_officer',
  'assets_officer', 'support', 'other'
);
create type public.staff_status as enum (
  'active', 'on_leave', 'inactive', 'terminated', 'archived'
);
create type public.person_gender as enum ('male', 'female');

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  start_date date not null,
  end_date date not null,
  status public.academic_year_status not null default 'planned',
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id, name),
  unique (school_id, id),
  check (end_date > start_date),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  ),
  check (not is_current or (status = 'active' and archived_at is null))
);

create unique index academic_years_one_current_idx
  on public.academic_years (school_id)
  where is_current and archived_at is null;

create table public.academic_terms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  academic_year_id uuid not null,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  sequence smallint not null check (sequence between 1 and 12),
  start_date date not null,
  end_date date not null,
  status public.academic_term_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, academic_year_id)
    references public.academic_years(school_id, id) on delete restrict,
  unique (school_id, academic_year_id, sequence),
  unique (school_id, academic_year_id, name),
  unique (school_id, id),
  check (end_date >= start_date),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  )
);

create table public.education_stages (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,15}$'),
  sequence smallint not null check (sequence between 1 and 20),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id, code),
  unique (school_id, sequence),
  unique (school_id, id)
);

create table public.grade_levels (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  education_stage_id uuid not null,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,15}$'),
  sequence smallint not null check (sequence between 1 and 20),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, education_stage_id)
    references public.education_stages(school_id, id) on delete restrict,
  unique (school_id, code),
  unique (school_id, education_stage_id, sequence),
  unique (school_id, id)
);

create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  academic_year_id uuid not null,
  grade_level_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'),
  capacity smallint not null check (capacity between 1 and 80),
  status public.classroom_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, academic_year_id)
    references public.academic_years(school_id, id) on delete restrict,
  foreign key (school_id, grade_level_id)
    references public.grade_levels(school_id, id) on delete restrict,
  unique (school_id, academic_year_id, code),
  unique (school_id, id),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  )
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  student_number text not null
    check (char_length(btrim(student_number)) between 2 and 32),
  first_name text not null check (char_length(btrim(first_name)) between 2 and 60),
  middle_name text check (
    middle_name is null or char_length(btrim(middle_name)) between 2 and 60
  ),
  last_name text not null check (char_length(btrim(last_name)) between 2 and 60),
  full_name text not null check (char_length(btrim(full_name)) between 4 and 182),
  gender public.person_gender not null,
  date_of_birth date,
  nationality text check (
    nationality is null or char_length(btrim(nationality)) between 2 and 60
  ),
  status public.student_status not null default 'active',
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id, student_number),
  unique (school_id, id),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  )
);

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  full_name text not null check (char_length(btrim(full_name)) between 4 and 160),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  alternate_phone text check (
    alternate_phone is null or alternate_phone ~ '^\+[1-9][0-9]{7,14}$'
  ),
  email text check (
    email is null or (
      char_length(email) <= 254
      and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    )
  ),
  occupation text check (
    occupation is null or char_length(btrim(occupation)) between 2 and 100
  ),
  status public.guardian_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id, id),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  )
);

create table public.student_guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  student_id uuid not null,
  guardian_id uuid not null,
  relationship public.guardian_relationship not null,
  is_primary boolean not null default false,
  can_receive_notifications boolean not null default true,
  can_pick_up_student boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, student_id)
    references public.students(school_id, id) on delete restrict,
  foreign key (school_id, guardian_id)
    references public.guardians(school_id, id) on delete restrict,
  unique (school_id, student_id, guardian_id, relationship),
  unique (school_id, id),
  check (not is_primary or archived_at is null)
);

create unique index student_guardians_one_primary_idx
  on public.student_guardians (school_id, student_id)
  where is_primary and archived_at is null;

create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  student_id uuid not null,
  academic_year_id uuid not null,
  grade_level_id uuid not null,
  classroom_id uuid not null,
  status public.enrollment_status not null default 'active',
  enrolled_at date not null default current_date,
  effective_from date not null default current_date,
  effective_to date,
  transfer_reason text check (
    transfer_reason is null or char_length(btrim(transfer_reason)) between 3 and 300
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, student_id)
    references public.students(school_id, id) on delete restrict,
  foreign key (school_id, academic_year_id)
    references public.academic_years(school_id, id) on delete restrict,
  foreign key (school_id, grade_level_id)
    references public.grade_levels(school_id, id) on delete restrict,
  foreign key (school_id, classroom_id)
    references public.classrooms(school_id, id) on delete restrict,
  unique (school_id, id),
  check (effective_to is null or effective_to >= effective_from),
  check (
    (status = 'active' and effective_to is null and archived_at is null)
    or status <> 'active'
  )
);

create unique index student_enrollments_one_active_year_idx
  on public.student_enrollments (school_id, student_id, academic_year_id)
  where status = 'active' and archived_at is null;

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  employee_number text not null
    check (char_length(btrim(employee_number)) between 2 and 32),
  profile_id uuid references public.profiles(id) on delete restrict,
  first_name text not null check (char_length(btrim(first_name)) between 2 and 60),
  middle_name text check (
    middle_name is null or char_length(btrim(middle_name)) between 2 and 60
  ),
  last_name text not null check (char_length(btrim(last_name)) between 2 and 60),
  full_name text not null check (char_length(btrim(full_name)) between 4 and 182),
  staff_type public.staff_type not null,
  job_title text not null check (char_length(btrim(job_title)) between 2 and 100),
  specialization text check (
    specialization is null or char_length(btrim(specialization)) between 2 and 100
  ),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text check (
    email is null or (
      char_length(email) <= 254
      and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    )
  ),
  hire_date date,
  status public.staff_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id, employee_number),
  unique (school_id, profile_id),
  unique (school_id, id),
  check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  )
);

create index academic_terms_year_sequence_idx
  on public.academic_terms (school_id, academic_year_id, sequence);
create index stages_school_active_sequence_idx
  on public.education_stages (school_id, is_active, sequence);
create index grades_stage_sequence_idx
  on public.grade_levels (school_id, education_stage_id, sequence);
create index classrooms_filters_idx
  on public.classrooms (school_id, academic_year_id, grade_level_id, status);
create index students_list_idx
  on public.students (school_id, status, full_name, student_number);
create index guardians_list_idx
  on public.guardians (school_id, status, full_name, phone);
create index student_guardians_student_idx
  on public.student_guardians (school_id, student_id, archived_at);
create index student_guardians_guardian_idx
  on public.student_guardians (school_id, guardian_id, archived_at);
create index enrollments_student_history_idx
  on public.student_enrollments (school_id, student_id, effective_from desc);
create index enrollments_classroom_active_idx
  on public.student_enrollments (school_id, classroom_id, status)
  where archived_at is null;
create index staff_list_idx
  on public.staff (school_id, status, staff_type, full_name, employee_number);

create function private.current_active_school(target_user_id uuid default auth.uid())
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid;
begin
  select profile.active_school_id
  into selected_school_id
  from public.profiles as profile
  where profile.id = target_user_id;

  if target_user_id is null
    or selected_school_id is null
    or not private.is_active_school_member(selected_school_id, target_user_id)
  then
    raise exception 'active_school_required' using errcode = '42501';
  end if;

  return selected_school_id;
end;
$$;

create function private.require_school_permission(permission_key text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.current_active_school();
begin
  if not private.has_school_permission(selected_school_id, permission_key) then
    raise exception 'permission_denied' using errcode = '42501';
  end if;
  return selected_school_id;
end;
$$;

create function private.normalize_person_name()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.first_name := btrim(new.first_name);
  new.middle_name := nullif(btrim(new.middle_name), '');
  new.last_name := btrim(new.last_name);
  new.full_name := concat_ws(' ', new.first_name, new.middle_name, new.last_name);
  return new;
end;
$$;

create function private.normalize_contact()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.full_name is not null then
    new.full_name := btrim(new.full_name);
  end if;
  if new.email is not null then
    new.email := nullif(lower(btrim(new.email)), '');
  end if;
  return new;
end;
$$;

create function private.prevent_school_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.school_id <> old.school_id then
    raise exception 'school_id_immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_academic_term()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  year_start date;
  year_end date;
begin
  select start_date, end_date into year_start, year_end
  from public.academic_years
  where school_id = new.school_id and id = new.academic_year_id;

  if new.start_date < year_start or new.end_date > year_end then
    raise exception 'term_outside_academic_year' using errcode = '23514';
  end if;

  if exists (
    select 1 from public.academic_terms as term
    where term.school_id = new.school_id
      and term.academic_year_id = new.academic_year_id
      and term.id <> new.id
      and term.archived_at is null
      and daterange(term.start_date, term.end_date, '[]')
        && daterange(new.start_date, new.end_date, '[]')
  ) then
    raise exception 'academic_terms_overlap' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.protect_academic_year_dates()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.start_date, new.end_date) is distinct from (old.start_date, old.end_date)
    and exists (
      select 1 from public.student_enrollments
      where school_id = old.school_id and academic_year_id = old.id
    )
  then
    raise exception 'academic_year_dates_locked' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_enrollment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_classroom public.classrooms%rowtype;
  target_year public.academic_years%rowtype;
  target_student public.students%rowtype;
begin
  select * into target_classroom
  from public.classrooms
  where school_id = new.school_id and id = new.classroom_id;
  select * into target_year
  from public.academic_years
  where school_id = new.school_id and id = new.academic_year_id;
  select * into target_student
  from public.students
  where school_id = new.school_id and id = new.student_id;

  if target_classroom.id is null
    or target_classroom.academic_year_id <> new.academic_year_id
    or target_classroom.grade_level_id <> new.grade_level_id
  then
    raise exception 'enrollment_academic_mismatch' using errcode = '23514';
  end if;
  if target_classroom.status <> 'active' or target_classroom.archived_at is not null then
    raise exception 'classroom_unavailable' using errcode = '23514';
  end if;
  if target_year.status not in ('planned', 'active') or target_year.archived_at is not null then
    raise exception 'academic_year_unavailable' using errcode = '23514';
  end if;
  if new.effective_from < target_year.start_date
    or new.effective_from > target_year.end_date
  then
    raise exception 'enrollment_date_outside_academic_year'
      using errcode = '23514';
  end if;
  if target_student.status = 'archived' or target_student.archived_at is not null then
    raise exception 'student_archived' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_student_guardian()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_primary and not exists (
    select 1 from public.guardians
    where school_id = new.school_id
      and id = new.guardian_id
      and status = 'active'
      and archived_at is null
  ) then
    raise exception 'primary_guardian_unavailable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_staff_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.profile_id is not null and not exists (
    select 1 from public.school_members
    where school_id = new.school_id
      and user_id = new.profile_id
      and status = 'active'
  ) then
    raise exception 'staff_profile_membership_required' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger academic_years_updated_at
before update on public.academic_years
for each row execute function private.set_updated_at();
create trigger academic_terms_updated_at
before update on public.academic_terms
for each row execute function private.set_updated_at();
create trigger stages_updated_at
before update on public.education_stages
for each row execute function private.set_updated_at();
create trigger grades_updated_at
before update on public.grade_levels
for each row execute function private.set_updated_at();
create trigger classrooms_updated_at
before update on public.classrooms
for each row execute function private.set_updated_at();
create trigger students_updated_at
before update on public.students
for each row execute function private.set_updated_at();
create trigger guardians_updated_at
before update on public.guardians
for each row execute function private.set_updated_at();
create trigger enrollments_updated_at
before update on public.student_enrollments
for each row execute function private.set_updated_at();
create trigger staff_updated_at
before update on public.staff
for each row execute function private.set_updated_at();

create trigger students_normalize_name
before insert or update of first_name, middle_name, last_name on public.students
for each row execute function private.normalize_person_name();
create trigger staff_normalize_name
before insert or update of first_name, middle_name, last_name on public.staff
for each row execute function private.normalize_person_name();
create trigger guardians_normalize_contact
before insert or update of full_name, email on public.guardians
for each row execute function private.normalize_contact();
create trigger staff_normalize_contact
before insert or update of email on public.staff
for each row execute function private.normalize_contact();

create trigger academic_terms_validate
before insert or update on public.academic_terms
for each row execute function private.validate_academic_term();
create trigger academic_years_protect_dates
before update on public.academic_years
for each row execute function private.protect_academic_year_dates();
create trigger enrollments_validate
before insert or update of student_id, academic_year_id, grade_level_id,
  classroom_id, status, archived_at on public.student_enrollments
for each row execute function private.validate_enrollment();
create trigger student_guardians_validate
before insert or update of guardian_id, is_primary, archived_at
on public.student_guardians
for each row execute function private.validate_student_guardian();
create trigger staff_profile_validate
before insert or update of profile_id on public.staff
for each row execute function private.validate_staff_profile();

create trigger academic_years_school_immutable before update on public.academic_years
for each row execute function private.prevent_school_change();
create trigger academic_terms_school_immutable before update on public.academic_terms
for each row execute function private.prevent_school_change();
create trigger stages_school_immutable before update on public.education_stages
for each row execute function private.prevent_school_change();
create trigger grades_school_immutable before update on public.grade_levels
for each row execute function private.prevent_school_change();
create trigger classrooms_school_immutable before update on public.classrooms
for each row execute function private.prevent_school_change();
create trigger students_school_immutable before update on public.students
for each row execute function private.prevent_school_change();
create trigger guardians_school_immutable before update on public.guardians
for each row execute function private.prevent_school_change();
create trigger student_guardians_school_immutable before update on public.student_guardians
for each row execute function private.prevent_school_change();
create trigger enrollments_school_immutable before update on public.student_enrollments
for each row execute function private.prevent_school_change();
create trigger staff_school_immutable before update on public.staff
for each row execute function private.prevent_school_change();

create function private.write_audit(
  target_school_id uuid,
  action_key text,
  target_entity_type text,
  target_entity_id uuid,
  target_metadata jsonb default '{}'::jsonb
)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.audit_logs (
    school_id, actor_user_id, action, entity_type, entity_id, metadata
  )
  values (
    target_school_id, auth.uid(), action_key, target_entity_type,
    target_entity_id, target_metadata
  );
$$;

create function public.save_academic_entity(
  entity_kind text,
  entity_id uuid,
  payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  permission_key text := case when entity_id is null
    then 'academic_structure.create' else 'academic_structure.update' end;
  selected_school_id uuid := private.require_school_permission(permission_key);
  saved_id uuid := coalesce(entity_id, gen_random_uuid());
  action_suffix text := case when entity_id is null then 'created' else 'updated' end;
begin
  if jsonb_typeof(payload) <> 'object' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  case entity_kind
    when 'year' then
      if entity_id is null then
        insert into public.academic_years (
          id, school_id, name, start_date, end_date, status, is_current, created_by
        ) values (
          saved_id, selected_school_id, btrim(payload->>'name'),
          (payload->>'start_date')::date, (payload->>'end_date')::date,
          (payload->>'status')::public.academic_year_status,
          coalesce((payload->>'is_current')::boolean, false), auth.uid()
        );
      else
        update public.academic_years set
          name = btrim(payload->>'name'),
          start_date = (payload->>'start_date')::date,
          end_date = (payload->>'end_date')::date,
          status = (payload->>'status')::public.academic_year_status,
          is_current = coalesce((payload->>'is_current')::boolean, false)
        where id = entity_id and school_id = selected_school_id
          and archived_at is null;
      end if;
    when 'term' then
      if entity_id is null then
        insert into public.academic_terms (
          id, school_id, academic_year_id, name, sequence, start_date,
          end_date, status, created_by
        ) values (
          saved_id, selected_school_id, (payload->>'academic_year_id')::uuid,
          btrim(payload->>'name'), (payload->>'sequence')::smallint,
          (payload->>'start_date')::date, (payload->>'end_date')::date,
          (payload->>'status')::public.academic_term_status, auth.uid()
        );
      else
        update public.academic_terms set
          academic_year_id = (payload->>'academic_year_id')::uuid,
          name = btrim(payload->>'name'),
          sequence = (payload->>'sequence')::smallint,
          start_date = (payload->>'start_date')::date,
          end_date = (payload->>'end_date')::date,
          status = (payload->>'status')::public.academic_term_status
        where id = entity_id and school_id = selected_school_id
          and archived_at is null;
      end if;
    when 'stage' then
      if entity_id is null then
        insert into public.education_stages (
          id, school_id, name, code, sequence, is_active, created_by
        ) values (
          saved_id, selected_school_id, btrim(payload->>'name'),
          upper(btrim(payload->>'code')), (payload->>'sequence')::smallint,
          coalesce((payload->>'is_active')::boolean, true), auth.uid()
        );
      else
        update public.education_stages set
          name = btrim(payload->>'name'), code = upper(btrim(payload->>'code')),
          sequence = (payload->>'sequence')::smallint,
          is_active = coalesce((payload->>'is_active')::boolean, true)
        where id = entity_id and school_id = selected_school_id
          and archived_at is null;
      end if;
    when 'grade' then
      if entity_id is null then
        insert into public.grade_levels (
          id, school_id, education_stage_id, name, code, sequence,
          is_active, created_by
        ) values (
          saved_id, selected_school_id, (payload->>'education_stage_id')::uuid,
          btrim(payload->>'name'), upper(btrim(payload->>'code')),
          (payload->>'sequence')::smallint,
          coalesce((payload->>'is_active')::boolean, true), auth.uid()
        );
      else
        update public.grade_levels set
          education_stage_id = (payload->>'education_stage_id')::uuid,
          name = btrim(payload->>'name'), code = upper(btrim(payload->>'code')),
          sequence = (payload->>'sequence')::smallint,
          is_active = coalesce((payload->>'is_active')::boolean, true)
        where id = entity_id and school_id = selected_school_id
          and archived_at is null;
      end if;
    when 'classroom' then
      if entity_id is null then
        insert into public.classrooms (
          id, school_id, academic_year_id, grade_level_id, name, code,
          capacity, status, created_by
        ) values (
          saved_id, selected_school_id, (payload->>'academic_year_id')::uuid,
          (payload->>'grade_level_id')::uuid, btrim(payload->>'name'),
          upper(btrim(payload->>'code')), (payload->>'capacity')::smallint,
          (payload->>'status')::public.classroom_status, auth.uid()
        );
      else
        update public.classrooms set
          academic_year_id = (payload->>'academic_year_id')::uuid,
          grade_level_id = (payload->>'grade_level_id')::uuid,
          name = btrim(payload->>'name'), code = upper(btrim(payload->>'code')),
          capacity = (payload->>'capacity')::smallint,
          status = (payload->>'status')::public.classroom_status
        where id = entity_id and school_id = selected_school_id
          and archived_at is null;
      end if;
    else
      raise exception 'unsupported_entity_kind' using errcode = '22023';
  end case;

  if entity_id is not null and not found then
    raise exception 'entity_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id,
    'academic.' || entity_kind || '.' || action_suffix,
    entity_kind,
    saved_id
  );
  return saved_id;
end;
$$;

create function public.archive_academic_entity(entity_kind text, entity_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('academic_structure.archive');
begin
  case entity_kind
    when 'year' then
      update public.academic_years set
        status = 'archived', is_current = false,
        archived_at = now(), archived_by = auth.uid()
      where id = entity_id and school_id = selected_school_id
        and archived_at is null
        and not exists (
          select 1 from public.student_enrollments
          where school_id = selected_school_id
            and academic_year_id = entity_id and status = 'active'
        );
    when 'term' then
      update public.academic_terms set
        status = 'archived', archived_at = now(), archived_by = auth.uid()
      where id = entity_id and school_id = selected_school_id
        and archived_at is null;
    when 'stage' then
      update public.education_stages set
        is_active = false, archived_at = now(), archived_by = auth.uid()
      where id = entity_id and school_id = selected_school_id
        and archived_at is null
        and not exists (
          select 1 from public.grade_levels
          where school_id = selected_school_id
            and education_stage_id = entity_id and archived_at is null
        );
    when 'grade' then
      update public.grade_levels set
        is_active = false, archived_at = now(), archived_by = auth.uid()
      where id = entity_id and school_id = selected_school_id
        and archived_at is null
        and not exists (
          select 1 from public.classrooms
          where school_id = selected_school_id
            and grade_level_id = entity_id and archived_at is null
        );
    when 'classroom' then
      update public.classrooms set
        status = 'archived', archived_at = now(), archived_by = auth.uid()
      where id = entity_id and school_id = selected_school_id
        and archived_at is null
        and not exists (
          select 1 from public.student_enrollments
          where school_id = selected_school_id
            and classroom_id = entity_id and status = 'active'
        );
    else
      raise exception 'unsupported_entity_kind' using errcode = '22023';
  end case;

  if not found then
    raise exception 'entity_not_archivable' using errcode = '23514';
  end if;
  perform private.write_audit(
    selected_school_id, 'academic.' || entity_kind || '.archived',
    entity_kind, entity_id
  );
end;
$$;

create function private.assert_classroom_capacity(
  target_school_id uuid,
  target_classroom_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed_capacity integer;
  occupied integer;
begin
  select capacity into allowed_capacity
  from public.classrooms
  where school_id = target_school_id and id = target_classroom_id
  for update;
  select count(*) into occupied
  from public.student_enrollments
  where school_id = target_school_id
    and classroom_id = target_classroom_id
    and status = 'active' and archived_at is null;
  if allowed_capacity is null or occupied >= allowed_capacity then
    raise exception 'classroom_capacity_reached' using errcode = '23514';
  end if;
end;
$$;

create function public.create_student_bundle(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('students.create');
  new_student_id uuid := gen_random_uuid();
  selected_guardian_id uuid;
  guardian_mode text := payload#>>'{guardian,mode}';
begin
  if jsonb_typeof(payload) <> 'object' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  perform private.assert_classroom_capacity(
    selected_school_id, (payload#>>'{enrollment,classroom_id}')::uuid
  );

  insert into public.students (
    id, school_id, student_number, first_name, middle_name, last_name,
    full_name, gender, date_of_birth, nationality, status, notes, created_by
  ) values (
    new_student_id, selected_school_id, btrim(payload->>'student_number'),
    btrim(payload->>'first_name'), nullif(btrim(payload->>'middle_name'), ''),
    btrim(payload->>'last_name'), 'pending',
    (payload->>'gender')::public.person_gender,
    nullif(payload->>'date_of_birth', '')::date,
    nullif(btrim(payload->>'nationality'), ''),
    coalesce((payload->>'status')::public.student_status, 'active'),
    nullif(btrim(payload->>'notes'), ''), auth.uid()
  );

  if not private.has_school_permission(selected_school_id, 'guardians.create') then
    raise exception 'guardian_permission_required' using errcode = '42501';
  end if;

  if guardian_mode = 'existing' then
    selected_guardian_id := (payload#>>'{guardian,id}')::uuid;
    if not exists (
      select 1 from public.guardians
      where school_id = selected_school_id and id = selected_guardian_id
        and status = 'active' and archived_at is null
    ) then
      raise exception 'guardian_not_found' using errcode = 'P0002';
    end if;
  elsif guardian_mode = 'new' then
    selected_guardian_id := gen_random_uuid();
    insert into public.guardians (
      id, school_id, full_name, phone, email, status, created_by
    ) values (
      selected_guardian_id, selected_school_id,
      btrim(payload#>>'{guardian,full_name}'),
      payload#>>'{guardian,phone}',
      nullif(btrim(payload#>>'{guardian,email}'), ''),
      'active', auth.uid()
    );
    perform private.write_audit(
      selected_school_id, 'guardian.created', 'guardian', selected_guardian_id
    );
  else
    raise exception 'guardian_required' using errcode = '22023';
  end if;

  insert into public.student_guardians (
    school_id, student_id, guardian_id, relationship, is_primary,
    can_receive_notifications, can_pick_up_student, created_by
  ) values (
    selected_school_id, new_student_id, selected_guardian_id,
    (payload#>>'{guardian,relationship}')::public.guardian_relationship,
    true,
    coalesce((payload#>>'{guardian,can_receive_notifications}')::boolean, true),
    coalesce((payload#>>'{guardian,can_pick_up_student}')::boolean, false),
    auth.uid()
  );

  insert into public.student_enrollments (
    school_id, student_id, academic_year_id, grade_level_id, classroom_id,
    status, enrolled_at, effective_from, created_by
  ) values (
    selected_school_id, new_student_id,
    (payload#>>'{enrollment,academic_year_id}')::uuid,
    (payload#>>'{enrollment,grade_level_id}')::uuid,
    (payload#>>'{enrollment,classroom_id}')::uuid,
    'active',
    coalesce(nullif(payload#>>'{enrollment,enrolled_at}', '')::date, current_date),
    coalesce(nullif(payload#>>'{enrollment,effective_from}', '')::date, current_date),
    auth.uid()
  );

  perform private.write_audit(
    selected_school_id, 'student.created', 'student', new_student_id
  );
  return new_student_id;
end;
$$;

create function public.update_student_record(student_id uuid, payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('students.update');
begin
  update public.students set
    student_number = btrim(payload->>'student_number'),
    first_name = btrim(payload->>'first_name'),
    middle_name = nullif(btrim(payload->>'middle_name'), ''),
    last_name = btrim(payload->>'last_name'),
    gender = (payload->>'gender')::public.person_gender,
    date_of_birth = nullif(payload->>'date_of_birth', '')::date,
    nationality = nullif(btrim(payload->>'nationality'), ''),
    status = (payload->>'status')::public.student_status,
    notes = nullif(btrim(payload->>'notes'), '')
  where id = update_student_record.student_id and school_id = selected_school_id
    and archived_at is null;
  if not found then
    raise exception 'student_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'student.updated', 'student',
    update_student_record.student_id
  );
end;
$$;

create function public.transfer_student(
  student_id uuid,
  academic_year_id uuid,
  grade_level_id uuid,
  classroom_id uuid,
  effective_from date,
  transfer_reason text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('students.update');
  current_enrollment public.student_enrollments%rowtype;
  new_enrollment_id uuid := gen_random_uuid();
begin
  if effective_from is null or char_length(btrim(transfer_reason)) < 3 then
    raise exception 'transfer_details_required' using errcode = '22023';
  end if;
  perform private.assert_classroom_capacity(
    selected_school_id, transfer_student.classroom_id
  );
  select * into current_enrollment
  from public.student_enrollments as enrollment
  where enrollment.school_id = selected_school_id
    and enrollment.student_id = transfer_student.student_id
    and enrollment.status = 'active'
    and enrollment.archived_at is null
  order by enrollment.effective_from desc
  limit 1 for update;
  if current_enrollment.id is null then
    raise exception 'active_enrollment_not_found' using errcode = 'P0002';
  end if;
  if current_enrollment.classroom_id = transfer_student.classroom_id then
    raise exception 'same_classroom_transfer' using errcode = '23514';
  end if;
  if effective_from <= current_enrollment.effective_from then
    raise exception 'invalid_transfer_date' using errcode = '23514';
  end if;

  update public.student_enrollments set
    status = 'transferred',
    effective_to = transfer_student.effective_from - 1,
    transfer_reason = btrim(transfer_student.transfer_reason)
  where id = current_enrollment.id;

  insert into public.student_enrollments (
    id, school_id, student_id, academic_year_id, grade_level_id, classroom_id,
    status, enrolled_at, effective_from, transfer_reason, created_by
  ) values (
    new_enrollment_id, selected_school_id, transfer_student.student_id,
    transfer_student.academic_year_id, transfer_student.grade_level_id,
    transfer_student.classroom_id, 'active', transfer_student.effective_from,
    transfer_student.effective_from, btrim(transfer_student.transfer_reason),
    auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'student.transferred', 'student',
    transfer_student.student_id,
    jsonb_build_object(
      'from_enrollment_id', current_enrollment.id,
      'to_enrollment_id', new_enrollment_id
    )
  );
  return new_enrollment_id;
end;
$$;

create function public.archive_student_record(student_id uuid, reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('students.archive');
begin
  if reason is null or char_length(btrim(reason)) < 3 then
    raise exception 'archive_reason_required' using errcode = '22023';
  end if;
  update public.student_enrollments as enrollment set
    status = 'cancelled', effective_to = greatest(effective_from, current_date),
    transfer_reason = btrim(reason), archived_at = now(), archived_by = auth.uid()
  where enrollment.school_id = selected_school_id
    and enrollment.student_id = archive_student_record.student_id
    and enrollment.status = 'active' and enrollment.archived_at is null;
  update public.students set
    status = 'archived', archived_at = now(), archived_by = auth.uid()
  where id = archive_student_record.student_id
    and school_id = selected_school_id
    and archived_at is null;
  if not found then
    raise exception 'student_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'student.archived', 'student',
    archive_student_record.student_id,
    jsonb_build_object('reason', left(btrim(reason), 80))
  );
end;
$$;

create function public.save_guardian_record(guardian_id uuid, payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  permission_key text := case when guardian_id is null
    then 'guardians.create' else 'guardians.update' end;
  selected_school_id uuid := private.require_school_permission(permission_key);
  saved_id uuid := coalesce(guardian_id, gen_random_uuid());
begin
  if guardian_id is null then
    insert into public.guardians (
      id, school_id, full_name, phone, alternate_phone, email, occupation,
      status, created_by
    ) values (
      saved_id, selected_school_id, btrim(payload->>'full_name'),
      payload->>'phone', nullif(payload->>'alternate_phone', ''),
      nullif(payload->>'email', ''), nullif(btrim(payload->>'occupation'), ''),
      coalesce((payload->>'status')::public.guardian_status, 'active'), auth.uid()
    );
  else
    update public.guardians set
      full_name = btrim(payload->>'full_name'), phone = payload->>'phone',
      alternate_phone = nullif(payload->>'alternate_phone', ''),
      email = nullif(payload->>'email', ''),
      occupation = nullif(btrim(payload->>'occupation'), ''),
      status = (payload->>'status')::public.guardian_status
    where id = guardian_id and school_id = selected_school_id
      and archived_at is null;
    if not found then
      raise exception 'guardian_not_found' using errcode = 'P0002';
    end if;
  end if;
  perform private.write_audit(
    selected_school_id,
    case when guardian_id is null then 'guardian.created' else 'guardian.updated' end,
    'guardian', saved_id
  );
  return saved_id;
end;
$$;

create function public.link_guardian_to_student(
  student_id uuid,
  guardian_id uuid,
  relationship public.guardian_relationship,
  make_primary boolean,
  can_receive_notifications boolean,
  can_pick_up_student boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('guardians.update');
  link_id uuid := gen_random_uuid();
begin
  if not private.has_school_permission(selected_school_id, 'students.update') then
    raise exception 'permission_denied' using errcode = '42501';
  end if;
  if make_primary then
    update public.student_guardians as link set is_primary = false
    where link.school_id = selected_school_id
      and link.student_id = link_guardian_to_student.student_id
      and link.is_primary and link.archived_at is null;
  end if;
  insert into public.student_guardians (
    id, school_id, student_id, guardian_id, relationship, is_primary,
    can_receive_notifications, can_pick_up_student, created_by
  ) values (
    link_id, selected_school_id, student_id, guardian_id, relationship,
    make_primary, can_receive_notifications, can_pick_up_student, auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'guardian.linked', 'student_guardian', link_id
  );
  return link_id;
end;
$$;

create function public.set_primary_guardian(student_id uuid, guardian_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('guardians.update');
begin
  perform 1 from public.students as student
  where student.school_id = selected_school_id
    and student.id = set_primary_guardian.student_id
  for update;
  update public.student_guardians as link set is_primary = false
  where link.school_id = selected_school_id
    and link.student_id = set_primary_guardian.student_id
    and link.is_primary and link.archived_at is null;
  update public.student_guardians as link set is_primary = true
  where link.school_id = selected_school_id
    and link.student_id = set_primary_guardian.student_id
    and link.guardian_id = set_primary_guardian.guardian_id
    and link.archived_at is null;
  if not found then
    raise exception 'guardian_link_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'guardian.primary.changed', 'student',
    set_primary_guardian.student_id,
    jsonb_build_object('guardian_id', set_primary_guardian.guardian_id)
  );
end;
$$;

create function public.archive_guardian_record(guardian_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('guardians.archive');
begin
  if exists (
    select 1 from public.student_guardians as link
    where link.school_id = selected_school_id
      and link.guardian_id = archive_guardian_record.guardian_id
      and link.is_primary and link.archived_at is null
  ) then
    raise exception 'primary_guardian_cannot_archive' using errcode = '23514';
  end if;
  update public.guardians set
    status = 'archived', archived_at = now(), archived_by = auth.uid()
  where id = archive_guardian_record.guardian_id
    and school_id = selected_school_id
    and archived_at is null;
  if not found then
    raise exception 'guardian_not_found' using errcode = 'P0002';
  end if;
  update public.student_guardians as link set
    archived_at = now(), archived_by = auth.uid(), is_primary = false
  where link.school_id = selected_school_id
    and link.guardian_id = archive_guardian_record.guardian_id
    and link.archived_at is null;
  perform private.write_audit(
    selected_school_id, 'guardian.archived', 'guardian',
    archive_guardian_record.guardian_id
  );
end;
$$;

create function public.save_staff_record(staff_id uuid, payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  permission_key text := case when staff_id is null
    then 'staff.create' else 'staff.update' end;
  selected_school_id uuid := private.require_school_permission(permission_key);
  saved_id uuid := coalesce(staff_id, gen_random_uuid());
begin
  if staff_id is null then
    insert into public.staff (
      id, school_id, employee_number, profile_id, first_name, middle_name,
      last_name, full_name, staff_type, job_title, specialization, phone,
      email, hire_date, status, created_by
    ) values (
      saved_id, selected_school_id, btrim(payload->>'employee_number'),
      nullif(payload->>'profile_id', '')::uuid, btrim(payload->>'first_name'),
      nullif(btrim(payload->>'middle_name'), ''), btrim(payload->>'last_name'),
      'pending', (payload->>'staff_type')::public.staff_type,
      btrim(payload->>'job_title'), nullif(btrim(payload->>'specialization'), ''),
      nullif(payload->>'phone', ''), nullif(payload->>'email', ''),
      nullif(payload->>'hire_date', '')::date,
      coalesce((payload->>'status')::public.staff_status, 'active'), auth.uid()
    );
  else
    update public.staff set
      employee_number = btrim(payload->>'employee_number'),
      profile_id = nullif(payload->>'profile_id', '')::uuid,
      first_name = btrim(payload->>'first_name'),
      middle_name = nullif(btrim(payload->>'middle_name'), ''),
      last_name = btrim(payload->>'last_name'),
      staff_type = (payload->>'staff_type')::public.staff_type,
      job_title = btrim(payload->>'job_title'),
      specialization = nullif(btrim(payload->>'specialization'), ''),
      phone = nullif(payload->>'phone', ''), email = nullif(payload->>'email', ''),
      hire_date = nullif(payload->>'hire_date', '')::date,
      status = (payload->>'status')::public.staff_status
    where id = staff_id and school_id = selected_school_id
      and archived_at is null;
    if not found then
      raise exception 'staff_not_found' using errcode = 'P0002';
    end if;
  end if;
  perform private.write_audit(
    selected_school_id,
    case when staff_id is null then 'staff.created' else 'staff.updated' end,
    'staff', saved_id,
    jsonb_build_object('profile_linked', payload->>'profile_id' is not null)
  );
  return saved_id;
end;
$$;

create function public.archive_staff_record(staff_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('staff.archive');
begin
  update public.staff set
    status = 'archived', archived_at = now(), archived_by = auth.uid()
  where id = archive_staff_record.staff_id and school_id = selected_school_id
    and archived_at is null;
  if not found then
    raise exception 'staff_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'staff.archived', 'staff',
    archive_staff_record.staff_id
  );
end;
$$;

insert into public.permissions (key, description)
values
  ('academic_structure.view', 'عرض الهيكل الأكاديمي'),
  ('academic_structure.create', 'إنشاء عناصر الهيكل الأكاديمي'),
  ('academic_structure.update', 'تعديل عناصر الهيكل الأكاديمي'),
  ('academic_structure.archive', 'أرشفة عناصر الهيكل الأكاديمي'),
  ('students.view', 'عرض الطلاب وتسجيلاتهم'),
  ('students.create', 'إنشاء الطلاب وتسجيلاتهم'),
  ('students.update', 'تعديل الطلاب ونقلهم'),
  ('students.archive', 'أرشفة الطلاب'),
  ('students.export', 'تصدير بيانات الطلاب'),
  ('guardians.view', 'عرض أولياء الأمور وبيانات الاتصال'),
  ('guardians.create', 'إنشاء أولياء الأمور'),
  ('guardians.update', 'تعديل وربط أولياء الأمور'),
  ('guardians.archive', 'أرشفة أولياء الأمور'),
  ('staff.view', 'عرض المعلمين والموظفين'),
  ('staff.create', 'إنشاء المعلمين والموظفين'),
  ('staff.update', 'تعديل المعلمين والموظفين'),
  ('staff.archive', 'أرشفة المعلمين والموظفين'),
  ('staff.export', 'تصدير بيانات المعلمين والموظفين')
on conflict (key) do update set description = excluded.description;

alter table public.academic_years enable row level security;
alter table public.academic_terms enable row level security;
alter table public.education_stages enable row level security;
alter table public.grade_levels enable row level security;
alter table public.classrooms enable row level security;
alter table public.students enable row level security;
alter table public.guardians enable row level security;
alter table public.student_guardians enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.staff enable row level security;

create policy academic_years_select_authorized on public.academic_years
for select to authenticated
using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
);
create policy academic_terms_select_authorized on public.academic_terms
for select to authenticated
using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
);
create policy stages_select_authorized on public.education_stages
for select to authenticated
using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
);
create policy grades_select_authorized on public.grade_levels
for select to authenticated
using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
);
create policy classrooms_select_authorized on public.classrooms
for select to authenticated
using (
  private.has_school_permission(school_id, 'academic_structure.view')
  or private.has_school_permission(school_id, 'students.view')
);
create policy students_select_authorized on public.students
for select to authenticated
using (private.has_school_permission(school_id, 'students.view'));
create policy guardians_select_authorized on public.guardians
for select to authenticated
using (private.has_school_permission(school_id, 'guardians.view'));
create policy student_guardians_select_authorized on public.student_guardians
for select to authenticated
using (
  private.has_school_permission(school_id, 'students.view')
  or private.has_school_permission(school_id, 'guardians.view')
);
create policy enrollments_select_authorized on public.student_enrollments
for select to authenticated
using (
  private.has_school_permission(school_id, 'students.view')
  or private.has_school_permission(school_id, 'academic_structure.view')
);
create policy staff_select_authorized on public.staff
for select to authenticated
using (private.has_school_permission(school_id, 'staff.view'));

revoke all on table
  public.academic_years, public.academic_terms, public.education_stages,
  public.grade_levels, public.classrooms, public.students, public.guardians,
  public.student_guardians, public.student_enrollments, public.staff
from public, anon, authenticated;
grant select on table
  public.academic_years, public.academic_terms, public.education_stages,
  public.grade_levels, public.classrooms, public.students, public.guardians,
  public.student_guardians, public.student_enrollments, public.staff
to authenticated;

revoke all on function private.current_active_school(uuid) from public;
revoke all on function private.require_school_permission(text) from public;
revoke all on function private.write_audit(uuid, text, text, uuid, jsonb) from public;
revoke all on function private.assert_classroom_capacity(uuid, uuid) from public;
revoke all on function public.save_academic_entity(text, uuid, jsonb) from public, anon;
revoke all on function public.archive_academic_entity(text, uuid) from public, anon;
revoke all on function public.create_student_bundle(jsonb) from public, anon;
revoke all on function public.update_student_record(uuid, jsonb) from public, anon;
revoke all on function public.transfer_student(uuid, uuid, uuid, uuid, date, text)
  from public, anon;
revoke all on function public.archive_student_record(uuid, text) from public, anon;
revoke all on function public.save_guardian_record(uuid, jsonb) from public, anon;
revoke all on function public.link_guardian_to_student(
  uuid, uuid, public.guardian_relationship, boolean, boolean, boolean
) from public, anon;
revoke all on function public.set_primary_guardian(uuid, uuid) from public, anon;
revoke all on function public.archive_guardian_record(uuid) from public, anon;
revoke all on function public.save_staff_record(uuid, jsonb) from public, anon;
revoke all on function public.archive_staff_record(uuid) from public, anon;

grant usage on schema private to authenticated;
grant execute on function private.current_active_school(uuid) to authenticated;
grant execute on function private.require_school_permission(text) to authenticated;
grant execute on function public.save_academic_entity(text, uuid, jsonb) to authenticated;
grant execute on function public.archive_academic_entity(text, uuid) to authenticated;
grant execute on function public.create_student_bundle(jsonb) to authenticated;
grant execute on function public.update_student_record(uuid, jsonb) to authenticated;
grant execute on function public.transfer_student(uuid, uuid, uuid, uuid, date, text)
  to authenticated;
grant execute on function public.archive_student_record(uuid, text) to authenticated;
grant execute on function public.save_guardian_record(uuid, jsonb) to authenticated;
grant execute on function public.link_guardian_to_student(
  uuid, uuid, public.guardian_relationship, boolean, boolean, boolean
) to authenticated;
grant execute on function public.set_primary_guardian(uuid, uuid) to authenticated;
grant execute on function public.archive_guardian_record(uuid) to authenticated;
grant execute on function public.save_staff_record(uuid, jsonb) to authenticated;
grant execute on function public.archive_staff_record(uuid) to authenticated;

commit;
