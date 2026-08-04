begin;

create type public.asset_record_status as enum ('active','inactive','archived');
create type public.asset_condition as enum ('excellent','good','fair','poor','damaged');
create type public.asset_operational_status as enum ('operational','partially_operational','out_of_service','under_maintenance','retired','missing','archived');
create type public.asset_criticality as enum ('low','medium','high','critical');
create type public.asset_assignment_type as enum ('member','staff','classroom','location');
create type public.asset_assignment_status as enum ('active','returned','transferred','cancelled');
create type public.inventory_scope as enum ('school','location','category');
create type public.inventory_status as enum ('scheduled','in_progress','submitted','reviewed','completed','cancelled','archived');
create type public.inventory_result as enum ('found_matched','found_different_location','found_condition_changed','not_found','not_checked');
create type public.inventory_resolution as enum ('pending','not_required','location_updated','condition_updated','marked_missing','rejected');
create type public.maintenance_request_type as enum ('corrective','preventive','inspection_follow_up','asset_failure','facility_issue');
create type public.maintenance_priority as enum ('low','medium','high','urgent');
create type public.maintenance_status as enum ('reported','triaged','assigned','in_progress','on_hold','resolved','verified','closed','cancelled','archived');
create type public.maintenance_visibility as enum ('standard','restricted');
create type public.work_order_status as enum ('planned','assigned','in_progress','on_hold','completed','cancelled');
create type public.maintenance_update_type as enum ('progress','note','decision','hold','verification');

create table public.asset_categories (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 80 and name !~ '[<>]'),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'),
  description text check (description is null or (char_length(btrim(description)) between 3 and 500 and description !~ '[<>]')),
  status public.asset_record_status not null default 'active',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id,id), unique (school_id,code),
  check ((status='archived')=(archived_at is not null and archived_by is not null))
);
create unique index asset_categories_name_uidx on public.asset_categories(school_id,lower(name));

create table public.assets (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  category_id uuid not null, asset_number text not null check (asset_number ~ '^[A-Z0-9][A-Z0-9-]{2,31}$'),
  name text not null check (char_length(btrim(name)) between 2 and 120 and name !~ '[<>]'),
  description text check (description is null or (char_length(btrim(description)) between 3 and 1000 and description !~ '[<>]')),
  serial_number text check (serial_number is null or (char_length(btrim(serial_number)) between 2 and 100 and serial_number !~ '[<>]')),
  acquired_on date, condition public.asset_condition not null default 'good',
  operational_status public.asset_operational_status not null default 'operational',
  criticality public.asset_criticality not null default 'medium',
  current_location_id uuid, current_custodian_member_id uuid, current_classroom_id uuid,
  notes text check (notes is null or (char_length(notes) <= 1000 and notes !~ '[<>]')),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id,category_id) references public.asset_categories(school_id,id) on delete restrict,
  foreign key (school_id,current_location_id) references public.school_locations(school_id,id) on delete restrict,
  foreign key (current_custodian_member_id,school_id) references public.school_members(id,school_id) on delete restrict,
  foreign key (school_id,current_classroom_id) references public.classrooms(school_id,id) on delete restrict,
  unique (school_id,id), unique (school_id,asset_number),
  check (num_nonnulls(current_custodian_member_id,current_classroom_id) <= 1),
  check ((operational_status='archived')=(archived_at is not null and archived_by is not null))
);
create unique index assets_serial_uidx on public.assets(school_id,lower(serial_number)) where serial_number is not null;
create index assets_list_idx on public.assets(school_id,operational_status,category_id,current_location_id,name) where archived_at is null;

create table public.asset_assignments (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, asset_id uuid not null,
  assignment_type public.asset_assignment_type not null, member_id uuid, staff_id uuid, classroom_id uuid, location_id uuid,
  status public.asset_assignment_status not null default 'active', assigned_at timestamptz not null default now(), assigned_by uuid not null references auth.users(id) on delete restrict,
  due_at timestamptz, returned_at timestamptz, returned_by uuid references auth.users(id) on delete restrict,
  condition_at_assignment public.asset_condition not null, condition_at_return public.asset_condition,
  note text check (note is null or (char_length(btrim(note)) between 3 and 500 and note !~ '[<>]')),
  return_note text check (return_note is null or (char_length(btrim(return_note)) between 3 and 500 and return_note !~ '[<>]')),
  created_at timestamptz not null default now(),
  foreign key (school_id,asset_id) references public.assets(school_id,id) on delete restrict,
  foreign key (member_id,school_id) references public.school_members(id,school_id) on delete restrict,
  foreign key (school_id,staff_id) references public.staff(school_id,id) on delete restrict,
  foreign key (school_id,classroom_id) references public.classrooms(school_id,id) on delete restrict,
  foreign key (school_id,location_id) references public.school_locations(school_id,id) on delete restrict,
  unique (school_id,id),
  check ((assignment_type='member' and member_id is not null and num_nonnulls(staff_id,classroom_id,location_id)=0) or
         (assignment_type='staff' and staff_id is not null and num_nonnulls(member_id,classroom_id,location_id)=0) or
         (assignment_type='classroom' and classroom_id is not null and num_nonnulls(member_id,staff_id,location_id)=0) or
         (assignment_type='location' and location_id is not null and num_nonnulls(member_id,staff_id,classroom_id)=0)),
  check ((status='active' and returned_at is null and returned_by is null) or status<>'active')
);
create unique index asset_one_active_assignment_uidx on public.asset_assignments(school_id,asset_id) where status='active';
create index asset_assignments_history_idx on public.asset_assignments(school_id,asset_id,assigned_at desc);

create table public.asset_status_history (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, asset_id uuid not null,
  from_status public.asset_operational_status, to_status public.asset_operational_status not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 500 and reason !~ '[<>]'),
  changed_at timestamptz not null default now(), changed_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id,asset_id) references public.assets(school_id,id) on delete restrict, unique(school_id,id)
);
create index asset_status_history_idx on public.asset_status_history(school_id,asset_id,changed_at desc);

create table public.inventory_counts (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  reference_number text not null, title text not null check (char_length(btrim(title)) between 3 and 120 and title !~ '[<>]'),
  scope public.inventory_scope not null, location_id uuid, category_id uuid,
  assigned_to uuid not null, scheduled_for date not null, status public.inventory_status not null default 'scheduled',
  notes text check (notes is null or (char_length(notes)<=1000 and notes !~ '[<>]')),
  version integer not null default 1 check(version>0), snapshot_at timestamptz not null default now(),
  started_at timestamptz, submitted_at timestamptz, reviewed_at timestamptz, completed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete restrict, completed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id,location_id) references public.school_locations(school_id,id) on delete restrict,
  foreign key (school_id,category_id) references public.asset_categories(school_id,id) on delete restrict,
  foreign key (assigned_to,school_id) references public.school_members(id,school_id) on delete restrict,
  unique(school_id,id), unique(school_id,reference_number),
  check ((scope='school' and location_id is null and category_id is null) or (scope='location' and location_id is not null and category_id is null) or (scope='category' and category_id is not null and location_id is null)),
  check ((status='archived')=(archived_at is not null and archived_by is not null))
);
create index inventory_counts_list_idx on public.inventory_counts(school_id,status,scheduled_for desc);

