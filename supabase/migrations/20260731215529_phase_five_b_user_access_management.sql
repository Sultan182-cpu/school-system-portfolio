begin;

-- Phase 5B replaces the legacy binary membership status with an explicit
-- lifecycle. Existing inactive rows become disabled and remain inaccessible.
alter type public.school_member_status rename to school_member_status_legacy;
create type public.school_member_status as enum (
  'invited', 'active', 'disabled', 'left', 'archived'
);
alter table public.school_members alter column status drop default;
alter table public.school_members
  alter column status type public.school_member_status
  using (
    case status::text
      when 'active' then 'active'
      else 'disabled'
    end
  )::public.school_member_status;
alter table public.school_members alter column status set default 'active';
drop type public.school_member_status_legacy;

create type public.school_invitation_status as enum (
  'pending', 'accepted', 'expired', 'cancelled', 'failed'
);
create type public.access_event_result as enum ('success', 'failure');

create table public.school_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  email text not null check (
    email = lower(btrim(email))
    and char_length(email) <= 254
    and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  role_id uuid not null,
  staff_id uuid,
  status public.school_invitation_status not null default 'pending',
  expires_at timestamptz not null,
  send_count integer not null default 0 check (send_count between 0 and 20),
  last_sent_at timestamptz,
  failure_code text check (
    failure_code is null or failure_code ~ '^[a-z][a-z0-9._-]{2,63}$'
  ),
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete restrict,
  cancelled_at timestamptz,
  cancelled_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now(),
  version integer not null default 1 check (version > 0),
  foreign key (role_id, school_id) references public.roles(id, school_id) on delete restrict,
  foreign key (staff_id, school_id) references public.staff(id, school_id) on delete restrict,
  unique (school_id, id),
  check (expires_at > created_at),
  check (
    (status = 'accepted' and accepted_at is not null and accepted_by is not null)
    or (status <> 'accepted' and accepted_at is null and accepted_by is null)
  ),
  check (
    (status = 'cancelled' and cancelled_at is not null and cancelled_by is not null)
    or (status <> 'cancelled' and cancelled_at is null and cancelled_by is null)
  )
);

create unique index school_invitations_one_pending_email_idx
  on public.school_invitations (school_id, email)
  where status = 'pending';
create index school_invitations_school_status_created_idx
  on public.school_invitations (school_id, status, created_at desc);
create index school_invitations_expiry_idx
  on public.school_invitations (expires_at)
  where status = 'pending';

create table public.membership_status_history (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete restrict,
  school_member_id uuid not null,
  from_status public.school_member_status,
  to_status public.school_member_status not null,
  reason text check (reason is null or char_length(btrim(reason)) between 3 and 300),
  changed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  foreign key (school_member_id, school_id)
    references public.school_members(id, school_id) on delete restrict
);

create table public.role_assignment_history (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete restrict,
  school_member_id uuid not null,
  role_id uuid not null,
  action text not null check (action in ('assigned', 'removed')),
  source text not null default 'admin' check (source in ('admin', 'invitation')),
  changed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  foreign key (school_member_id, school_id)
    references public.school_members(id, school_id) on delete restrict,
  foreign key (role_id, school_id)
    references public.roles(id, school_id) on delete restrict
);

create table public.user_staff_link_history (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete restrict,
  school_member_id uuid not null,
  staff_id uuid not null,
  action text not null check (action in ('linked', 'unlinked')),
  changed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  foreign key (school_member_id, school_id)
    references public.school_members(id, school_id) on delete restrict,
  foreign key (staff_id, school_id)
    references public.staff(id, school_id) on delete restrict
);

create table public.access_events (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (
    event_type in (
      'login_success', 'logout', 'password_reset_requested',
      'password_updated', 'invitation_created', 'invitation_resent',
      'invitation_cancelled', 'invitation_accepted',
      'membership_disabled', 'membership_reactivated',
      'role_assigned', 'role_removed', 'staff_link_changed'
    )
  ),
  result public.access_event_result not null default 'success',
  subject_user_id uuid references auth.users(id) on delete set null,
  user_agent_summary text check (
    user_agent_summary is null
    or char_length(user_agent_summary) between 1 and 160
  ),
  metadata jsonb not null default '{}'::jsonb check (
    jsonb_typeof(metadata) = 'object'
    and not metadata ?| array[
      'ip', 'ip_address', 'token', 'cookie', 'password', 'link', 'stack', 'stacktrace'
    ]
  ),
  created_at timestamptz not null default now()
);

