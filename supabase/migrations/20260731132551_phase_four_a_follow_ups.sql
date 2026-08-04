begin;

create type public.follow_up_target_type as enum ('student', 'staff');
create type public.follow_up_category_scope as enum ('student', 'staff', 'both');
create type public.follow_up_category_status as enum ('active', 'inactive');
create type public.follow_up_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.follow_up_status as enum (
  'new', 'in_progress', 'waiting', 'completed', 'cancelled'
);
create type public.follow_up_visibility as enum ('standard', 'restricted');
create type public.follow_up_assignment_role as enum (
  'owner', 'collaborator', 'reviewer'
);
create type public.follow_up_comment_type as enum ('update', 'note', 'decision');
create type public.follow_up_event_type as enum (
  'created', 'details_updated', 'visibility_updated', 'schedule_updated',
  'owner_changed', 'assignee_added', 'assignee_removed', 'archived'
);

create table public.follow_up_categories (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  name text not null check (
    char_length(btrim(name)) between 2 and 80 and name !~ '[<>]'
  ),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'),
  target_scope public.follow_up_category_scope not null,
  description text check (
    description is null
    or (char_length(btrim(description)) between 3 and 500 and description !~ '[<>]')
  ),
  status public.follow_up_category_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id, id),
  unique (school_id, code),
  check (
    (archived_at is null and archived_by is null)
    or (archived_at is not null and archived_by is not null and status = 'inactive')
  )
);

create unique index follow_up_categories_school_name_idx
  on public.follow_up_categories (school_id, lower(name));
create index follow_up_categories_active_scope_idx
  on public.follow_up_categories (school_id, target_scope, name)
  where archived_at is null and status = 'active';

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  reference_number text not null check (
    reference_number ~ '^FU-[A-F0-9]{12}$'
  ),
  target_type public.follow_up_target_type not null,
  student_id uuid,
  staff_id uuid,
  category_id uuid not null,
  title text not null check (
    char_length(btrim(title)) between 3 and 160 and title !~ '[<>]'
  ),
  summary text not null check (
    char_length(btrim(summary)) between 3 and 1000 and summary !~ '[<>]'
  ),
  priority public.follow_up_priority not null default 'medium',
  status public.follow_up_status not null default 'new',
  visibility public.follow_up_visibility not null default 'standard',
  due_at timestamptz,
  next_action_at timestamptz,
  completed_at timestamptz,
  completed_by uuid references auth.users(id) on delete restrict,
  completion_summary text check (
    completion_summary is null
    or (
      char_length(btrim(completion_summary)) between 5 and 1000
      and completion_summary !~ '[<>]'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz,
  archived_by uuid references auth.users(id) on delete restrict,
  version integer not null default 1 check (version > 0),
  foreign key (school_id, student_id)
    references public.students(school_id, id) on delete restrict,
  foreign key (school_id, staff_id)
    references public.staff(school_id, id) on delete restrict,
  foreign key (school_id, category_id)
    references public.follow_up_categories(school_id, id) on delete restrict,
  unique (school_id, id),
  unique (school_id, reference_number),
  check (
    (target_type = 'student' and student_id is not null and staff_id is null)
    or (target_type = 'staff' and staff_id is not null and student_id is null)
  ),
  check (
    (status = 'completed'
      and completed_at is not null
      and completed_by is not null
      and completion_summary is not null)
    or (status <> 'completed'
      and completed_at is null
      and completed_by is null
      and completion_summary is null)
  ),
  check (
    (archived_at is null and archived_by is null)
    or (archived_at is not null and archived_by is not null)
  )
);

create table public.follow_up_assignees (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  follow_up_id uuid not null,
  school_member_id uuid not null,
  assignment_role public.follow_up_assignment_role not null,
  assigned_at timestamptz not null default now(),
  assigned_by uuid not null references auth.users(id) on delete restrict,
  removed_at timestamptz,
  removed_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id, follow_up_id)
    references public.follow_ups(school_id, id) on delete restrict,
  foreign key (school_member_id, school_id)
    references public.school_members(id, school_id) on delete restrict,
  unique (school_id, id),
  check (
    (removed_at is null and removed_by is null)
    or (removed_at is not null and removed_by is not null)
  )
);

create unique index follow_up_assignees_one_owner_idx
  on public.follow_up_assignees (school_id, follow_up_id)
  where assignment_role = 'owner' and removed_at is null;
create unique index follow_up_assignees_one_active_member_role_idx
  on public.follow_up_assignees (
    school_id, follow_up_id, school_member_id, assignment_role
  ) where removed_at is null;

create table public.follow_up_comments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  follow_up_id uuid not null,
  comment_type public.follow_up_comment_type not null,
  body text not null check (
    char_length(btrim(body)) between 2 and 2000 and body !~ '[<>]'
  ),
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id, follow_up_id)
    references public.follow_ups(school_id, id) on delete restrict,
  unique (school_id, id)
);

create table public.follow_up_status_history (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  follow_up_id uuid not null,
  from_status public.follow_up_status,
  to_status public.follow_up_status not null,
  reason text check (
    reason is null
    or (char_length(btrim(reason)) between 3 and 500 and reason !~ '[<>]')
  ),
  outcome_summary text check (
    outcome_summary is null
    or (
      char_length(btrim(outcome_summary)) between 5 and 1000
      and outcome_summary !~ '[<>]'
    )
  ),
  changed_at timestamptz not null default now(),
  changed_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id, follow_up_id)
    references public.follow_ups(school_id, id) on delete restrict,
  unique (school_id, id),
  check (from_status is distinct from to_status),
  check (to_status <> 'cancelled' or reason is not null),
  check (
    from_status not in ('completed', 'cancelled')
    or to_status <> 'in_progress'
    or reason is not null
  ),
  check (to_status <> 'completed' or outcome_summary is not null)
);

create table public.follow_up_events (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  follow_up_id uuid not null,
  event_type public.follow_up_event_type not null,
  related_member_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id, follow_up_id)
    references public.follow_ups(school_id, id) on delete restrict,
  foreign key (related_member_id, school_id)
    references public.school_members(id, school_id) on delete restrict,
  unique (school_id, id)
);