create table public.inventory_count_items (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, inventory_count_id uuid not null, asset_id uuid not null,
  expected_location_id uuid, expected_condition public.asset_condition not null,
  result public.inventory_result not null default 'not_checked', observed_location_id uuid, observed_condition public.asset_condition,
  note text check(note is null or (char_length(note)<=500 and note !~ '[<>]')),
  resolution public.inventory_resolution not null default 'pending', resolution_reason text check(resolution_reason is null or (char_length(btrim(resolution_reason)) between 3 and 500 and resolution_reason !~ '[<>]')),
  resolved_at timestamptz, resolved_by uuid references auth.users(id) on delete restrict,
  checked_at timestamptz, checked_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id,inventory_count_id) references public.inventory_counts(school_id,id) on delete restrict,
  foreign key (school_id,asset_id) references public.assets(school_id,id) on delete restrict,
  foreign key (school_id,expected_location_id) references public.school_locations(school_id,id) on delete restrict,
  foreign key (school_id,observed_location_id) references public.school_locations(school_id,id) on delete restrict,
  unique(school_id,id), unique(inventory_count_id,asset_id),
  check ((result in ('not_checked','found_matched') and resolution in ('pending','not_required')) or result not in ('not_checked','found_matched') or resolution='not_required')
);
create index inventory_items_count_result_idx on public.inventory_count_items(school_id,inventory_count_id,result,resolution);

create table public.maintenance_requests (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  reference_number text not null, title text not null check(char_length(btrim(title)) between 3 and 140 and title !~ '[<>]'),
  description text not null check(char_length(btrim(description)) between 5 and 2000 and description !~ '[<>]'),
  request_type public.maintenance_request_type not null, priority public.maintenance_priority not null default 'medium',
  status public.maintenance_status not null default 'reported', visibility public.maintenance_visibility not null default 'standard',
  asset_id uuid, location_id uuid, safety_finding_id uuid, reported_by uuid not null, assigned_to uuid,
  due_at timestamptz, requires_out_of_service boolean not null default false,
  resolution_summary text check(resolution_summary is null or (char_length(btrim(resolution_summary)) between 3 and 1500 and resolution_summary !~ '[<>]')),
  verification_summary text check(verification_summary is null or (char_length(btrim(verification_summary)) between 3 and 1000 and verification_summary !~ '[<>]')),
  version integer not null default 1 check(version>0),
  resolved_at timestamptz, resolved_by uuid references auth.users(id) on delete restrict, verified_at timestamptz, verified_by uuid references auth.users(id) on delete restrict,
  closed_at timestamptz, closed_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  foreign key (school_id,asset_id) references public.assets(school_id,id) on delete restrict,
  foreign key (school_id,location_id) references public.school_locations(school_id,id) on delete restrict,
  foreign key (school_id,safety_finding_id) references public.safety_findings(school_id,id) on delete restrict,
  foreign key (reported_by,school_id) references public.school_members(id,school_id) on delete restrict,
  foreign key (assigned_to,school_id) references public.school_members(id,school_id) on delete restrict,
  unique(school_id,id), unique(school_id,reference_number),
  check(asset_id is not null or location_id is not null),
  check((visibility='restricted') or safety_finding_id is null or visibility='standard'),
  check((status='archived')=(archived_at is not null and archived_by is not null))
);
create index maintenance_requests_list_idx on public.maintenance_requests(school_id,status,priority,created_at desc) where archived_at is null;
create index maintenance_requests_assignee_idx on public.maintenance_requests(school_id,assigned_to,status) where archived_at is null;

create table public.maintenance_work_orders (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, maintenance_request_id uuid not null,
  reference_number text not null, title text not null check(char_length(btrim(title)) between 3 and 140 and title !~ '[<>]'),
  instructions text not null check(char_length(btrim(instructions)) between 5 and 2000 and instructions !~ '[<>]'),
  assigned_to uuid, status public.work_order_status not null default 'planned', planned_for timestamptz, due_at timestamptz,
  completion_summary text check(completion_summary is null or (char_length(btrim(completion_summary)) between 3 and 1500 and completion_summary !~ '[<>]')),
  version integer not null default 1 check(version>0), started_at timestamptz, completed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id,maintenance_request_id) references public.maintenance_requests(school_id,id) on delete restrict,
  foreign key (assigned_to,school_id) references public.school_members(id,school_id) on delete restrict,
  unique(school_id,id), unique(school_id,reference_number)
);
create unique index maintenance_one_active_work_order_uidx on public.maintenance_work_orders(school_id,maintenance_request_id) where status in ('planned','assigned','in_progress','on_hold');
create index maintenance_work_orders_request_idx on public.maintenance_work_orders(school_id,maintenance_request_id,created_at desc);

create table public.maintenance_updates (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, maintenance_request_id uuid not null, work_order_id uuid,
  update_type public.maintenance_update_type not null, body text not null check(char_length(btrim(body)) between 2 and 2000 and body !~ '[<>]'),
  from_status public.maintenance_status, to_status public.maintenance_status,
  created_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
  foreign key (school_id,maintenance_request_id) references public.maintenance_requests(school_id,id) on delete restrict,
  foreign key (school_id,work_order_id) references public.maintenance_work_orders(school_id,id) on delete restrict,
  unique(school_id,id)
);
create index maintenance_updates_request_idx on public.maintenance_updates(school_id,maintenance_request_id,created_at desc);

create trigger asset_categories_updated before update on public.asset_categories for each row execute function private.set_updated_at();
create trigger assets_updated before update on public.assets for each row execute function private.set_updated_at();
create trigger inventory_counts_updated before update on public.inventory_counts for each row execute function private.set_updated_at();
create trigger maintenance_requests_updated before update on public.maintenance_requests for each row execute function private.set_updated_at();
create trigger maintenance_work_orders_updated before update on public.maintenance_work_orders for each row execute function private.set_updated_at();

create function private.prevent_phase_four_c_delete() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'phase_four_c_records_cannot_be_deleted' using errcode='42501'; end $$;
create trigger asset_categories_no_delete before delete on public.asset_categories for each row execute function private.prevent_phase_four_c_delete();
create trigger assets_no_delete before delete on public.assets for each row execute function private.prevent_phase_four_c_delete();
create trigger asset_assignments_no_delete before delete on public.asset_assignments for each row execute function private.prevent_phase_four_c_delete();
create trigger asset_status_history_no_delete before delete on public.asset_status_history for each row execute function private.prevent_phase_four_c_delete();
create trigger inventory_counts_no_delete before delete on public.inventory_counts for each row execute function private.prevent_phase_four_c_delete();
create trigger inventory_items_no_delete before delete on public.inventory_count_items for each row execute function private.prevent_phase_four_c_delete();
create trigger maintenance_requests_no_delete before delete on public.maintenance_requests for each row execute function private.prevent_phase_four_c_delete();
create trigger maintenance_work_orders_no_delete before delete on public.maintenance_work_orders for each row execute function private.prevent_phase_four_c_delete();
create trigger maintenance_updates_no_delete before delete on public.maintenance_updates for each row execute function private.prevent_phase_four_c_delete();