create index membership_status_history_member_idx
  on public.membership_status_history (school_id, school_member_id, created_at desc);
create index role_assignment_history_member_idx
  on public.role_assignment_history (school_id, school_member_id, created_at desc);
create index user_staff_link_history_member_idx
  on public.user_staff_link_history (school_id, school_member_id, created_at desc);
create index access_events_school_created_idx
  on public.access_events (school_id, created_at desc, id desc);
create index access_events_actor_created_idx
  on public.access_events (school_id, actor_user_id, created_at desc);

create trigger school_invitations_set_updated_at
before update on public.school_invitations
for each row execute function private.set_updated_at();

create function private.prevent_history_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'append_only_record' using errcode = '42501';
end;
$$;

create trigger membership_status_history_append_only
before update or delete on public.membership_status_history
for each row execute function private.prevent_history_mutation();
create trigger role_assignment_history_append_only
before update or delete on public.role_assignment_history
for each row execute function private.prevent_history_mutation();
create trigger user_staff_link_history_append_only
before update or delete on public.user_staff_link_history
for each row execute function private.prevent_history_mutation();
create trigger access_events_append_only
before update or delete on public.access_events
for each row execute function private.prevent_history_mutation();

create function private.write_access_event(
  target_school_id uuid,
  target_event_type text,
  target_result public.access_event_result default 'success',
  target_subject_user_id uuid default null,
  target_metadata jsonb default '{}'::jsonb,
  target_user_agent_summary text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if target_metadata ?| array[
    'ip', 'ip_address', 'token', 'cookie', 'password', 'link', 'stack', 'stacktrace'
  ] then
    raise exception 'sensitive_access_metadata_rejected' using errcode = '22023';
  end if;
  insert into public.access_events (
    school_id, actor_user_id, event_type, result, subject_user_id,
    metadata, user_agent_summary
  ) values (
    target_school_id, auth.uid(), target_event_type, target_result,
    target_subject_user_id, target_metadata,
    nullif(left(btrim(target_user_agent_summary), 160), '')
  );
end;
$$;

create function private.actor_can_manage_role(
  target_school_id uuid,
  target_role_id uuid,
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
    from public.roles target
    where target.id = target_role_id
      and target.school_id = target_school_id
      and private.has_school_permission(target_school_id, 'roles.assign', target_user_id)
      and (
        target.key not in ('school-admin', 'school-deputy')
        or exists (
          select 1
          from public.school_members actor
          join public.school_member_roles assignment
            on assignment.school_member_id = actor.id
           and assignment.school_id = actor.school_id
          join public.roles actor_role on actor_role.id = assignment.role_id
          where actor.school_id = target_school_id
            and actor.user_id = target_user_id
            and actor.status = 'active'
            and actor_role.key = 'school-admin'
        )
      )
  );
$$;

create function private.assert_not_last_school_admin(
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
  if exists (
    select 1
    from public.school_member_roles assignment
    join public.roles role on role.id = assignment.role_id
    join public.school_members member
      on member.id = assignment.school_member_id
     and member.school_id = assignment.school_id
    where assignment.school_id = target_school_id
      and assignment.school_member_id = target_member_id
      and member.status = 'active'
      and role.key = 'school-admin'
  ) and (
    select count(distinct member.id)
    from public.school_members member
    join public.school_member_roles assignment
      on assignment.school_member_id = member.id
     and assignment.school_id = member.school_id
    join public.roles role on role.id = assignment.role_id
    where member.school_id = target_school_id
      and member.status = 'active'
      and role.key = 'school-admin'
  ) <= 1 then
    raise exception 'last_school_admin_required' using errcode = '23514';
  end if;
end;
$$;

create function public.create_school_invitation(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('invitations.create');
  normalized_email text := lower(btrim(payload->>'email'));
  selected_role_id uuid := (payload->>'role_id')::uuid;
  selected_staff_id uuid := nullif(payload->>'staff_id', '')::uuid;
  saved_id uuid := gen_random_uuid();
  validity_days integer := coalesce(nullif(payload->>'validity_days', '')::integer, 7);
begin
  if not private.has_school_permission(selected_school_id, 'users.invite')
    or not private.actor_can_manage_role(selected_school_id, selected_role_id)
  then
    raise exception 'permission_denied' using errcode = '42501';
  end if;
  if normalized_email is null
    or normalized_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or char_length(normalized_email) > 254
    or char_length(btrim(payload->>'full_name')) not between 2 and 120
    or validity_days not between 1 and 14
  then
    raise exception 'invalid_invitation_payload' using errcode = '22023';
  end if;

  update public.school_invitations set status = 'expired', version = version + 1
  where school_id = selected_school_id
    and email = normalized_email
    and status = 'pending'
    and expires_at <= now();

  if exists (
    select 1 from public.school_invitations
    where school_id = selected_school_id
      and email = normalized_email
      and status = 'pending'
  ) then
    raise exception 'active_invitation_exists' using errcode = '23505';
  end if;

  if exists (
    select 1 from public.school_members member
    join auth.users user_account on user_account.id = member.user_id
    where member.school_id = selected_school_id
      and lower(user_account.email) = normalized_email
      and member.status = 'active'
  ) then
    raise exception 'active_membership_exists' using errcode = '23505';
  end if;

  if selected_staff_id is not null and not exists (
    select 1 from public.staff staff
    where staff.id = selected_staff_id
      and staff.school_id = selected_school_id
      and staff.archived_at is null
      and staff.profile_id is null
      and (staff.email is null or lower(staff.email) = normalized_email)
  ) then
    raise exception 'staff_link_invalid' using errcode = '23514';
  end if;

  insert into public.school_invitations (
    id, school_id, email, full_name, role_id, staff_id, expires_at, created_by
  ) values (
    saved_id, selected_school_id, normalized_email, btrim(payload->>'full_name'),
    selected_role_id, selected_staff_id, now() + make_interval(days => validity_days),
    auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'invitation.created', 'school_invitation', saved_id,
    jsonb_build_object('role_id', selected_role_id, 'staff_linked', selected_staff_id is not null)
  );
  perform private.write_access_event(
    selected_school_id, 'invitation_created', 'success', null,
    jsonb_build_object('invitation_id', saved_id)
  );
  return saved_id;
end;
$$;

create function public.get_invitation_delivery(invitation_id uuid, is_resend boolean default false)
returns table (email text, full_name text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission(
    case when is_resend then 'invitations.resend' else 'invitations.create' end
  );
  invitation public.school_invitations%rowtype;
begin
  select * into invitation
  from public.school_invitations
  where id = invitation_id and school_id = selected_school_id
  for update;
  if not found then
    raise exception 'invitation_not_found' using errcode = 'P0002';
  end if;
  if invitation.status not in ('pending', 'failed') or invitation.expires_at <= now() then
    if invitation.status = 'pending' and invitation.expires_at <= now() then
      update public.school_invitations set status = 'expired', version = version + 1
      where id = invitation.id;
      return;
    end if;
    raise exception 'invitation_not_deliverable' using errcode = '23514';
  end if;
  if is_resend and invitation.last_sent_at > now() - interval '60 seconds' then
    raise exception 'invitation_resend_rate_limited' using errcode = '55000';
  end if;
  update public.school_invitations set
    status = 'pending', failure_code = null, last_sent_at = now(),
    send_count = send_count + 1, version = version + 1
  where id = invitation.id;
  if is_resend then
    perform private.write_access_event(
      selected_school_id, 'invitation_resent', 'success', null,
      jsonb_build_object('invitation_id', invitation.id)
    );
  end if;
  return query select invitation.email, invitation.full_name, invitation.expires_at;
end;
$$;

create function public.mark_invitation_delivery_failed(
  invitation_id uuid,
  failure_code text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare selected_school_id uuid := private.current_active_school();
begin
  if not (
    private.has_school_permission(selected_school_id, 'invitations.create')
    or private.has_school_permission(selected_school_id, 'invitations.resend')
  ) then
    raise exception 'permission_denied' using errcode = '42501';
  end if;
  update public.school_invitations set
    status = 'failed',
    failure_code = case
      when mark_invitation_delivery_failed.failure_code
        ~ '^[a-z][a-z0-9._-]{2,63}$'
        then mark_invitation_delivery_failed.failure_code
      else 'delivery_failed'
    end,
    version = version + 1
  where id = invitation_id
    and school_id = selected_school_id
    and status = 'pending';
end;
$$;

create function public.cancel_school_invitation(invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare selected_school_id uuid := private.require_school_permission('invitations.cancel');
begin
  update public.school_invitations set
    status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid(),
    failure_code = null, version = version + 1
  where id = invitation_id
    and school_id = selected_school_id
    and status in ('pending', 'failed');
  if not found then
    raise exception 'invitation_not_cancellable' using errcode = '23514';
  end if;
  perform private.write_audit(
    selected_school_id, 'invitation.cancelled', 'school_invitation', invitation_id
  );
  perform private.write_access_event(
    selected_school_id, 'invitation_cancelled', 'success', null,
    jsonb_build_object('invitation_id', invitation_id)
  );
end;
$$;

create function public.accept_school_invitation(invitation_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text;
  invitation public.school_invitations%rowtype;
  saved_member_id uuid;
begin
  if current_user_id is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;
  select lower(email) into current_email from auth.users where id = current_user_id;
  select * into invitation from public.school_invitations
  where id = invitation_id for update;
  if not found then raise exception 'invitation_not_found' using errcode = 'P0002'; end if;
  if invitation.status <> 'pending' then
    raise exception 'invitation_not_pending' using errcode = '23514';
  end if;
  if invitation.expires_at <= now() then
    update public.school_invitations set status = 'expired', version = version + 1
    where id = invitation.id;
    return null;
  end if;
  if current_email is null or current_email <> invitation.email then
    raise exception 'invitation_email_mismatch' using errcode = '42501';
  end if;

  insert into public.profiles (id, full_name, active_school_id)
  values (current_user_id, invitation.full_name, invitation.school_id)
  on conflict (id) do update set
    full_name = case
      when char_length(btrim(public.profiles.full_name)) < 2
        then excluded.full_name else public.profiles.full_name end,
    active_school_id = coalesce(public.profiles.active_school_id, excluded.active_school_id);

  insert into public.school_members (
    school_id, user_id, status, created_by
  ) values (
    invitation.school_id, current_user_id, 'active', invitation.created_by
  )
  on conflict (school_id, user_id) do update set status = 'active'
  returning id into saved_member_id;

  insert into public.membership_status_history (
    school_id, school_member_id, from_status, to_status, changed_by, reason
  ) values (
    invitation.school_id, saved_member_id, 'invited', 'active', current_user_id,
    'قبول دعوة مدرسية موثقة'
  );
  insert into public.school_member_roles (
    school_member_id, school_id, role_id, created_by
  ) values (
    saved_member_id, invitation.school_id, invitation.role_id, invitation.created_by
  ) on conflict do nothing;
  if found then
    insert into public.role_assignment_history (
      school_id, school_member_id, role_id, action, source, changed_by
    ) values (
      invitation.school_id, saved_member_id, invitation.role_id,
      'assigned', 'invitation', invitation.created_by
    );
  end if;

  if invitation.staff_id is not null then
    update public.staff set profile_id = current_user_id
    where id = invitation.staff_id
      and school_id = invitation.school_id
      and profile_id is null
      and archived_at is null;
    if not found then raise exception 'staff_link_unavailable' using errcode = '23514'; end if;
    insert into public.user_staff_link_history (
      school_id, school_member_id, staff_id, action, changed_by
    ) values (
      invitation.school_id, saved_member_id, invitation.staff_id,
      'linked', invitation.created_by
    );
  end if;

  update public.school_invitations set
    status = 'accepted', accepted_at = now(), accepted_by = current_user_id,
    failure_code = null, version = version + 1
  where id = invitation.id;
  perform private.write_audit(
    invitation.school_id, 'invitation.accepted', 'school_member', saved_member_id,
    jsonb_build_object('invitation_id', invitation.id, 'role_id', invitation.role_id)
  );
  perform private.write_access_event(
    invitation.school_id, 'invitation_accepted', 'success', current_user_id,
    jsonb_build_object('invitation_id', invitation.id)
  );
  return saved_member_id;
end;
$$;

create function public.update_school_member_profile(
  member_id uuid,
  full_name text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('users.update');
  target_user_id uuid;
begin
  if char_length(btrim(full_name)) not between 2 and 120 then
    raise exception 'invalid_full_name' using errcode = '22023';
  end if;
  select user_id into target_user_id from public.school_members
  where id = member_id and school_id = selected_school_id;
  if not found then raise exception 'member_not_found' using errcode = 'P0002'; end if;
  update public.profiles set full_name = btrim(update_school_member_profile.full_name)
  where id = target_user_id;
  perform private.write_audit(
    selected_school_id, 'member.profile.updated', 'school_member', member_id
  );
end;
$$;

create function public.set_school_member_status(
  member_id uuid,
  target_status public.school_member_status,
  reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.current_active_school();
  member public.school_members%rowtype;
  required_permission text;
begin
  if target_status not in ('active', 'disabled', 'left', 'archived') then
    raise exception 'invalid_membership_status' using errcode = '22023';
  end if;
  required_permission := case when target_status = 'active'
    then 'users.reactivate' else 'users.disable' end;
  if not private.has_school_permission(selected_school_id, required_permission) then
    raise exception 'permission_denied' using errcode = '42501';
  end if;
  select * into member from public.school_members
  where id = member_id and school_id = selected_school_id for update;
  if not found then raise exception 'member_not_found' using errcode = 'P0002'; end if;
  if member.user_id = auth.uid() then
    raise exception 'self_membership_change_forbidden' using errcode = '23514';
  end if;
  if member.status = target_status then return; end if;
  if target_status <> 'active' then
    perform private.assert_not_last_school_admin(selected_school_id, member.id);
  end if;
  update public.school_members set status = target_status where id = member.id;
  insert into public.membership_status_history (
    school_id, school_member_id, from_status, to_status, reason, changed_by
  ) values (
    selected_school_id, member.id, member.status, target_status,
    nullif(btrim(reason), ''), auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'member.status.changed', 'school_member', member.id,
    jsonb_build_object('from', member.status, 'to', target_status)
  );
  perform private.write_access_event(
    selected_school_id,
    case when target_status = 'active' then 'membership_reactivated'
      else 'membership_disabled' end,
    'success', member.user_id, jsonb_build_object('status', target_status)
  );
end;
$$;

create function public.assign_school_member_role(member_id uuid, role_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('roles.assign');
  member public.school_members%rowtype;
begin
  select * into member from public.school_members
  where id = member_id and school_id = selected_school_id;
  if not found then raise exception 'member_not_found' using errcode = 'P0002'; end if;
  if member.user_id = auth.uid() then
    raise exception 'self_role_change_forbidden' using errcode = '23514';
  end if;
  if not private.actor_can_manage_role(selected_school_id, role_id) then
    raise exception 'role_assignment_forbidden' using errcode = '42501';
  end if;
  insert into public.school_member_roles (
    school_member_id, school_id, role_id, created_by
  ) values (member.id, selected_school_id, role_id, auth.uid());
  insert into public.role_assignment_history (
    school_id, school_member_id, role_id, action, changed_by
  ) values (selected_school_id, member.id, role_id, 'assigned', auth.uid());
  perform private.write_audit(
    selected_school_id, 'role.assigned', 'school_member', member.id,
    jsonb_build_object('role_id', role_id)
  );
  perform private.write_access_event(
    selected_school_id, 'role_assigned', 'success', member.user_id,
    jsonb_build_object('role_id', role_id)
  );
exception when unique_violation then
  raise exception 'role_already_assigned' using errcode = '23505';
end;
$$;

create function public.remove_school_member_role(member_id uuid, role_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('roles.remove');
  member public.school_members%rowtype;
  target_role public.roles%rowtype;
begin
  select * into member from public.school_members
  where id = member_id and school_id = selected_school_id;
  select * into target_role from public.roles
  where id = role_id and school_id = selected_school_id;
  if member.id is null or target_role.id is null then
    raise exception 'member_or_role_not_found' using errcode = 'P0002';
  end if;
  if member.user_id = auth.uid() then
    raise exception 'self_role_change_forbidden' using errcode = '23514';
  end if;
  if not private.actor_can_manage_role(selected_school_id, role_id) then
    raise exception 'role_removal_forbidden' using errcode = '42501';
  end if;
  if target_role.key = 'school-admin' then
    perform private.assert_not_last_school_admin(selected_school_id, member.id);
  end if;
  delete from public.school_member_roles
  where school_member_id = member.id and school_id = selected_school_id
    and school_member_roles.role_id = remove_school_member_role.role_id;
  if not found then raise exception 'role_assignment_not_found' using errcode = 'P0002'; end if;
  insert into public.role_assignment_history (
    school_id, school_member_id, role_id, action, changed_by
  ) values (selected_school_id, member.id, role_id, 'removed', auth.uid());
  perform private.write_audit(
    selected_school_id, 'role.removed', 'school_member', member.id,
    jsonb_build_object('role_id', role_id)
  );
  perform private.write_access_event(
    selected_school_id, 'role_removed', 'success', member.user_id,
    jsonb_build_object('role_id', role_id)
  );
end;
$$;

create function public.set_member_staff_link(member_id uuid, staff_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('user_staff_links.manage');
  member public.school_members%rowtype;
  old_staff_id uuid;
  account_email text;
begin
  select * into member from public.school_members
  where id = member_id and school_id = selected_school_id;
  if not found then raise exception 'member_not_found' using errcode = 'P0002'; end if;
  select lower(email) into account_email from auth.users where id = member.user_id;
  select id into old_staff_id from public.staff
  where school_id = selected_school_id and profile_id = member.user_id;

  if staff_id is not null then
    if member.status <> 'active' or not exists (
      select 1 from public.staff
      where id = staff_id and school_id = selected_school_id
        and archived_at is null and (profile_id is null or profile_id = member.user_id)
        and (email is null or lower(email) = account_email)
    ) then
      raise exception 'staff_link_invalid' using errcode = '23514';
    end if;
  end if;

  if old_staff_id is not null and old_staff_id <> staff_id then
    update public.staff set profile_id = null where id = old_staff_id;
    insert into public.user_staff_link_history (
      school_id, school_member_id, staff_id, action, changed_by
    ) values (selected_school_id, member.id, old_staff_id, 'unlinked', auth.uid());
  end if;
  if staff_id is not null and old_staff_id is distinct from staff_id then
    update public.staff set profile_id = member.user_id
    where id = staff_id and school_id = selected_school_id;
    insert into public.user_staff_link_history (
      school_id, school_member_id, staff_id, action, changed_by
    ) values (selected_school_id, member.id, staff_id, 'linked', auth.uid());
  end if;
  perform private.write_audit(
    selected_school_id, 'member.staff_link.changed', 'school_member', member.id,
    jsonb_build_object('staff_id', staff_id)
  );
  perform private.write_access_event(
    selected_school_id, 'staff_link_changed', 'success', member.user_id,
    jsonb_build_object('staff_linked', staff_id is not null)
  );
end;
$$;

create function public.record_my_access_event(
  event_type text,
  result public.access_event_result default 'success',
  user_agent_summary text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare selected_school_id uuid := private.current_active_school();
begin
  if event_type not in (
    'login_success', 'logout', 'password_reset_requested', 'password_updated'
  ) then
    raise exception 'access_event_not_allowed' using errcode = '22023';
  end if;
  perform private.write_access_event(
    selected_school_id, event_type, result, auth.uid(), '{}', user_agent_summary
  );
end;
$$;

create function public.list_school_users(
  search_query text default null,
  status_filter public.school_member_status default null,
  role_filter uuid default null,
  page_number integer default 1,
  page_size integer default 20
)
returns table (
  member_id uuid, user_id uuid, full_name text, email text,
  member_status public.school_member_status, roles jsonb,
  staff_id uuid, staff_name text, last_access_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare selected_school_id uuid := private.require_school_permission('users.view');
begin
  if page_number < 1 or page_size not between 1 and 100 then
    raise exception 'invalid_pagination' using errcode = '22023';
  end if;
  return query
  with base as (
    select
      member.id member_id, member.user_id, profile.full_name,
      lower(user_account.email) email, member.status member_status,
      coalesce((
        select jsonb_agg(jsonb_build_object('id', role.id, 'key', role.key, 'name', role.name)
          order by role.name)
        from public.school_member_roles assignment
        join public.roles role on role.id = assignment.role_id
        where assignment.school_member_id = member.id
          and assignment.school_id = member.school_id
      ), '[]'::jsonb) roles,
      staff.id staff_id, staff.full_name staff_name,
      (select max(event.created_at) from public.access_events event
        where event.school_id = member.school_id
          and event.actor_user_id = member.user_id) last_access_at
    from public.school_members member
    join public.profiles profile on profile.id = member.user_id
    join auth.users user_account on user_account.id = member.user_id
    left join public.staff staff on staff.school_id = member.school_id
      and staff.profile_id = member.user_id
    where member.school_id = selected_school_id
      and (status_filter is null or member.status = status_filter)
      and (role_filter is null or exists (
        select 1 from public.school_member_roles filter_assignment
        where filter_assignment.school_member_id = member.id
          and filter_assignment.school_id = member.school_id
          and filter_assignment.role_id = role_filter
      ))
      and (nullif(btrim(search_query), '') is null
        or profile.full_name ilike '%' || btrim(search_query) || '%'
        or user_account.email ilike '%' || btrim(search_query) || '%')
  ), counted as (
    select base.*, count(*) over () total_count
    from base
  )
  select * from counted
  order by full_name, member_id
  offset (page_number - 1) * page_size limit page_size;
end;
$$;

create function public.get_school_user_details(member_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid := private.require_school_permission('users.view');
  details jsonb;
begin
  select jsonb_build_object(
    'member_id', member.id,
    'user_id', member.user_id,
    'full_name', profile.full_name,
    'email', lower(user_account.email),
    'status', member.status,
    'created_at', member.created_at,
    'roles', coalesce((
      select jsonb_agg(jsonb_build_object('id', role.id, 'key', role.key, 'name', role.name)
        order by role.name)
      from public.school_member_roles assignment
      join public.roles role on role.id = assignment.role_id
      where assignment.school_member_id = member.id
        and assignment.school_id = member.school_id
    ), '[]'::jsonb),
    'staff', (
      select jsonb_build_object('id', staff.id, 'name', staff.full_name,
        'employee_number', staff.employee_number)
      from public.staff staff
      where staff.school_id = member.school_id and staff.profile_id = member.user_id
      limit 1
    )
  ) into details
  from public.school_members member
  join public.profiles profile on profile.id = member.user_id
  join auth.users user_account on user_account.id = member.user_id
  where member.id = get_school_user_details.member_id
    and member.school_id = selected_school_id;
  if details is null then raise exception 'member_not_found' using errcode = 'P0002'; end if;
  return details;
end;
$$;

insert into public.permissions (key, description)
values
  ('users.invite', 'دعوة مستخدمين إلى المدرسة'),
  ('users.update', 'تحديث ملفات أعضاء المدرسة'),
  ('users.disable', 'تعطيل أو إنهاء عضويات المدرسة'),
  ('users.reactivate', 'إعادة تفعيل عضويات المدرسة'),
  ('invitations.view', 'عرض دعوات المدرسة'),
  ('invitations.create', 'إنشاء دعوات المدرسة وإرسالها'),
  ('invitations.resend', 'إعادة إرسال دعوات المدرسة'),
  ('invitations.cancel', 'إلغاء دعوات المدرسة'),
  ('roles.view', 'عرض أدوار المدرسة'),
  ('roles.assign', 'إسناد أدوار المدرسة'),
  ('roles.remove', 'إزالة أدوار المدرسة'),
  ('roles.review', 'مراجعة تاريخ إسناد الأدوار'),
  ('user_staff_links.view', 'عرض روابط المستخدمين بالموظفين'),
  ('user_staff_links.manage', 'إدارة روابط المستخدمين بالموظفين'),
  ('access_logs.view', 'عرض سجل الوصول المحدود'),
  ('access_logs.export', 'تصدير سجل الوصول المحدود'),
  ('user_sessions.view', 'عرض حالة إدارة الجلسات'),
  ('user_sessions.revoke', 'طلب إبطال جلسات المستخدم')
on conflict (key) do update set description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles role
cross join public.permissions permission
where role.key = 'school-admin'
  and permission.key in (
    'users.invite', 'users.update', 'users.disable', 'users.reactivate',
    'invitations.view', 'invitations.create', 'invitations.resend', 'invitations.cancel',
    'roles.view', 'roles.assign', 'roles.remove', 'roles.review',
    'user_staff_links.view', 'user_staff_links.manage',
    'access_logs.view', 'access_logs.export',
    'user_sessions.view', 'user_sessions.revoke'
  )
on conflict do nothing;

alter table public.school_invitations enable row level security;
alter table public.membership_status_history enable row level security;
alter table public.role_assignment_history enable row level security;
alter table public.user_staff_link_history enable row level security;
alter table public.access_events enable row level security;

create policy school_invitations_select_authorized
on public.school_invitations for select to authenticated
using (private.has_school_permission(school_id, 'invitations.view'));
create policy membership_status_history_select_authorized
on public.membership_status_history for select to authenticated
using (private.has_school_permission(school_id, 'roles.review'));
create policy role_assignment_history_select_authorized
on public.role_assignment_history for select to authenticated
using (private.has_school_permission(school_id, 'roles.review'));
create policy user_staff_link_history_select_authorized
on public.user_staff_link_history for select to authenticated
using (private.has_school_permission(school_id, 'user_staff_links.view'));
create policy access_events_select_authorized
on public.access_events for select to authenticated
using (private.has_school_permission(school_id, 'access_logs.view'));

-- Phase 5B narrows generic audit visibility to the dedicated review permission.
drop policy if exists audit_logs_select_authorized on public.audit_logs;
create policy audit_logs_select_authorized
on public.audit_logs for select to authenticated
using (
  private.has_school_permission(school_id, 'users.view')
  or private.has_school_permission(school_id, 'roles.review')
);

revoke all on table public.school_invitations, public.membership_status_history,
  public.role_assignment_history, public.user_staff_link_history,
  public.access_events from public, anon, authenticated;
grant select on table public.school_invitations to authenticated;
grant select on table public.membership_status_history,
  public.role_assignment_history, public.user_staff_link_history to authenticated;
grant select on table public.access_events to authenticated;

revoke all on function private.prevent_history_mutation() from public;
revoke all on function private.write_access_event(uuid, text, public.access_event_result, uuid, jsonb, text) from public;
revoke all on function private.actor_can_manage_role(uuid, uuid, uuid) from public;
revoke all on function private.assert_not_last_school_admin(uuid, uuid) from public;
revoke all on function public.create_school_invitation(jsonb) from public, anon;
revoke all on function public.get_invitation_delivery(uuid, boolean) from public, anon;
revoke all on function public.mark_invitation_delivery_failed(uuid, text) from public, anon;
revoke all on function public.cancel_school_invitation(uuid) from public, anon;
revoke all on function public.accept_school_invitation(uuid) from public, anon;
revoke all on function public.update_school_member_profile(uuid, text) from public, anon;
revoke all on function public.set_school_member_status(uuid, public.school_member_status, text) from public, anon;
revoke all on function public.assign_school_member_role(uuid, uuid) from public, anon;
revoke all on function public.remove_school_member_role(uuid, uuid) from public, anon;
revoke all on function public.set_member_staff_link(uuid, uuid) from public, anon;
revoke all on function public.record_my_access_event(text, public.access_event_result, text) from public, anon;
revoke all on function public.list_school_users(text, public.school_member_status, uuid, integer, integer) from public, anon;
revoke all on function public.get_school_user_details(uuid) from public, anon;

grant execute on function public.create_school_invitation(jsonb) to authenticated;
grant execute on function public.get_invitation_delivery(uuid, boolean) to authenticated;
grant execute on function public.mark_invitation_delivery_failed(uuid, text) to authenticated;
grant execute on function public.cancel_school_invitation(uuid) to authenticated;
grant execute on function public.accept_school_invitation(uuid) to authenticated;
grant execute on function public.update_school_member_profile(uuid, text) to authenticated;
grant execute on function public.set_school_member_status(uuid, public.school_member_status, text) to authenticated;
grant execute on function public.assign_school_member_role(uuid, uuid) to authenticated;
grant execute on function public.remove_school_member_role(uuid, uuid) to authenticated;
grant execute on function public.set_member_staff_link(uuid, uuid) to authenticated;
grant execute on function public.record_my_access_event(text, public.access_event_result, text) to authenticated;
grant execute on function public.list_school_users(text, public.school_member_status, uuid, integer, integer) to authenticated;
grant execute on function public.get_school_user_details(uuid) to authenticated;

commit;
