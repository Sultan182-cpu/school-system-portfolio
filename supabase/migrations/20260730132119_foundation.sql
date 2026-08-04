begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.school_member_status as enum ('active', 'inactive');

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 160),
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9-]{2,31}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  active_school_id uuid references public.schools(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.school_members (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  status public.school_member_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  unique (school_id, user_id),
  unique (id, school_id)
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  key text not null check (key ~ '^[a-z][a-z0-9._-]{2,63}$'),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  unique (school_id, key),
  unique (id, school_id)
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$'),
  description text not null check (char_length(btrim(description)) between 2 and 160),
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete restrict,
  permission_id uuid not null references public.permissions(id) on delete restrict,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  primary key (role_id, permission_id)
);

create table public.school_member_roles (
  school_member_id uuid not null,
  school_id uuid not null,
  role_id uuid not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict,
  primary key (school_member_id, role_id),
  foreign key (school_member_id, school_id)
    references public.school_members(id, school_id) on delete restrict,
  foreign key (role_id, school_id)
    references public.roles(id, school_id) on delete restrict
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action ~ '^[a-z][a-z0-9._-]{2,95}$'),
  entity_type text check (
    entity_type is null or char_length(btrim(entity_type)) between 2 and 80
  ),
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index school_members_user_status_idx
  on public.school_members (user_id, status, school_id);
create index school_members_school_status_idx
  on public.school_members (school_id, status);
create index roles_school_idx on public.roles (school_id);
create index school_member_roles_school_idx
  on public.school_member_roles (school_id, school_member_id);
create index role_permissions_permission_idx
  on public.role_permissions (permission_id, role_id);
create index audit_logs_school_created_idx
  on public.audit_logs (school_id, created_at desc);
create index audit_logs_actor_created_idx
  on public.audit_logs (actor_user_id, created_at desc);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger schools_set_updated_at
before update on public.schools
for each row execute function private.set_updated_at();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

create trigger school_members_set_updated_at
before update on public.school_members
for each row execute function private.set_updated_at();

create trigger roles_set_updated_at
before update on public.roles
for each row execute function private.set_updated_at();

create function private.is_active_school_member(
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
    from public.school_members as member
    where member.school_id = target_school_id
      and member.user_id = target_user_id
      and member.status = 'active'
  );
$$;

create function private.has_active_membership(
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
    from public.school_members as member
    where member.user_id = target_user_id
      and member.status = 'active'
  );
$$;

create function private.has_school_permission(
  target_school_id uuid,
  permission_key text,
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
    from public.school_members as member
    join public.school_member_roles as assignment
      on assignment.school_member_id = member.id
      and assignment.school_id = member.school_id
    join public.role_permissions as role_permission
      on role_permission.role_id = assignment.role_id
    join public.permissions as permission
      on permission.id = role_permission.permission_id
    where member.school_id = target_school_id
      and member.user_id = target_user_id
      and member.status = 'active'
      and permission.key = permission_key
  );
$$;

create function private.can_view_member_roles(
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
  select exists (
    select 1
    from public.school_members as member
    where member.id = target_member_id
      and member.school_id = target_school_id
      and (
        member.user_id = target_user_id
        or private.has_school_permission(
          target_school_id,
          'users.view',
          target_user_id
        )
      )
  );
$$;

create function private.can_view_role(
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
    from public.roles as role
    where role.id = target_role_id
      and private.is_active_school_member(role.school_id, target_user_id)
  );
$$;

create function public.set_active_school(target_school_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'authentication_required'
      using errcode = '42501';
  end if;

  if not private.is_active_school_member(target_school_id, current_user_id) then
    raise exception 'school_membership_required'
      using errcode = '42501';
  end if;

  update public.profiles
  set active_school_id = target_school_id
  where id = current_user_id;

  if not found then
    raise exception 'profile_required'
      using errcode = '42501';
  end if;

  insert into public.audit_logs (
    school_id,
    actor_user_id,
    action,
    entity_type,
    entity_id
  )
  values (
    target_school_id,
    current_user_id,
    'school.active.changed',
    'school',
    target_school_id
  );
end;
$$;

revoke all on function private.set_updated_at() from public;
revoke all on function private.is_active_school_member(uuid, uuid) from public;
revoke all on function private.has_active_membership(uuid) from public;
revoke all on function private.has_school_permission(uuid, text, uuid) from public;
revoke all on function private.can_view_member_roles(uuid, uuid, uuid) from public;
revoke all on function private.can_view_role(uuid, uuid) from public;
revoke all on function public.set_active_school(uuid) from public, anon;

grant usage on schema private to authenticated;
grant execute on function private.is_active_school_member(uuid, uuid) to authenticated;
grant execute on function private.has_active_membership(uuid) to authenticated;
grant execute on function private.has_school_permission(uuid, text, uuid) to authenticated;
grant execute on function private.can_view_member_roles(uuid, uuid, uuid) to authenticated;
grant execute on function private.can_view_role(uuid, uuid) to authenticated;
grant execute on function public.set_active_school(uuid) to authenticated;

alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.school_members enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.school_member_roles enable row level security;
alter table public.audit_logs enable row level security;

create policy schools_select_active_members
on public.schools for select
to authenticated
using (private.is_active_school_member(id));

create policy profiles_select_self
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy school_members_select_self_or_authorized
on public.school_members for select
to authenticated
using (
  user_id = (select auth.uid())
  or private.has_school_permission(school_id, 'users.view')
);

create policy roles_select_school_members
on public.roles for select
to authenticated
using (private.is_active_school_member(school_id));

create policy permissions_select_school_members
on public.permissions for select
to authenticated
using (private.has_active_membership());

create policy role_permissions_select_school_members
on public.role_permissions for select
to authenticated
using (private.can_view_role(role_id));

create policy school_member_roles_select_self_or_authorized
on public.school_member_roles for select
to authenticated
using (
  private.can_view_member_roles(school_member_id, school_id)
);

create policy audit_logs_select_authorized
on public.audit_logs for select
to authenticated
using (private.has_school_permission(school_id, 'users.view'));

revoke all on all tables in schema public from public, anon, authenticated;
grant select on public.schools to authenticated;
grant select on public.profiles to authenticated;
grant select on public.school_members to authenticated;
grant select on public.roles to authenticated;
grant select on public.permissions to authenticated;
grant select on public.role_permissions to authenticated;
grant select on public.school_member_roles to authenticated;
grant select on public.audit_logs to authenticated;

-- Used only by the local provisioning script through an explicit server-side
-- service-role client. These privileges are never exposed to anon/authenticated.
grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.school_members to service_role;
grant select, insert, update on public.school_member_roles to service_role;

insert into public.permissions (id, key, description)
values
  ('20000000-0000-4000-8000-000000000001', 'dashboard.view', 'عرض لوحة التحكم'),
  ('20000000-0000-4000-8000-000000000002', 'users.view', 'عرض المستخدمين والصلاحيات'),
  ('20000000-0000-4000-8000-000000000003', 'settings.view', 'عرض إعدادات المدرسة')
on conflict (key) do update
set description = excluded.description;

commit;