create index follow_ups_list_idx
  on public.follow_ups (school_id, archived_at, status, updated_at desc, id);
create index follow_ups_student_history_idx
  on public.follow_ups (school_id, student_id, status, updated_at desc)
  where student_id is not null;
create index follow_ups_staff_history_idx
  on public.follow_ups (school_id, staff_id, status, updated_at desc)
  where staff_id is not null;
create index follow_ups_category_idx
  on public.follow_ups (school_id, category_id, status, updated_at desc);
create index follow_ups_priority_idx
  on public.follow_ups (school_id, priority, status, updated_at desc)
  where archived_at is null;
create index follow_ups_visibility_idx
  on public.follow_ups (school_id, visibility, updated_at desc)
  where archived_at is null;
create index follow_ups_due_idx
  on public.follow_ups (school_id, due_at, status)
  where archived_at is null and due_at is not null
    and status not in ('completed', 'cancelled');
create index follow_ups_next_action_idx
  on public.follow_ups (school_id, next_action_at, status)
  where archived_at is null and next_action_at is not null
    and status not in ('completed', 'cancelled');
create index follow_up_assignees_follow_up_idx
  on public.follow_up_assignees (school_id, follow_up_id, assignment_role)
  where removed_at is null;
create index follow_up_assignees_member_idx
  on public.follow_up_assignees (school_id, school_member_id, assigned_at desc)
  where removed_at is null;
create index follow_up_comments_timeline_idx
  on public.follow_up_comments (school_id, follow_up_id, created_at, id);
create index follow_up_status_history_timeline_idx
  on public.follow_up_status_history (school_id, follow_up_id, changed_at, id);
create index follow_up_events_timeline_idx
  on public.follow_up_events (school_id, follow_up_id, created_at, id);

create function private.follow_up_reference(target_school_id uuid)
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  candidate text;
begin
  loop
    candidate := 'FU-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
    exit when not exists (
      select 1 from public.follow_ups
      where school_id = target_school_id and reference_number = candidate
    );
  end loop;
  return candidate;
end;
$$;

create function private.assert_follow_up_payload_keys(
  payload jsonb,
  allowed_keys text[]
)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if jsonb_typeof(payload) <> 'object'
    or exists (
      select 1 from jsonb_object_keys(payload) as supplied(key)
      where not (supplied.key = any(allowed_keys))
    )
  then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
end;
$$;

create function private.validate_follow_up_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name := btrim(new.name);
  new.code := upper(btrim(new.code));
  new.description := nullif(btrim(new.description), '');
  if tg_op = 'UPDATE'
    and new.target_scope is distinct from old.target_scope
    and exists (
      select 1 from public.follow_ups
      where school_id = old.school_id and category_id = old.id
        and archived_at is null
    )
  then
    raise exception 'category_scope_in_use' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_follow_up()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  selected_scope public.follow_up_category_scope;
begin
  new.title := btrim(new.title);
  new.summary := btrim(new.summary);
  new.completion_summary := nullif(btrim(new.completion_summary), '');

  if tg_op = 'UPDATE' then
    if new.school_id is distinct from old.school_id
      or new.reference_number is distinct from old.reference_number
      or new.target_type is distinct from old.target_type
      or new.student_id is distinct from old.student_id
      or new.staff_id is distinct from old.staff_id
      or new.created_by is distinct from old.created_by
      or new.created_at is distinct from old.created_at
    then
      raise exception 'follow_up_identity_immutable' using errcode = '23514';
    end if;
    if new.status is distinct from old.status
      and current_setting('app.follow_up_transition', true) <> 'allowed'
    then
      raise exception 'follow_up_status_update_forbidden' using errcode = '42501';
    end if;
    if new.version <> old.version + 1 then
      raise exception 'follow_up_version_increment_required' using errcode = '40001';
    end if;
  end if;

  select target_scope into selected_scope
  from public.follow_up_categories
  where school_id = new.school_id and id = new.category_id
    and (
      (tg_op = 'UPDATE' and new.category_id = old.category_id)
      or (archived_at is null and status = 'active')
    );
  if selected_scope is null then
    raise exception 'follow_up_category_unavailable' using errcode = '23514';
  end if;
  if selected_scope <> 'both' and selected_scope::text <> new.target_type::text then
    raise exception 'follow_up_category_scope_mismatch' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.validate_follow_up_assignee()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.school_id is distinct from old.school_id
      or new.follow_up_id is distinct from old.follow_up_id
      or new.school_member_id is distinct from old.school_member_id
      or new.assignment_role is distinct from old.assignment_role
      or new.assigned_at is distinct from old.assigned_at
      or new.assigned_by is distinct from old.assigned_by
    then
      raise exception 'follow_up_assignment_immutable' using errcode = '23514';
    end if;
    if old.assignment_role = 'owner' and old.removed_at is null
      and new.removed_at is not null
      and current_setting('app.follow_up_owner_change', true) <> 'allowed'
    then
      raise exception 'follow_up_owner_required' using errcode = '23514';
    end if;
  end if;
  if new.removed_at is null and not exists (
    select 1 from public.school_members
    where id = new.school_member_id and school_id = new.school_id
      and status = 'active'
  ) then
    raise exception 'follow_up_assignee_inactive' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.prevent_follow_up_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'follow_up_records_cannot_be_deleted' using errcode = '42501';
end;
$$;

create function private.prevent_follow_up_append_only_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'follow_up_history_is_append_only' using errcode = '42501';
end;
$$;

create trigger follow_up_categories_updated_at
before update on public.follow_up_categories
for each row execute function private.set_updated_at();
create trigger follow_up_categories_validate
before insert or update on public.follow_up_categories
for each row execute function private.validate_follow_up_category();
create trigger follow_ups_updated_at
before update on public.follow_ups
for each row execute function private.set_updated_at();
create trigger follow_ups_validate
before insert or update on public.follow_ups
for each row execute function private.validate_follow_up();
create trigger follow_up_assignees_validate
before insert or update on public.follow_up_assignees
for each row execute function private.validate_follow_up_assignee();

create trigger follow_up_categories_school_immutable
before update on public.follow_up_categories
for each row execute function private.prevent_school_change();
create trigger follow_up_assignees_school_immutable
before update on public.follow_up_assignees
for each row execute function private.prevent_school_change();