create function private.can_view_inventory(target_id uuid,target_school_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.has_school_permission(target_school_id,'inventory.view') and exists(select 1 from public.inventory_counts c where c.id=target_id and c.school_id=target_school_id and (c.assigned_to=private.active_school_member(target_school_id,auth.uid()) or private.has_school_permission(target_school_id,'inventory.create') or private.has_school_permission(target_school_id,'inventory.review') or private.has_school_permission(target_school_id,'inventory.complete')))
$$;
create function private.can_view_maintenance(target_id uuid,target_school_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.has_school_permission(target_school_id,'maintenance_requests.view') and exists(select 1 from public.maintenance_requests r where r.id=target_id and r.school_id=target_school_id and (r.visibility='standard' or private.has_school_permission(target_school_id,'maintenance_restricted.view')) and (r.reported_by=private.active_school_member(target_school_id,auth.uid()) or r.assigned_to=private.active_school_member(target_school_id,auth.uid()) or private.has_school_permission(target_school_id,'maintenance_requests.triage') or private.has_school_permission(target_school_id,'maintenance_requests.assign') or private.has_school_permission(target_school_id,'maintenance_requests.verify') or private.has_school_permission(target_school_id,'maintenance_requests.close')))
$$;

create function public.save_asset_category(target_id uuid,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('asset_categories.manage'); rid uuid:=coalesce(target_id,gen_random_uuid());
begin
 if payload-(array['name','code','description','status']) <> '{}'::jsonb or payload->>'name' is null or payload->>'code' is null then raise exception 'invalid_asset_category_payload' using errcode='22023'; end if;
 if target_id is null then insert into public.asset_categories(id,school_id,name,code,description,created_by) values(rid,s,btrim(payload->>'name'),upper(btrim(payload->>'code')),nullif(btrim(payload->>'description'),''),auth.uid());
 else update public.asset_categories set name=btrim(payload->>'name'),code=upper(btrim(payload->>'code')),description=nullif(btrim(payload->>'description'),''),status=coalesce((payload->>'status')::public.asset_record_status,status) where id=target_id and school_id=s and archived_at is null; if not found then raise exception 'asset_category_not_found' using errcode='P0002'; end if; end if;
 perform private.write_audit(s,case when target_id is null then 'asset_category.created' else 'asset_category.updated' end,'asset_category',rid,'{}'); return rid;
end $$;
create function public.archive_asset_category(target_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('asset_categories.manage'); begin
 if exists(select 1 from public.assets where school_id=s and category_id=target_id and archived_at is null) then raise exception 'asset_category_in_use' using errcode='23503'; end if;
 update public.asset_categories set status='archived',archived_at=now(),archived_by=auth.uid() where id=target_id and school_id=s and archived_at is null; if not found then raise exception 'asset_category_not_found' using errcode='P0002'; end if; perform private.write_audit(s,'asset_category.archived','asset_category',target_id,'{}');
end $$;

create function public.create_asset(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('assets.create'); rid uuid:=gen_random_uuid();
begin
 if payload-(array['category_id','asset_number','name','description','serial_number','acquired_on','condition','criticality','current_location_id','notes']) <> '{}'::jsonb or payload->>'category_id' is null or payload->>'asset_number' is null or payload->>'name' is null then raise exception 'invalid_asset_payload' using errcode='22023'; end if;
 insert into public.assets(id,school_id,category_id,asset_number,name,description,serial_number,acquired_on,condition,criticality,current_location_id,notes,created_by)
 values(rid,s,(payload->>'category_id')::uuid,upper(btrim(payload->>'asset_number')),btrim(payload->>'name'),nullif(btrim(payload->>'description'),''),nullif(btrim(payload->>'serial_number'),''),nullif(payload->>'acquired_on','')::date,coalesce(nullif(payload->>'condition','')::public.asset_condition,'good'),coalesce(nullif(payload->>'criticality','')::public.asset_criticality,'medium'),nullif(payload->>'current_location_id','')::uuid,nullif(btrim(payload->>'notes'),''),auth.uid());
 insert into public.asset_status_history(school_id,asset_id,to_status,reason,changed_by) values(s,rid,'operational','إنشاء الأصل',auth.uid()); perform private.write_audit(s,'asset.created','asset',rid,jsonb_build_object('asset_number',upper(btrim(payload->>'asset_number')))); return rid;
end $$;
create function public.update_asset(target_id uuid,expected_version integer,payload jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('assets.update'); begin
 if payload-(array['category_id','name','description','serial_number','acquired_on','criticality','notes']) <> '{}'::jsonb then raise exception 'protected_asset_field' using errcode='22023'; end if;
 update public.assets set category_id=coalesce(nullif(payload->>'category_id','')::uuid,category_id),name=coalesce(nullif(btrim(payload->>'name'),''),name),description=case when payload?'description' then nullif(btrim(payload->>'description'),'') else description end,serial_number=case when payload?'serial_number' then nullif(btrim(payload->>'serial_number'),'') else serial_number end,acquired_on=case when payload?'acquired_on' then nullif(payload->>'acquired_on','')::date else acquired_on end,criticality=coalesce(nullif(payload->>'criticality','')::public.asset_criticality,criticality),notes=case when payload?'notes' then nullif(btrim(payload->>'notes'),'') else notes end,version=version+1 where id=target_id and school_id=s and archived_at is null and version=expected_version;
 if not found then if exists(select 1 from public.assets where id=target_id and school_id=s) then raise exception 'asset_version_conflict' using errcode='40001'; else raise exception 'asset_not_found' using errcode='P0002'; end if; end if; perform private.write_audit(s,'asset.updated','asset',target_id,'{}'); return expected_version+1;
end $$;

create function public.assign_asset(target_id uuid,expected_version integer,payload jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('assets.assign'); r public.assets; k public.asset_assignment_type; old_id uuid; member uuid; staff_target uuid; classroom uuid; location uuid;
begin
 if payload-(array['assignment_type','target_id','location_id','due_at','note']) <> '{}'::jsonb then raise exception 'invalid_assignment_payload' using errcode='22023'; end if; k:=(payload->>'assignment_type')::public.asset_assignment_type;
 select * into r from public.assets where id=target_id and school_id=s and archived_at is null for update; if not found then raise exception 'asset_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'asset_version_conflict' using errcode='40001'; end if; if r.operational_status in ('retired','missing','archived') then raise exception 'asset_not_assignable' using errcode='23514'; end if;
 member:=case when k='member' then (payload->>'target_id')::uuid end; staff_target:=case when k='staff' then (payload->>'target_id')::uuid end; classroom:=case when k='classroom' then (payload->>'target_id')::uuid end; location:=case when k='location' then (payload->>'target_id')::uuid else nullif(payload->>'location_id','')::uuid end;
 update public.asset_assignments set status='transferred',returned_at=now(),returned_by=auth.uid(),condition_at_return=r.condition,return_note='نقل العهدة' where school_id=s and asset_id=target_id and status='active' returning id into old_id;
 insert into public.asset_assignments(school_id,asset_id,assignment_type,member_id,staff_id,classroom_id,location_id,due_at,condition_at_assignment,note,assigned_by) values(s,target_id,k,member,staff_target,classroom,case when k='location' then (payload->>'target_id')::uuid else location end,nullif(payload->>'due_at','')::timestamptz,r.condition,nullif(btrim(payload->>'note'),''),auth.uid());
 update public.assets set current_custodian_member_id=member,current_classroom_id=classroom,current_location_id=coalesce(location,current_location_id),version=version+1 where id=target_id;
 perform private.write_audit(s,case when old_id is null then 'asset.assigned' else 'asset.transferred' end,'asset',target_id,jsonb_build_object('assignment_type',k)); return expected_version+1;
end $$;
create function public.return_asset(target_id uuid,expected_version integer,return_condition public.asset_condition,return_note_input text) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('assets.return'); r public.assets; begin
 select * into r from public.assets where id=target_id and school_id=s and archived_at is null for update; if not found then raise exception 'asset_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'asset_version_conflict' using errcode='40001'; end if;
 update public.asset_assignments set status='returned',returned_at=now(),returned_by=auth.uid(),condition_at_return=return_condition,return_note=nullif(btrim(return_note_input),'') where school_id=s and asset_id=target_id and status='active'; if not found then raise exception 'active_assignment_not_found' using errcode='P0002'; end if;
 update public.assets set current_custodian_member_id=null,current_classroom_id=null,condition=return_condition,version=version+1 where id=target_id; perform private.write_audit(s,'asset.returned','asset',target_id,'{}'); return expected_version+1;
end $$;
create function public.transition_asset_status(target_id uuid,expected_version integer,action text,reason text) returns integer language plpgsql security definer set search_path='' as $$
declare perm text:=case when action='mark_missing' then 'assets.mark-missing' when action in ('recover','operational','partially_operational','out_of_service','under_maintenance') then 'assets.change-status' when action='retire' then 'assets.retire' when action='archive' then 'assets.archive' end; s uuid; r public.assets; next_status public.asset_operational_status;
begin
 if perm is null or reason is null or char_length(btrim(reason))<3 then raise exception 'invalid_asset_transition' using errcode='22023'; end if; s:=private.require_school_permission(perm);
 select * into r from public.assets where id=target_id and school_id=s for update; if not found then raise exception 'asset_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'asset_version_conflict' using errcode='40001'; end if;
 next_status:=(case action when 'mark_missing' then 'missing' when 'recover' then 'operational' when 'operational' then 'operational' when 'partially_operational' then 'partially_operational' when 'out_of_service' then 'out_of_service' when 'under_maintenance' then 'under_maintenance' when 'retire' then 'retired' when 'archive' then 'archived' end)::public.asset_operational_status;
 if (action='recover' and r.operational_status<>'missing') or (action='archive' and r.operational_status<>'retired') or (r.operational_status='archived') then raise exception 'invalid_asset_transition' using errcode='23514'; end if;
 if next_status in ('missing','retired','archived') then update public.asset_assignments set status='cancelled',returned_at=now(),returned_by=auth.uid(),condition_at_return=r.condition,return_note='إنهاء تلقائي مع تغير حالة الأصل' where school_id=s and asset_id=target_id and status='active'; end if;
 update public.assets set operational_status=next_status,current_custodian_member_id=case when next_status in ('missing','retired','archived') then null else current_custodian_member_id end,current_classroom_id=case when next_status in ('missing','retired','archived') then null else current_classroom_id end,archived_at=case when next_status='archived' then now() else archived_at end,archived_by=case when next_status='archived' then auth.uid() else archived_by end,version=version+1 where id=target_id;
 insert into public.asset_status_history(school_id,asset_id,from_status,to_status,reason,changed_by) values(s,target_id,r.operational_status,next_status,btrim(reason),auth.uid()); perform private.write_audit(s,'asset.status_changed','asset',target_id,jsonb_build_object('from_status',r.operational_status,'to_status',next_status)); return expected_version+1;
end $$;

create function public.create_inventory_count(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('inventory.create'); rid uuid:=gen_random_uuid(); ref text; scope_value public.inventory_scope; assignee uuid;
begin
 if payload-(array['title','scope','location_id','category_id','assigned_to','scheduled_for','notes']) <> '{}'::jsonb or payload->>'title' is null or payload->>'assigned_to' is null then raise exception 'invalid_inventory_payload' using errcode='22023'; end if;
 scope_value:=(payload->>'scope')::public.inventory_scope; assignee:=(payload->>'assigned_to')::uuid;
 if not exists(select 1 from public.school_members where id=assignee and school_id=s and status='active') then raise exception 'inventory_assignee_invalid' using errcode='23503'; end if;
 ref:='INV-'||to_char(current_date,'YYYY')||'-'||lpad((coalesce((select count(*) from public.inventory_counts where school_id=s),0)+1)::text,4,'0');
 insert into public.inventory_counts(id,school_id,reference_number,title,scope,location_id,category_id,assigned_to,scheduled_for,notes,created_by)
 values(rid,s,ref,btrim(payload->>'title'),scope_value,nullif(payload->>'location_id','')::uuid,nullif(payload->>'category_id','')::uuid,assignee,coalesce(nullif(payload->>'scheduled_for','')::date,current_date),nullif(btrim(payload->>'notes'),''),auth.uid());
 insert into public.inventory_count_items(school_id,inventory_count_id,asset_id,expected_location_id,expected_condition)
 select s,rid,a.id,a.current_location_id,a.condition from public.assets a where a.school_id=s and a.archived_at is null and a.operational_status not in ('retired','archived') and (scope_value='school' or (scope_value='location' and a.current_location_id=nullif(payload->>'location_id','')::uuid) or (scope_value='category' and a.category_id=nullif(payload->>'category_id','')::uuid));
 perform private.write_audit(s,'inventory.created','inventory_count',rid,jsonb_build_object('scope',scope_value,'snapshot_at',now())); return rid;
end $$;
create function public.start_inventory_count(target_id uuid,expected_version integer) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('inventory.execute'); actor uuid:=private.active_school_member(s,auth.uid()); begin
 update public.inventory_counts set status='in_progress',started_at=now(),version=version+1 where id=target_id and school_id=s and status='scheduled' and version=expected_version and (assigned_to=actor or private.has_school_permission(s,'inventory.review')); if not found then raise exception 'invalid_inventory_start' using errcode='40001'; end if; perform private.write_audit(s,'inventory.started','inventory_count',target_id,'{}'); return expected_version+1;
end $$;
create function public.save_inventory_results(target_id uuid,expected_version integer,results jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('inventory.execute'); c public.inventory_counts; row_value jsonb; result_value public.inventory_result; begin
 if jsonb_typeof(results)<>'array' then raise exception 'invalid_inventory_results' using errcode='22023'; end if;
 select * into c from public.inventory_counts where id=target_id and school_id=s for update; if not found then raise exception 'inventory_not_found' using errcode='P0002'; end if; if c.version<>expected_version then raise exception 'inventory_version_conflict' using errcode='40001'; end if; if c.status<>'in_progress' or (c.assigned_to<>private.active_school_member(s,auth.uid()) and not private.has_school_permission(s,'inventory.review')) then raise exception 'inventory_not_editable' using errcode='42501'; end if;
 for row_value in select value from jsonb_array_elements(results) loop
  if row_value-(array['item_id','result','observed_location_id','observed_condition','note']) <> '{}'::jsonb then raise exception 'invalid_inventory_item_payload' using errcode='22023'; end if; result_value:=(row_value->>'result')::public.inventory_result;
  update public.inventory_count_items set result=result_value,observed_location_id=nullif(row_value->>'observed_location_id','')::uuid,observed_condition=nullif(row_value->>'observed_condition','')::public.asset_condition,note=nullif(btrim(row_value->>'note'),''),resolution=(case when result_value='found_matched' then 'not_required' else 'pending' end)::public.inventory_resolution,resolved_at=case when result_value='found_matched' then now() else null end,resolved_by=case when result_value='found_matched' then auth.uid() else null end,checked_at=now(),checked_by=auth.uid() where id=(row_value->>'item_id')::uuid and inventory_count_id=target_id and school_id=s;
  if not found then raise exception 'inventory_item_not_found' using errcode='P0002'; end if;
 end loop;
 update public.inventory_counts set version=version+1 where id=target_id; perform private.write_audit(s,'inventory.results_saved','inventory_count',target_id,jsonb_build_object('items',jsonb_array_length(results))); return expected_version+1;
end $$;
create function public.resolve_inventory_difference(target_inventory_id uuid,target_item_id uuid,expected_version integer,decision public.inventory_resolution,reason text) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('inventory.review'); c public.inventory_counts; item public.inventory_count_items; begin
 if decision in ('pending','not_required') or reason is null or char_length(btrim(reason))<3 then raise exception 'invalid_inventory_resolution' using errcode='22023'; end if;
 select * into c from public.inventory_counts where id=target_inventory_id and school_id=s for update; if not found then raise exception 'inventory_not_found' using errcode='P0002'; end if; if c.version<>expected_version then raise exception 'inventory_version_conflict' using errcode='40001'; end if; if c.status not in ('submitted','reviewed') then raise exception 'inventory_not_reviewable' using errcode='23514'; end if;
 select * into item from public.inventory_count_items where id=target_item_id and inventory_count_id=target_inventory_id and school_id=s for update; if not found or item.result in ('not_checked','found_matched') then raise exception 'inventory_difference_not_found' using errcode='P0002'; end if;
 if decision='location_updated' then if item.observed_location_id is null then raise exception 'observed_location_required' using errcode='23514'; end if; update public.assets set current_location_id=item.observed_location_id,version=version+1 where id=item.asset_id and school_id=s;
 elsif decision='condition_updated' then if item.observed_condition is null then raise exception 'observed_condition_required' using errcode='23514'; end if; update public.assets set condition=item.observed_condition,version=version+1 where id=item.asset_id and school_id=s;
 elsif decision='marked_missing' then insert into public.asset_status_history(school_id,asset_id,from_status,to_status,reason,changed_by) select s,item.asset_id,operational_status,'missing',btrim(reason),auth.uid() from public.assets where id=item.asset_id and school_id=s; update public.asset_assignments set status='cancelled',returned_at=now(),returned_by=auth.uid(),return_note='إنهاء العهدة بسبب فرق جرد معتمد' where school_id=s and asset_id=item.asset_id and status='active'; update public.assets set operational_status='missing',current_custodian_member_id=null,current_classroom_id=null,version=version+1 where id=item.asset_id and school_id=s and operational_status<>'archived';
 end if;
 update public.inventory_count_items set resolution=decision,resolution_reason=btrim(reason),resolved_at=now(),resolved_by=auth.uid() where id=target_item_id; update public.inventory_counts set status='reviewed',reviewed_at=coalesce(reviewed_at,now()),reviewed_by=coalesce(reviewed_by,auth.uid()),version=version+1 where id=target_inventory_id; perform private.write_audit(s,'inventory.difference_resolved','inventory_count',target_inventory_id,jsonb_build_object('item_id',target_item_id,'decision',decision)); return expected_version+1;
end $$;
create function public.transition_inventory_count(target_id uuid,expected_version integer,action text,reason text default null) returns integer language plpgsql security definer set search_path='' as $$
declare perm text:=case when action='submit' then 'inventory.submit' when action in ('return','review') then 'inventory.review' when action in ('complete','cancel') then 'inventory.complete' when action='archive' then 'inventory.archive' end; s uuid; c public.inventory_counts; next_status public.inventory_status; begin
 if perm is null then raise exception 'invalid_inventory_action' using errcode='22023'; end if; s:=private.require_school_permission(perm); select * into c from public.inventory_counts where id=target_id and school_id=s for update; if not found then raise exception 'inventory_not_found' using errcode='P0002'; end if; if c.version<>expected_version then raise exception 'inventory_version_conflict' using errcode='40001'; end if;
 if action='submit' then if c.status<>'in_progress' or exists(select 1 from public.inventory_count_items where inventory_count_id=target_id and result='not_checked') then raise exception 'inventory_incomplete' using errcode='23514'; end if; next_status:='submitted';
 elsif action='return' then if c.status not in ('submitted','reviewed') or reason is null then raise exception 'return_reason_required' using errcode='23514'; end if; next_status:='in_progress';
 elsif action='review' then if c.status<>'submitted' then raise exception 'inventory_not_submitted' using errcode='23514'; end if; next_status:='reviewed';
 elsif action='complete' then if c.status<>'reviewed' or exists(select 1 from public.inventory_count_items where inventory_count_id=target_id and resolution='pending') then raise exception 'inventory_differences_unresolved' using errcode='23514'; end if; next_status:='completed';
 elsif action='cancel' then if c.status not in ('scheduled','in_progress') or reason is null then raise exception 'cancel_reason_required' using errcode='23514'; end if; next_status:='cancelled';
 else if c.status not in ('completed','cancelled') then raise exception 'inventory_archive_requires_terminal' using errcode='23514'; end if; next_status:='archived'; end if;
 update public.inventory_counts set status=next_status,submitted_at=case when action='submit' then now() when action='return' then null else submitted_at end,reviewed_at=case when action='review' then now() when action='return' then null else reviewed_at end,reviewed_by=case when action='review' then auth.uid() when action='return' then null else reviewed_by end,completed_at=case when action='complete' then now() else completed_at end,completed_by=case when action='complete' then auth.uid() else completed_by end,archived_at=case when action='archive' then now() else archived_at end,archived_by=case when action='archive' then auth.uid() else archived_by end,notes=case when reason is not null then concat_ws(E'\n',notes,btrim(reason)) else notes end,version=version+1 where id=target_id; perform private.write_audit(s,'inventory.'||action,'inventory_count',target_id,jsonb_build_object('from_status',c.status,'to_status',next_status)); return expected_version+1;
end $$;

create function public.create_maintenance_request(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('maintenance_requests.create'); rid uuid:=gen_random_uuid(); reporter uuid:=private.active_school_member(s,auth.uid()); ref text; visibility_value public.maintenance_visibility:=coalesce(nullif(payload->>'visibility','')::public.maintenance_visibility,'standard'); finding uuid:=nullif(payload->>'safety_finding_id','')::uuid;
begin
 if payload-(array['title','description','request_type','priority','visibility','asset_id','location_id','safety_finding_id']) <> '{}'::jsonb or payload->>'title' is null or payload->>'description' is null or payload->>'request_type' is null then raise exception 'invalid_maintenance_payload' using errcode='22023'; end if;
 if visibility_value='restricted' and not private.has_school_permission(s,'maintenance_restricted.manage') then raise exception 'restricted_maintenance_denied' using errcode='42501'; end if;
 if finding is not null and not private.can_view_safety_finding(finding,s) then raise exception 'safety_finding_not_available' using errcode='42501'; end if;
 ref:='MNT-'||to_char(current_date,'YYYY')||'-'||lpad((coalesce((select count(*) from public.maintenance_requests where school_id=s),0)+1)::text,4,'0');
 insert into public.maintenance_requests(id,school_id,reference_number,title,description,request_type,priority,visibility,asset_id,location_id,safety_finding_id,reported_by,created_by)
 values(rid,s,ref,btrim(payload->>'title'),btrim(payload->>'description'),(payload->>'request_type')::public.maintenance_request_type,coalesce(nullif(payload->>'priority','')::public.maintenance_priority,'medium'),visibility_value,nullif(payload->>'asset_id','')::uuid,nullif(payload->>'location_id','')::uuid,finding,reporter,auth.uid());
 insert into public.maintenance_updates(school_id,maintenance_request_id,update_type,body,to_status,created_by) values(s,rid,'note','تم تسجيل البلاغ','reported',auth.uid()); perform private.write_audit(s,'maintenance_request.created','maintenance_request',rid,jsonb_build_object('reference_number',ref)); return rid;
end $$;
create function public.triage_maintenance_request(target_id uuid,expected_version integer,payload jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('maintenance_requests.triage'); r public.maintenance_requests; begin
 if payload-(array['request_type','priority','due_at','requires_out_of_service','note']) <> '{}'::jsonb then raise exception 'invalid_triage_payload' using errcode='22023'; end if; select * into r from public.maintenance_requests where id=target_id and school_id=s for update; if not found then raise exception 'maintenance_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'maintenance_version_conflict' using errcode='40001'; end if; if r.status<>'reported' then raise exception 'maintenance_not_reported' using errcode='23514'; end if;
 update public.maintenance_requests set request_type=coalesce(nullif(payload->>'request_type','')::public.maintenance_request_type,request_type),priority=coalesce(nullif(payload->>'priority','')::public.maintenance_priority,priority),due_at=nullif(payload->>'due_at','')::timestamptz,requires_out_of_service=coalesce((payload->>'requires_out_of_service')::boolean,false),status='triaged',version=version+1 where id=target_id; insert into public.maintenance_updates(school_id,maintenance_request_id,update_type,body,from_status,to_status,created_by) values(s,target_id,'decision',coalesce(nullif(btrim(payload->>'note'),''),'تم فرز البلاغ'),r.status,'triaged',auth.uid()); perform private.write_audit(s,'maintenance_request.triaged','maintenance_request',target_id,'{}'); return expected_version+1;
end $$;
create function public.assign_maintenance_request(target_id uuid,expected_version integer,assignee uuid,due_date timestamptz default null) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('maintenance_requests.assign'); r public.maintenance_requests; begin
 if not exists(select 1 from public.school_members where id=assignee and school_id=s and status='active') then raise exception 'maintenance_assignee_invalid' using errcode='23503'; end if; select * into r from public.maintenance_requests where id=target_id and school_id=s for update; if not found then raise exception 'maintenance_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'maintenance_version_conflict' using errcode='40001'; end if; if r.status not in ('triaged','assigned','on_hold') then raise exception 'maintenance_not_assignable' using errcode='23514'; end if;
 update public.maintenance_requests set assigned_to=assignee,due_at=coalesce(due_date,due_at),status='assigned',version=version+1 where id=target_id; insert into public.maintenance_updates(school_id,maintenance_request_id,update_type,body,from_status,to_status,created_by) values(s,target_id,'decision','تم إسناد البلاغ',r.status,'assigned',auth.uid()); perform private.write_audit(s,'maintenance_request.assigned','maintenance_request',target_id,jsonb_build_object('assigned_to',assignee)); return expected_version+1;
end $$;
create function public.add_maintenance_update(target_id uuid,body text,kind public.maintenance_update_type default 'note') returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('maintenance_requests.update'); rid uuid:=gen_random_uuid(); begin if not private.can_view_maintenance(target_id,s) or body is null then raise exception 'maintenance_not_found' using errcode='P0002'; end if; insert into public.maintenance_updates(id,school_id,maintenance_request_id,update_type,body,created_by) values(rid,s,target_id,kind,btrim(body),auth.uid()); perform private.write_audit(s,'maintenance_request.update_added','maintenance_request',target_id,jsonb_build_object('update_id',rid)); return rid; end $$;
create function public.transition_maintenance_request(target_id uuid,expected_version integer,action text,summary text) returns integer language plpgsql security definer set search_path='' as $$
declare perm text:=case when action='resolve' then 'maintenance_requests.resolve' when action in ('verify','verification_failed') then 'maintenance_requests.verify' when action in ('close','cancel') then 'maintenance_requests.close' when action='reopen' then 'maintenance_requests.reopen' when action='archive' then 'maintenance_requests.archive' end; s uuid; r public.maintenance_requests; next_status public.maintenance_status; kind public.maintenance_update_type:='decision'::public.maintenance_update_type; begin
 if perm is null then raise exception 'invalid_maintenance_action' using errcode='22023'; end if; s:=private.require_school_permission(perm); select * into r from public.maintenance_requests where id=target_id and school_id=s for update; if not found then raise exception 'maintenance_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'maintenance_version_conflict' using errcode='40001'; end if;
 if action='resolve' then if r.status not in ('assigned','in_progress','on_hold') or summary is null then raise exception 'resolution_summary_required' using errcode='23514'; end if; next_status:='resolved'; kind:='progress';
 elsif action='verify' then if r.status<>'resolved' or summary is null or (r.assigned_to=private.active_school_member(s,auth.uid()) and r.priority in ('high','urgent') and not private.has_school_permission(s,'maintenance_requests.close')) then raise exception 'verification_separation_required' using errcode='42501'; end if; next_status:='verified'; kind:='verification';
 elsif action='verification_failed' then if r.status not in ('resolved','verified') or summary is null then raise exception 'verification_reason_required' using errcode='23514'; end if; next_status:='in_progress'; kind:='verification';
 elsif action='close' then if r.status<>'verified' then raise exception 'maintenance_not_verified' using errcode='23514'; end if; next_status:='closed';
 elsif action='reopen' then if r.status not in ('closed','verified') or summary is null then raise exception 'reopen_reason_required' using errcode='23514'; end if; next_status:='in_progress';
 elsif action='cancel' then if r.status in ('closed','archived') or summary is null then raise exception 'cancel_reason_required' using errcode='23514'; end if; next_status:='cancelled';
 else if r.status not in ('closed','cancelled') then raise exception 'maintenance_archive_requires_terminal' using errcode='23514'; end if; next_status:='archived'; end if;
 update public.maintenance_requests set status=next_status,resolution_summary=case when action='resolve' then btrim(summary) when action in ('verification_failed','reopen') then null else resolution_summary end,resolved_at=case when action='resolve' then now() when action in ('verification_failed','reopen') then null else resolved_at end,resolved_by=case when action='resolve' then auth.uid() when action in ('verification_failed','reopen') then null else resolved_by end,verification_summary=case when action='verify' then btrim(summary) when action in ('verification_failed','reopen') then null else verification_summary end,verified_at=case when action='verify' then now() when action in ('verification_failed','reopen') then null else verified_at end,verified_by=case when action='verify' then auth.uid() when action in ('verification_failed','reopen') then null else verified_by end,closed_at=case when action='close' then now() when action='reopen' then null else closed_at end,closed_by=case when action='close' then auth.uid() when action='reopen' then null else closed_by end,archived_at=case when action='archive' then now() else archived_at end,archived_by=case when action='archive' then auth.uid() else archived_by end,version=version+1 where id=target_id;
 insert into public.maintenance_updates(school_id,maintenance_request_id,update_type,body,from_status,to_status,created_by) values(s,target_id,kind,coalesce(nullif(btrim(summary),''),'تم '||action),r.status,next_status,auth.uid()); perform private.write_audit(s,'maintenance_request.'||action,'maintenance_request',target_id,jsonb_build_object('from_status',r.status,'to_status',next_status)); return expected_version+1;
end $$;

create function public.create_maintenance_work_order(target_request_id uuid,expected_request_version integer,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('maintenance_work_orders.create'); r public.maintenance_requests; rid uuid:=gen_random_uuid(); ref text; assignee uuid:=nullif(payload->>'assigned_to','')::uuid; begin
 if payload-(array['title','instructions','assigned_to','planned_for','due_at']) <> '{}'::jsonb or payload->>'title' is null or payload->>'instructions' is null then raise exception 'invalid_work_order_payload' using errcode='22023'; end if; select * into r from public.maintenance_requests where id=target_request_id and school_id=s for update; if not found then raise exception 'maintenance_not_found' using errcode='P0002'; end if; if r.version<>expected_request_version then raise exception 'maintenance_version_conflict' using errcode='40001'; end if; if r.status not in ('assigned','in_progress','on_hold') then raise exception 'work_order_request_invalid' using errcode='23514'; end if;
 ref:='WO-'||to_char(current_date,'YYYY')||'-'||lpad((coalesce((select count(*) from public.maintenance_work_orders where school_id=s),0)+1)::text,4,'0'); insert into public.maintenance_work_orders(id,school_id,maintenance_request_id,reference_number,title,instructions,assigned_to,status,planned_for,due_at,created_by) values(rid,s,target_request_id,ref,btrim(payload->>'title'),btrim(payload->>'instructions'),assignee,case when assignee is null then 'planned'::public.work_order_status else 'assigned'::public.work_order_status end,nullif(payload->>'planned_for','')::timestamptz,nullif(payload->>'due_at','')::timestamptz,auth.uid()); update public.maintenance_requests set version=version+1 where id=target_request_id; insert into public.maintenance_updates(school_id,maintenance_request_id,work_order_id,update_type,body,created_by) values(s,target_request_id,rid,'decision','تم إنشاء أمر العمل '||ref,auth.uid()); perform private.write_audit(s,'maintenance_work_order.created','maintenance_work_order',rid,jsonb_build_object('request_id',target_request_id)); return rid;
end $$;
create function public.transition_maintenance_work_order(target_id uuid,expected_version integer,action text,summary text default null) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('maintenance_work_orders.update'); w public.maintenance_work_orders; r public.maintenance_requests; next_status public.work_order_status; request_status public.maintenance_status; begin
 select * into w from public.maintenance_work_orders where id=target_id and school_id=s for update; if not found then raise exception 'work_order_not_found' using errcode='P0002'; end if; if w.version<>expected_version then raise exception 'work_order_version_conflict' using errcode='40001'; end if; select * into r from public.maintenance_requests where id=w.maintenance_request_id for update;
 if action='start' and w.status in ('planned','assigned') then next_status:='in_progress'; request_status:='in_progress'; elsif action='hold' and w.status='in_progress' and summary is not null then next_status:='on_hold'; request_status:='on_hold'; elsif action='resume' and w.status='on_hold' then next_status:='in_progress'; request_status:='in_progress'; elsif action='complete' and w.status='in_progress' and summary is not null then next_status:='completed'; request_status:='in_progress'; elsif action='cancel' and w.status in ('planned','assigned','on_hold') and summary is not null then next_status:='cancelled'; request_status:=r.status; else raise exception 'invalid_work_order_transition' using errcode='23514'; end if;
 update public.maintenance_work_orders set status=next_status,completion_summary=case when action='complete' then btrim(summary) else completion_summary end,started_at=case when action='start' then now() else started_at end,completed_at=case when action='complete' then now() else completed_at end,version=version+1 where id=target_id; update public.maintenance_requests set status=request_status,version=version+1 where id=w.maintenance_request_id; insert into public.maintenance_updates(school_id,maintenance_request_id,work_order_id,update_type,body,from_status,to_status,created_by) values(s,w.maintenance_request_id,target_id,case when action='hold' then 'hold'::public.maintenance_update_type else 'progress' end,coalesce(nullif(btrim(summary),''),'تم تحديث أمر العمل'),r.status,request_status,auth.uid()); perform private.write_audit(s,'maintenance_work_order.'||action,'maintenance_work_order',target_id,'{}'); return expected_version+1;
end $$;

insert into public.permissions(key,description) values
 ('asset_categories.view','عرض تصنيفات الأصول'),('asset_categories.manage','إدارة تصنيفات الأصول'),
 ('assets.view','عرض الأصول'),('assets.create','إنشاء أصل'),('assets.update','تعديل بيانات الأصل'),('assets.assign','إسناد ونقل العهدة'),('assets.return','استلام العهدة'),('assets.change-status','تغيير حالة الأصل'),('assets.mark-missing','تسجيل الأصل مفقودًا'),('assets.retire','إحالة الأصل للتقاعد'),('assets.archive','أرشفة الأصل'),
 ('inventory.view','عرض عمليات الجرد'),('inventory.create','إنشاء عملية جرد'),('inventory.execute','تنفيذ الجرد'),('inventory.submit','إرسال الجرد'),('inventory.review','مراجعة فروقات الجرد'),('inventory.complete','إكمال أو إلغاء الجرد'),('inventory.archive','أرشفة الجرد'),
 ('maintenance_requests.view','عرض بلاغات الصيانة'),('maintenance_requests.create','إنشاء بلاغ صيانة'),('maintenance_requests.update','إضافة تحديث للبلاغ'),('maintenance_requests.triage','فرز بلاغ الصيانة'),('maintenance_requests.assign','إسناد بلاغ الصيانة'),('maintenance_requests.resolve','حل بلاغ الصيانة'),('maintenance_requests.verify','التحقق من الحل'),('maintenance_requests.close','إغلاق أو إلغاء البلاغ'),('maintenance_requests.reopen','إعادة فتح البلاغ'),('maintenance_requests.archive','أرشفة البلاغ'),
 ('maintenance_work_orders.create','إنشاء أمر عمل'),('maintenance_work_orders.update','تحديث أمر العمل'),('maintenance_work_orders.complete','إكمال أمر العمل'),
 ('maintenance_restricted.view','عرض بلاغات الصيانة المقيدة'),('maintenance_restricted.manage','إدارة بلاغات الصيانة المقيدة')
on conflict(key) do update set description=excluded.description;

insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key='school-admin' and (p.key like 'assets.%' or p.key like 'asset_categories.%' or p.key like 'inventory.%' or p.key like 'maintenance_%') on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key='school-deputy' and p.key in ('asset_categories.view','assets.view','assets.create','assets.update','assets.assign','assets.return','assets.change-status','assets.mark-missing','inventory.view','inventory.create','inventory.review','inventory.complete','maintenance_requests.view','maintenance_requests.create','maintenance_requests.update','maintenance_requests.triage','maintenance_requests.assign','maintenance_requests.verify','maintenance_requests.close','maintenance_requests.reopen','maintenance_work_orders.create','maintenance_work_orders.update','maintenance_work_orders.complete') on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key in ('assets-officer','assets_officer') and (p.key like 'assets.%' or p.key like 'asset_categories.%' or p.key like 'inventory.%') on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key in ('maintenance-officer','maintenance_officer') and (p.key like 'maintenance_%' or p.key in ('assets.view','assets.change-status','asset_categories.view')) on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key in ('safety-officer','safety_officer') and p.key in ('maintenance_requests.view','maintenance_requests.create','maintenance_requests.update','maintenance_restricted.view','assets.view') on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key in ('teacher','administrative-staff') and p.key in ('maintenance_requests.view','maintenance_requests.create','maintenance_requests.update') on conflict do nothing;

alter table public.asset_categories enable row level security; alter table public.assets enable row level security; alter table public.asset_assignments enable row level security; alter table public.asset_status_history enable row level security; alter table public.inventory_counts enable row level security; alter table public.inventory_count_items enable row level security; alter table public.maintenance_requests enable row level security; alter table public.maintenance_work_orders enable row level security; alter table public.maintenance_updates enable row level security;
create policy asset_categories_select on public.asset_categories for select to authenticated using(private.has_school_permission(school_id,'asset_categories.view') or private.has_school_permission(school_id,'assets.view'));
create policy assets_select on public.assets for select to authenticated using(private.has_school_permission(school_id,'assets.view') or private.has_school_permission(school_id,'maintenance_requests.create'));
create policy asset_assignments_select on public.asset_assignments for select to authenticated using(private.has_school_permission(school_id,'assets.view'));
create policy asset_status_history_select on public.asset_status_history for select to authenticated using(private.has_school_permission(school_id,'assets.view'));
create policy inventory_counts_select on public.inventory_counts for select to authenticated using(private.can_view_inventory(id,school_id));
create policy inventory_items_select on public.inventory_count_items for select to authenticated using(private.can_view_inventory(inventory_count_id,school_id));
create policy maintenance_requests_select on public.maintenance_requests for select to authenticated using(private.can_view_maintenance(id,school_id));
create policy maintenance_work_orders_select on public.maintenance_work_orders for select to authenticated using(private.can_view_maintenance(maintenance_request_id,school_id));
create policy maintenance_updates_select on public.maintenance_updates for select to authenticated using(private.can_view_maintenance(maintenance_request_id,school_id));

drop policy school_locations_select on public.school_locations;
create policy school_locations_select on public.school_locations for select to authenticated using(private.has_school_permission(school_id,'safety_locations.view') or private.has_school_permission(school_id,'safety_inspections.create') or private.has_school_permission(school_id,'maintenance_requests.create') or private.has_school_permission(school_id,'assets.view'));

revoke all on public.asset_categories,public.assets,public.asset_assignments,public.asset_status_history,public.inventory_counts,public.inventory_count_items,public.maintenance_requests,public.maintenance_work_orders,public.maintenance_updates from anon,authenticated;
grant select on public.asset_categories,public.assets,public.asset_assignments,public.asset_status_history,public.inventory_counts,public.inventory_count_items,public.maintenance_requests,public.maintenance_work_orders,public.maintenance_updates to authenticated;
revoke execute on function public.save_asset_category(uuid,jsonb),public.archive_asset_category(uuid),public.create_asset(jsonb),public.update_asset(uuid,integer,jsonb),public.assign_asset(uuid,integer,jsonb),public.return_asset(uuid,integer,public.asset_condition,text),public.transition_asset_status(uuid,integer,text,text),public.create_inventory_count(jsonb),public.start_inventory_count(uuid,integer),public.save_inventory_results(uuid,integer,jsonb),public.resolve_inventory_difference(uuid,uuid,integer,public.inventory_resolution,text),public.transition_inventory_count(uuid,integer,text,text),public.create_maintenance_request(jsonb),public.triage_maintenance_request(uuid,integer,jsonb),public.assign_maintenance_request(uuid,integer,uuid,timestamptz),public.add_maintenance_update(uuid,text,public.maintenance_update_type),public.transition_maintenance_request(uuid,integer,text,text),public.create_maintenance_work_order(uuid,integer,jsonb),public.transition_maintenance_work_order(uuid,integer,text,text) from public,anon;
grant execute on function public.save_asset_category(uuid,jsonb),public.archive_asset_category(uuid),public.create_asset(jsonb),public.update_asset(uuid,integer,jsonb),public.assign_asset(uuid,integer,jsonb),public.return_asset(uuid,integer,public.asset_condition,text),public.transition_asset_status(uuid,integer,text,text),public.create_inventory_count(jsonb),public.start_inventory_count(uuid,integer),public.save_inventory_results(uuid,integer,jsonb),public.resolve_inventory_difference(uuid,uuid,integer,public.inventory_resolution,text),public.transition_inventory_count(uuid,integer,text,text),public.create_maintenance_request(jsonb),public.triage_maintenance_request(uuid,integer,jsonb),public.assign_maintenance_request(uuid,integer,uuid,timestamptz),public.add_maintenance_update(uuid,text,public.maintenance_update_type),public.transition_maintenance_request(uuid,integer,text,text),public.create_maintenance_work_order(uuid,integer,jsonb),public.transition_maintenance_work_order(uuid,integer,text,text) to authenticated;

commit;