create trigger follow_up_categories_no_delete
before delete on public.follow_up_categories
for each row execute function private.prevent_follow_up_delete();
create trigger follow_ups_no_delete
before delete on public.follow_ups
for each row execute function private.prevent_follow_up_delete();
create trigger follow_up_assignees_no_delete
before delete on public.follow_up_assignees
for each row execute function private.prevent_follow_up_delete();
create trigger follow_up_comments_append_only
before update or delete on public.follow_up_comments
for each row execute function private.prevent_follow_up_append_only_mutation();
create trigger follow_up_status_history_append_only
before update or delete on public.follow_up_status_history
for each row execute function private.prevent_follow_up_append_only_mutation();
create trigger follow_up_events_append_only
before update or delete on public.follow_up_events
for each row execute function private.prevent_follow_up_append_only_mutation();

create function private.can_view_follow_up(
  target_follow_up_id uuid,
  target_school_id uuid,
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
    from public.follow_ups as follow_up
    where follow_up.id = target_follow_up_id
      and follow_up.school_id = target_school_id
      and private.is_active_school_member(target_school_id, target_user_id)
      and private.has_school_permission(
        target_school_id, 'follow_ups.view', target_user_id
      )
      and (
        follow_up.visibility = 'standard'
        or private.has_school_permission(
          target_school_id, 'follow_ups.restricted-view', target_user_id
        )
      )
      and (
        private.has_school_permission(
          target_school_id, 'follow_ups.scope-school', target_user_id
        )
        or (
          follow_up.target_type = 'student'
          and private.has_school_permission(
            target_school_id, 'follow_ups.scope-students', target_user_id
          )
        )
        or exists (
          select 1
          from public.follow_up_assignees as assignee
          join public.school_members as member
            on member.id = assignee.school_member_id
            and member.school_id = assignee.school_id
          where assignee.school_id = follow_up.school_id
            and assignee.follow_up_id = follow_up.id
            and assignee.removed_at is null
            and member.user_id = target_user_id
            and member.status = 'active'
        )
      )
  );
$$;

create function private.can_manage_follow_up(
  target_follow_up_id uuid,
  target_school_id uuid,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_view_follow_up(
    target_follow_up_id, target_school_id, target_user_id
  ) and exists (
    select 1 from public.follow_ups as follow_up
    where follow_up.id = target_follow_up_id
      and follow_up.school_id = target_school_id
      and (
        private.has_school_permission(
          target_school_id, 'follow_ups.scope-school', target_user_id
        )
        or (
          follow_up.target_type = 'student'
          and private.has_school_permission(
            target_school_id, 'follow_ups.scope-students', target_user_id
          )
        )
        or exists (
          select 1
          from public.follow_up_assignees as assignee
          join public.school_members as member
            on member.id = assignee.school_member_id
            and member.school_id = assignee.school_id
          where assignee.school_id = follow_up.school_id
            and assignee.follow_up_id = follow_up.id
            and assignee.removed_at is null
            and assignee.assignment_role in ('owner', 'collaborator')
            and member.user_id = target_user_id
            and member.status = 'active'
        )
      )
      and (
        follow_up.visibility = 'standard'
        or private.has_school_permission(
          target_school_id, 'follow_ups.restricted-manage', target_user_id
        )
      )
  );
$$;

create function private.can_view_follow_up_member(
  target_member_id uuid,
  target_school_id uuid,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active_school_member(target_school_id, target_user_id)
    and (
      private.has_school_permission(
        target_school_id, 'follow_ups.assign', target_user_id
      )
      or exists (
        select 1
        from public.follow_up_assignees as assignee
        where assignee.school_id = target_school_id
          and assignee.school_member_id = target_member_id
          and assignee.removed_at is null
          and private.can_view_follow_up(
            assignee.follow_up_id, target_school_id, target_user_id
          )
      )
    );
$$;

create function private.can_view_follow_up_profile(
  target_profile_id uuid,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.school_members as member
    where member.user_id = target_profile_id
      and member.status = 'active'
      and private.can_view_follow_up_member(
        member.id, member.school_id, target_user_id
      )
  );
$$;

create function private.can_view_follow_up_target(
  target_kind public.follow_up_target_type,
  target_entity_id uuid,
  target_school_id uuid,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.follow_ups as follow_up
    where follow_up.school_id = target_school_id
      and (
        (target_kind = 'student'
          and follow_up.target_type = 'student'
          and follow_up.student_id = target_entity_id)
        or (target_kind = 'staff'
          and follow_up.target_type = 'staff'
          and follow_up.staff_id = target_entity_id)
      )
      and private.can_view_follow_up(
        follow_up.id, follow_up.school_id, target_user_id
      )
  );
$$;

create function private.assert_active_follow_up_member(
  target_school_id uuid,
  target_member_id uuid
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.school_members
    where id = target_member_id and school_id = target_school_id
      and status = 'active'
  ) then
    raise exception 'follow_up_assignee_inactive' using errcode = '23514';
  end if;
end;
$$;

create function public.save_follow_up_category(
  target_category_id uuid,
  payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_up_categories.manage');
  saved_id uuid := coalesce(target_category_id, gen_random_uuid());
begin
  perform private.assert_follow_up_payload_keys(
    payload,
    array['name', 'code', 'target_scope', 'description', 'status']
  );
  if target_category_id is null then
    insert into public.follow_up_categories (
      id, school_id, name, code, target_scope, description, status, created_by
    ) values (
      saved_id, selected_school_id, btrim(payload->>'name'),
      upper(btrim(payload->>'code')),
      (payload->>'target_scope')::public.follow_up_category_scope,
      nullif(btrim(payload->>'description'), ''),
      coalesce(
        (payload->>'status')::public.follow_up_category_status, 'active'
      ),
      auth.uid()
    );
    perform private.write_audit(
      selected_school_id, 'follow_up.category.created',
      'follow_up_category', saved_id,
      jsonb_build_object('target_scope', payload->>'target_scope')
    );
  else
    update public.follow_up_categories set
      name = btrim(payload->>'name'),
      code = upper(btrim(payload->>'code')),
      target_scope = (payload->>'target_scope')::public.follow_up_category_scope,
      description = nullif(btrim(payload->>'description'), ''),
      status = (payload->>'status')::public.follow_up_category_status
    where id = target_category_id and school_id = selected_school_id
      and archived_at is null;
    if not found then
      raise exception 'follow_up_category_not_found' using errcode = 'P0002';
    end if;
    perform private.write_audit(
      selected_school_id, 'follow_up.category.updated',
      'follow_up_category', saved_id,
      jsonb_build_object('target_scope', payload->>'target_scope')
    );
  end if;
  return saved_id;
end;
$$;

create function public.archive_follow_up_category(target_category_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_up_categories.manage');
begin
  update public.follow_up_categories set
    status = 'inactive', archived_at = now(), archived_by = auth.uid()
  where id = target_category_id and school_id = selected_school_id
    and archived_at is null;
  if not found then
    raise exception 'follow_up_category_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    selected_school_id, 'follow_up.category.archived',
    'follow_up_category', target_category_id
  );
end;
$$;

create function public.create_follow_up(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_ups.create');
  saved_id uuid := gen_random_uuid();
  target_kind public.follow_up_target_type;
  selected_visibility public.follow_up_visibility;
  owner_member_id uuid;
  collaborator_value text;
  initial_comment text;
begin
  perform private.assert_follow_up_payload_keys(
    payload,
    array[
      'target_type', 'student_id', 'staff_id', 'category_id', 'title',
      'summary', 'priority', 'visibility', 'owner_member_id',
      'collaborator_member_ids', 'due_at', 'next_action_at', 'initial_comment'
    ]
  );
  if not private.has_school_permission(
    selected_school_id, 'follow_ups.assign'
  ) then
    raise exception 'follow_up_assignment_permission_required'
      using errcode = '42501';
  end if;

  target_kind := (payload->>'target_type')::public.follow_up_target_type;
  selected_visibility := coalesce(
    (payload->>'visibility')::public.follow_up_visibility, 'standard'
  );
  owner_member_id := (payload->>'owner_member_id')::uuid;
  initial_comment := nullif(btrim(payload->>'initial_comment'), '');
  perform private.assert_active_follow_up_member(
    selected_school_id, owner_member_id
  );
  if selected_visibility = 'restricted'
    and not private.has_school_permission(
      selected_school_id, 'follow_ups.restricted-manage'
    )
  then
    raise exception 'follow_up_restricted_permission_required'
      using errcode = '42501';
  end if;
  if initial_comment is not null and not private.has_school_permission(
    selected_school_id, 'follow_up_comments.create'
  ) then
    raise exception 'follow_up_comment_permission_required'
      using errcode = '42501';
  end if;

  insert into public.follow_ups (
    id, school_id, reference_number, target_type, student_id, staff_id,
    category_id, title, summary, priority, visibility, due_at,
    next_action_at, created_by
  ) values (
    saved_id, selected_school_id,
    private.follow_up_reference(selected_school_id), target_kind,
    case when target_kind = 'student'
      then nullif(payload->>'student_id', '')::uuid else null end,
    case when target_kind = 'staff'
      then nullif(payload->>'staff_id', '')::uuid else null end,
    (payload->>'category_id')::uuid,
    btrim(payload->>'title'), btrim(payload->>'summary'),
    coalesce((payload->>'priority')::public.follow_up_priority, 'medium'),
    selected_visibility, nullif(payload->>'due_at', '')::timestamptz,
    nullif(payload->>'next_action_at', '')::timestamptz, auth.uid()
  );

  insert into public.follow_up_assignees (
    school_id, follow_up_id, school_member_id, assignment_role, assigned_by
  ) values (
    selected_school_id, saved_id, owner_member_id, 'owner', auth.uid()
  );
  insert into public.follow_up_events (
    school_id, follow_up_id, event_type, related_member_id, created_by
  ) values
    (selected_school_id, saved_id, 'created', null, auth.uid()),
    (selected_school_id, saved_id, 'assignee_added', owner_member_id, auth.uid());

  if payload ? 'collaborator_member_ids' then
    if jsonb_typeof(payload->'collaborator_member_ids') <> 'array' then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
    for collaborator_value in
      select distinct jsonb_array_elements_text(
        payload->'collaborator_member_ids'
      )
    loop
      if collaborator_value::uuid <> owner_member_id then
        perform private.assert_active_follow_up_member(
          selected_school_id, collaborator_value::uuid
        );
        insert into public.follow_up_assignees (
          school_id, follow_up_id, school_member_id,
          assignment_role, assigned_by
        ) values (
          selected_school_id, saved_id, collaborator_value::uuid,
          'collaborator', auth.uid()
        );
        insert into public.follow_up_events (
          school_id, follow_up_id, event_type, related_member_id, created_by
        ) values (
          selected_school_id, saved_id, 'assignee_added',
          collaborator_value::uuid, auth.uid()
        );
      end if;
    end loop;
  end if;

  insert into public.follow_up_status_history (
    school_id, follow_up_id, from_status, to_status, changed_by
  ) values (
    selected_school_id, saved_id, null, 'new', auth.uid()
  );
  if initial_comment is not null then
    insert into public.follow_up_comments (
      school_id, follow_up_id, comment_type, body, created_by
    ) values (
      selected_school_id, saved_id, 'update', initial_comment, auth.uid()
    );
  end if;
  perform private.write_audit(
    selected_school_id, 'follow_up.created', 'follow_up', saved_id,
    jsonb_build_object(
      'target_type', target_kind,
      'category_id', payload->>'category_id',
      'priority', coalesce(payload->>'priority', 'medium'),
      'visibility', selected_visibility,
      'owner_member_id', owner_member_id
    )
  );
  return saved_id;
end;
$$;

create function public.update_follow_up(
  target_follow_up_id uuid,
  expected_version integer,
  payload jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_ups.update');
  current_record public.follow_ups%rowtype;
  next_visibility public.follow_up_visibility;
begin
  perform private.assert_follow_up_payload_keys(
    payload,
    array[
      'category_id', 'title', 'summary', 'priority', 'visibility',
      'due_at', 'next_action_at'
    ]
  );
  if payload = '{}'::jsonb then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  select * into current_record from public.follow_ups
  where id = target_follow_up_id and school_id = selected_school_id
    and archived_at is null
  for update;
  if not found or not private.can_manage_follow_up(
    target_follow_up_id, selected_school_id
  ) then
    raise exception 'follow_up_not_found' using errcode = 'P0002';
  end if;
  if current_record.version <> expected_version then
    raise exception 'follow_up_version_conflict' using errcode = '40001';
  end if;
  next_visibility := case when payload ? 'visibility'
    then (payload->>'visibility')::public.follow_up_visibility
    else current_record.visibility end;
  if (current_record.visibility = 'restricted' or next_visibility = 'restricted')
    and not private.has_school_permission(
      selected_school_id, 'follow_ups.restricted-manage'
    )
  then
    raise exception 'follow_up_restricted_permission_required'
      using errcode = '42501';
  end if;

  update public.follow_ups set
    category_id = case when payload ? 'category_id'
      then (payload->>'category_id')::uuid else category_id end,
    title = case when payload ? 'title'
      then btrim(payload->>'title') else title end,
    summary = case when payload ? 'summary'
      then btrim(payload->>'summary') else summary end,
    priority = case when payload ? 'priority'
      then (payload->>'priority')::public.follow_up_priority else priority end,
    visibility = next_visibility,
    due_at = case when payload ? 'due_at'
      then nullif(payload->>'due_at', '')::timestamptz else due_at end,
    next_action_at = case when payload ? 'next_action_at'
      then nullif(payload->>'next_action_at', '')::timestamptz
      else next_action_at end,
    version = version + 1
  where id = target_follow_up_id and school_id = selected_school_id;

  insert into public.follow_up_events (
    school_id, follow_up_id, event_type, created_by
  ) values (
    selected_school_id, target_follow_up_id, 'details_updated', auth.uid()
  );
  if payload ? 'due_at' or payload ? 'next_action_at' then
    insert into public.follow_up_events (
      school_id, follow_up_id, event_type, created_by
    ) values (
      selected_school_id, target_follow_up_id, 'schedule_updated', auth.uid()
    );
  end if;
  if next_visibility is distinct from current_record.visibility then
    insert into public.follow_up_events (
      school_id, follow_up_id, event_type, created_by
    ) values (
      selected_school_id, target_follow_up_id,
      'visibility_updated', auth.uid()
    );
  end if;
  perform private.write_audit(
    selected_school_id, 'follow_up.updated', 'follow_up', target_follow_up_id,
    jsonb_build_object(
      'old_category_id', current_record.category_id,
      'new_category_id', case when payload ? 'category_id'
        then payload->>'category_id' else current_record.category_id::text end,
      'old_priority', current_record.priority,
      'new_priority', case when payload ? 'priority'
        then payload->>'priority' else current_record.priority::text end,
      'old_visibility', current_record.visibility,
      'new_visibility', next_visibility
    )
  );
  return expected_version + 1;
end;
$$;

create function public.change_follow_up_owner(
  target_follow_up_id uuid,
  expected_version integer,
  target_member_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_ups.assign');
  current_record public.follow_ups%rowtype;
  old_member_id uuid;
begin
  select * into current_record from public.follow_ups
  where id = target_follow_up_id and school_id = selected_school_id
    and archived_at is null
  for update;
  if not found or not private.can_manage_follow_up(
    target_follow_up_id, selected_school_id
  ) then
    raise exception 'follow_up_not_found' using errcode = 'P0002';
  end if;
  if current_record.version <> expected_version then
    raise exception 'follow_up_version_conflict' using errcode = '40001';
  end if;
  perform private.assert_active_follow_up_member(
    selected_school_id, target_member_id
  );
  select school_member_id into old_member_id
  from public.follow_up_assignees
  where school_id = selected_school_id and follow_up_id = target_follow_up_id
    and assignment_role = 'owner' and removed_at is null
  for update;
  if old_member_id is null then
    raise exception 'follow_up_owner_required' using errcode = '23514';
  end if;
  if old_member_id = target_member_id then
    raise exception 'follow_up_owner_unchanged' using errcode = '22023';
  end if;

  perform set_config('app.follow_up_owner_change', 'allowed', true);
  update public.follow_up_assignees set
    removed_at = now(), removed_by = auth.uid()
  where school_id = selected_school_id and follow_up_id = target_follow_up_id
    and assignment_role = 'owner' and removed_at is null;
  insert into public.follow_up_assignees (
    school_id, follow_up_id, school_member_id, assignment_role, assigned_by
  ) values (
    selected_school_id, target_follow_up_id, target_member_id,
    'owner', auth.uid()
  );
  perform set_config('app.follow_up_owner_change', 'denied', true);
  update public.follow_ups set version = version + 1
  where school_id = selected_school_id and id = target_follow_up_id;
  insert into public.follow_up_events (
    school_id, follow_up_id, event_type, related_member_id, created_by
  ) values (
    selected_school_id, target_follow_up_id,
    'owner_changed', target_member_id, auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'follow_up.owner.changed',
    'follow_up', target_follow_up_id,
    jsonb_build_object(
      'old_member_id', old_member_id,
      'new_member_id', target_member_id
    )
  );
  return expected_version + 1;
end;
$$;

create function public.update_follow_up_assignee(
  target_follow_up_id uuid,
  expected_version integer,
  target_member_id uuid,
  target_role public.follow_up_assignment_role,
  target_action text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_ups.assign');
  current_record public.follow_ups%rowtype;
begin
  if target_role not in ('collaborator', 'reviewer')
    or target_action not in ('add', 'remove')
  then
    raise exception 'invalid_follow_up_assignment' using errcode = '22023';
  end if;
  select * into current_record from public.follow_ups
  where id = target_follow_up_id and school_id = selected_school_id
    and archived_at is null
  for update;
  if not found or not private.can_manage_follow_up(
    target_follow_up_id, selected_school_id
  ) then
    raise exception 'follow_up_not_found' using errcode = 'P0002';
  end if;
  if current_record.version <> expected_version then
    raise exception 'follow_up_version_conflict' using errcode = '40001';
  end if;

  if target_action = 'add' then
    perform private.assert_active_follow_up_member(
      selected_school_id, target_member_id
    );
    insert into public.follow_up_assignees (
      school_id, follow_up_id, school_member_id, assignment_role, assigned_by
    ) values (
      selected_school_id, target_follow_up_id, target_member_id,
      target_role, auth.uid()
    );
    insert into public.follow_up_events (
      school_id, follow_up_id, event_type, related_member_id, created_by
    ) values (
      selected_school_id, target_follow_up_id,
      'assignee_added', target_member_id, auth.uid()
    );
  else
    update public.follow_up_assignees set
      removed_at = now(), removed_by = auth.uid()
    where school_id = selected_school_id
      and follow_up_id = target_follow_up_id
      and school_member_id = target_member_id
      and assignment_role = target_role
      and removed_at is null;
    if not found then
      raise exception 'follow_up_assignee_not_found' using errcode = 'P0002';
    end if;
    insert into public.follow_up_events (
      school_id, follow_up_id, event_type, related_member_id, created_by
    ) values (
      selected_school_id, target_follow_up_id,
      'assignee_removed', target_member_id, auth.uid()
    );
  end if;
  update public.follow_ups set version = version + 1
  where school_id = selected_school_id and id = target_follow_up_id;
  perform private.write_audit(
    selected_school_id,
    case when target_action = 'add'
      then 'follow_up.assignee.added' else 'follow_up.assignee.removed' end,
    'follow_up', target_follow_up_id,
    jsonb_build_object(
      'member_id', target_member_id,
      'assignment_role', target_role
    )
  );
  return expected_version + 1;
end;
$$;

create function public.add_follow_up_comment(
  target_follow_up_id uuid,
  target_comment_type public.follow_up_comment_type,
  comment_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_up_comments.create');
  saved_id uuid := gen_random_uuid();
begin
  if not private.has_school_permission(
    selected_school_id, 'follow_up_comments.view'
  ) or not private.can_view_follow_up(
    target_follow_up_id, selected_school_id
  ) or not exists (
    select 1 from public.follow_ups
    where id = target_follow_up_id and school_id = selected_school_id
      and archived_at is null
  ) then
    raise exception 'follow_up_not_found' using errcode = 'P0002';
  end if;
  insert into public.follow_up_comments (
    id, school_id, follow_up_id, comment_type, body, created_by
  ) values (
    saved_id, selected_school_id, target_follow_up_id,
    target_comment_type, btrim(comment_body), auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'follow_up.comment.added',
    'follow_up', target_follow_up_id,
    jsonb_build_object('comment_id', saved_id, 'comment_type', target_comment_type)
  );
  return saved_id;
end;
$$;

create function private.transition_follow_up(
  target_follow_up_id uuid,
  expected_version integer,
  target_status public.follow_up_status,
  transition_reason text,
  outcome_summary text,
  required_permission text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission(required_permission);
  current_record public.follow_ups%rowtype;
  allowed_transition boolean := false;
  normalized_reason text := nullif(btrim(transition_reason), '');
  normalized_outcome text := nullif(btrim(outcome_summary), '');
begin
  select * into current_record from public.follow_ups
  where id = target_follow_up_id and school_id = selected_school_id
    and archived_at is null
  for update;
  if not found or not private.can_manage_follow_up(
    target_follow_up_id, selected_school_id
  ) then
    raise exception 'follow_up_not_found' using errcode = 'P0002';
  end if;
  if current_record.version <> expected_version then
    raise exception 'follow_up_version_conflict' using errcode = '40001';
  end if;
  allowed_transition :=
    (current_record.status = 'new' and target_status in ('in_progress', 'cancelled'))
    or (current_record.status = 'in_progress'
      and target_status in ('waiting', 'completed', 'cancelled'))
    or (current_record.status = 'waiting'
      and target_status in ('in_progress', 'completed', 'cancelled'))
    or (current_record.status in ('completed', 'cancelled')
      and target_status = 'in_progress'
      and required_permission = 'follow_ups.reopen');
  if not allowed_transition then
    raise exception 'follow_up_transition_invalid' using errcode = '23514';
  end if;
  if target_status = 'completed' and (
    normalized_outcome is null
    or char_length(normalized_outcome) not between 5 and 1000
  ) then
    raise exception 'follow_up_completion_summary_required'
      using errcode = '22023';
  end if;
  if (target_status = 'cancelled'
      or current_record.status in ('completed', 'cancelled'))
    and (
      normalized_reason is null
      or char_length(normalized_reason) not between 3 and 500
    )
  then
    raise exception 'follow_up_transition_reason_required'
      using errcode = '22023';
  end if;

  perform set_config('app.follow_up_transition', 'allowed', true);
  update public.follow_ups set
    status = target_status,
    completed_at = case when target_status = 'completed' then now() else null end,
    completed_by = case when target_status = 'completed' then auth.uid() else null end,
    completion_summary = case when target_status = 'completed'
      then normalized_outcome else null end,
    next_action_at = case when target_status in ('completed', 'cancelled')
      then null else next_action_at end,
    version = version + 1
  where id = target_follow_up_id and school_id = selected_school_id;
  perform set_config('app.follow_up_transition', 'denied', true);
  insert into public.follow_up_status_history (
    school_id, follow_up_id, from_status, to_status, reason,
    outcome_summary, changed_by
  ) values (
    selected_school_id, target_follow_up_id, current_record.status,
    target_status, normalized_reason, normalized_outcome, auth.uid()
  );
  perform private.write_audit(
    selected_school_id,
    case
      when target_status = 'completed' then 'follow_up.completed'
      when target_status = 'cancelled' then 'follow_up.cancelled'
      when current_record.status in ('completed', 'cancelled')
        then 'follow_up.reopened'
      else 'follow_up.status.changed'
    end,
    'follow_up', target_follow_up_id,
    jsonb_build_object(
      'from_status', current_record.status,
      'to_status', target_status
    )
  );
  return expected_version + 1;
end;
$$;

create function public.start_follow_up(
  target_follow_up_id uuid,
  expected_version integer,
  transition_reason text default null
)
returns integer
language sql
security definer
set search_path = ''
as $$
  select private.transition_follow_up(
    target_follow_up_id, expected_version, 'in_progress',
    transition_reason, null, 'follow_ups.change-status'
  );
$$;

create function public.wait_follow_up(
  target_follow_up_id uuid,
  expected_version integer,
  transition_reason text default null
)
returns integer
language sql
security definer
set search_path = ''
as $$
  select private.transition_follow_up(
    target_follow_up_id, expected_version, 'waiting',
    transition_reason, null, 'follow_ups.change-status'
  );
$$;

create function public.complete_follow_up(
  target_follow_up_id uuid,
  expected_version integer,
  outcome_summary text
)
returns integer
language sql
security definer
set search_path = ''
as $$
  select private.transition_follow_up(
    target_follow_up_id, expected_version, 'completed',
    null, outcome_summary, 'follow_ups.complete'
  );
$$;

create function public.cancel_follow_up(
  target_follow_up_id uuid,
  expected_version integer,
  transition_reason text
)
returns integer
language sql
security definer
set search_path = ''
as $$
  select private.transition_follow_up(
    target_follow_up_id, expected_version, 'cancelled',
    transition_reason, null, 'follow_ups.change-status'
  );
$$;

create function public.reopen_follow_up(
  target_follow_up_id uuid,
  expected_version integer,
  transition_reason text
)
returns integer
language sql
security definer
set search_path = ''
as $$
  select private.transition_follow_up(
    target_follow_up_id, expected_version, 'in_progress',
    transition_reason, null, 'follow_ups.reopen'
  );
$$;

create function public.archive_follow_up(
  target_follow_up_id uuid,
  expected_version integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('follow_ups.archive');
  current_record public.follow_ups%rowtype;
begin
  select * into current_record from public.follow_ups
  where id = target_follow_up_id and school_id = selected_school_id
    and archived_at is null
  for update;
  if not found or not private.can_manage_follow_up(
    target_follow_up_id, selected_school_id
  ) then
    raise exception 'follow_up_not_found' using errcode = 'P0002';
  end if;
  if current_record.version <> expected_version then
    raise exception 'follow_up_version_conflict' using errcode = '40001';
  end if;
  if current_record.status not in ('completed', 'cancelled') then
    raise exception 'follow_up_archive_requires_terminal_status'
      using errcode = '23514';
  end if;
  update public.follow_ups set
    archived_at = now(), archived_by = auth.uid(), version = version + 1
  where id = target_follow_up_id and school_id = selected_school_id;
  insert into public.follow_up_events (
    school_id, follow_up_id, event_type, created_by
  ) values (
    selected_school_id, target_follow_up_id, 'archived', auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'follow_up.archived',
    'follow_up', target_follow_up_id
  );
  return expected_version + 1;
end;
$$;

insert into public.permissions (key, description)
values
  ('follow_ups.view', 'عرض المتابعات المسموح بها'),
  ('follow_ups.create', 'إنشاء متابعة لطالب أو موظف'),
  ('follow_ups.update', 'تعديل بيانات المتابعة ومواعيدها'),
  ('follow_ups.assign', 'تعيين مسؤولي المتابعة والمتعاونين'),
  ('follow_ups.change-status', 'بدء المتابعة وانتظارها وإلغاؤها'),
  ('follow_ups.complete', 'إكمال المتابعة بنتيجة موثقة'),
  ('follow_ups.reopen', 'إعادة فتح متابعة مكتملة أو ملغاة'),
  ('follow_ups.archive', 'أرشفة المتابعة دون حذف'),
  ('follow_ups.restricted-view', 'عرض المتابعات المقيدة'),
  ('follow_ups.restricted-manage', 'إنشاء وإدارة المتابعات المقيدة'),
  ('follow_ups.scope-school', 'عرض نطاق المتابعات المدرسي العام'),
  ('follow_ups.scope-students', 'عرض نطاق متابعات الطلاب الوظيفي'),
  ('follow_up_comments.view', 'عرض تعليقات المتابعات المسموح بها'),
  ('follow_up_comments.create', 'إضافة تعليق زمني إلى متابعة'),
  ('follow_up_categories.view', 'عرض تصنيفات المتابعات'),
  ('follow_up_categories.manage', 'إدارة تصنيفات المتابعات وأرشفتها')
on conflict (key) do update set description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key = 'school-admin'
  and (
    permission.key like 'follow_ups.%'
    or permission.key like 'follow_up_comments.%'
    or permission.key like 'follow_up_categories.%'
  )
on conflict (role_id, permission_id) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key = 'school-deputy'
  and permission.key in (
    'follow_ups.view', 'follow_ups.create', 'follow_ups.update',
    'follow_ups.assign', 'follow_ups.change-status', 'follow_ups.complete',
    'follow_ups.reopen', 'follow_ups.archive', 'follow_ups.scope-school',
    'follow_up_comments.view', 'follow_up_comments.create',
    'follow_up_categories.view'
  )
on conflict (role_id, permission_id) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key in ('student-counselor', 'counselor')
  and permission.key in (
    'follow_ups.view', 'follow_ups.create', 'follow_ups.update',
    'follow_ups.assign', 'follow_ups.change-status', 'follow_ups.complete',
    'follow_ups.reopen', 'follow_ups.scope-students',
    'follow_up_comments.view', 'follow_up_comments.create',
    'follow_up_categories.view'
  )
on conflict (role_id, permission_id) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key = 'administrative-staff'
  and permission.key in (
    'follow_ups.view', 'follow_ups.create', 'follow_ups.update',
    'follow_ups.assign', 'follow_ups.change-status', 'follow_ups.complete',
    'follow_ups.scope-school', 'follow_up_comments.view',
    'follow_up_comments.create', 'follow_up_categories.view'
  )
on conflict (role_id, permission_id) do nothing;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles as role
cross join public.permissions as permission
where role.key = 'teacher'
  and permission.key in (
    'follow_ups.view', 'follow_up_comments.view', 'follow_up_comments.create',
    'follow_up_categories.view'
  )
on conflict (role_id, permission_id) do nothing;

alter table public.follow_up_categories enable row level security;
alter table public.follow_ups enable row level security;
alter table public.follow_up_assignees enable row level security;
alter table public.follow_up_comments enable row level security;
alter table public.follow_up_status_history enable row level security;
alter table public.follow_up_events enable row level security;

create policy follow_up_categories_select_authorized
on public.follow_up_categories for select to authenticated
using (
  private.has_school_permission(school_id, 'follow_up_categories.view')
  or private.has_school_permission(school_id, 'follow_ups.create')
);

create policy follow_ups_select_authorized
on public.follow_ups for select to authenticated
using (private.can_view_follow_up(id, school_id));

create policy follow_up_assignees_select_authorized
on public.follow_up_assignees for select to authenticated
using (private.can_view_follow_up(follow_up_id, school_id));

create policy follow_up_comments_select_authorized
on public.follow_up_comments for select to authenticated
using (
  private.has_school_permission(school_id, 'follow_up_comments.view')
  and private.can_view_follow_up(follow_up_id, school_id)
);

create policy follow_up_status_history_select_authorized
on public.follow_up_status_history for select to authenticated
using (private.can_view_follow_up(follow_up_id, school_id));

create policy follow_up_events_select_authorized
on public.follow_up_events for select to authenticated
using (private.can_view_follow_up(follow_up_id, school_id));

create policy school_members_select_follow_up_authorized
on public.school_members for select to authenticated
using (private.can_view_follow_up_member(id, school_id));

create policy profiles_select_follow_up_authorized
on public.profiles for select to authenticated
using (private.can_view_follow_up_profile(id));

create policy students_select_follow_up_authorized
on public.students for select to authenticated
using (private.can_view_follow_up_target('student', id, school_id));

create policy staff_select_follow_up_authorized
on public.staff for select to authenticated
using (private.can_view_follow_up_target('staff', id, school_id));

revoke all on table
  public.follow_up_categories, public.follow_ups, public.follow_up_assignees,
  public.follow_up_comments, public.follow_up_status_history,
  public.follow_up_events
from public, anon, authenticated;
grant select on table
  public.follow_up_categories, public.follow_ups, public.follow_up_assignees,
  public.follow_up_comments, public.follow_up_status_history,
  public.follow_up_events
to authenticated;

revoke all on function private.follow_up_reference(uuid) from public;
revoke all on function private.assert_follow_up_payload_keys(jsonb, text[]) from public;
revoke all on function private.validate_follow_up_category() from public;
revoke all on function private.validate_follow_up() from public;
revoke all on function private.validate_follow_up_assignee() from public;
revoke all on function private.prevent_follow_up_delete() from public;
revoke all on function private.prevent_follow_up_append_only_mutation() from public;
revoke all on function private.can_view_follow_up(uuid, uuid, uuid)
  from public, anon;
revoke all on function private.can_manage_follow_up(uuid, uuid, uuid)
  from public, anon;
revoke all on function private.can_view_follow_up_member(uuid, uuid, uuid)
  from public, anon;
revoke all on function private.can_view_follow_up_profile(uuid, uuid)
  from public, anon;
revoke all on function private.can_view_follow_up_target(
  public.follow_up_target_type, uuid, uuid, uuid
) from public, anon;
revoke all on function private.assert_active_follow_up_member(uuid, uuid)
  from public, anon, authenticated;
revoke all on function private.transition_follow_up(
  uuid, integer, public.follow_up_status, text, text, text
) from public, anon, authenticated;

revoke all on function public.save_follow_up_category(uuid, jsonb)
  from public, anon;
revoke all on function public.archive_follow_up_category(uuid)
  from public, anon;
revoke all on function public.create_follow_up(jsonb) from public, anon;
revoke all on function public.update_follow_up(uuid, integer, jsonb)
  from public, anon;
revoke all on function public.change_follow_up_owner(uuid, integer, uuid)
  from public, anon;
revoke all on function public.update_follow_up_assignee(
  uuid, integer, uuid, public.follow_up_assignment_role, text
) from public, anon;
revoke all on function public.add_follow_up_comment(
  uuid, public.follow_up_comment_type, text
) from public, anon;
revoke all on function public.start_follow_up(uuid, integer, text)
  from public, anon;
revoke all on function public.wait_follow_up(uuid, integer, text)
  from public, anon;
revoke all on function public.complete_follow_up(uuid, integer, text)
  from public, anon;
revoke all on function public.cancel_follow_up(uuid, integer, text)
  from public, anon;
revoke all on function public.reopen_follow_up(uuid, integer, text)
  from public, anon;
revoke all on function public.archive_follow_up(uuid, integer)
  from public, anon;

grant execute on function private.can_view_follow_up(uuid, uuid, uuid)
  to authenticated;
grant execute on function private.can_manage_follow_up(uuid, uuid, uuid)
  to authenticated;
grant execute on function private.can_view_follow_up_member(uuid, uuid, uuid)
  to authenticated;
grant execute on function private.can_view_follow_up_profile(uuid, uuid)
  to authenticated;
grant execute on function private.can_view_follow_up_target(
  public.follow_up_target_type, uuid, uuid, uuid
) to authenticated;

grant execute on function public.save_follow_up_category(uuid, jsonb)
  to authenticated;
grant execute on function public.archive_follow_up_category(uuid)
  to authenticated;
grant execute on function public.create_follow_up(jsonb) to authenticated;
grant execute on function public.update_follow_up(uuid, integer, jsonb)
  to authenticated;
grant execute on function public.change_follow_up_owner(uuid, integer, uuid)
  to authenticated;
grant execute on function public.update_follow_up_assignee(
  uuid, integer, uuid, public.follow_up_assignment_role, text
) to authenticated;
grant execute on function public.add_follow_up_comment(
  uuid, public.follow_up_comment_type, text
) to authenticated;
grant execute on function public.start_follow_up(uuid, integer, text)
  to authenticated;
grant execute on function public.wait_follow_up(uuid, integer, text)
  to authenticated;
grant execute on function public.complete_follow_up(uuid, integer, text)
  to authenticated;
grant execute on function public.cancel_follow_up(uuid, integer, text)
  to authenticated;
grant execute on function public.reopen_follow_up(uuid, integer, text)
  to authenticated;
grant execute on function public.archive_follow_up(uuid, integer)
  to authenticated;

commit;
