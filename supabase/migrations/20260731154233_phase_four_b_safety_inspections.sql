begin;

create type public.safety_location_type as enum ('building','floor','classroom','laboratory','office','corridor','staircase','yard','gate','cafeteria','restroom','storage','electrical_room','other');
create type public.safety_record_status as enum ('active','inactive','archived');
create type public.safety_template_scope as enum ('general','location_type','specific_location');
create type public.safety_template_status as enum ('draft','active','inactive','archived');
create type public.safety_response_type as enum ('pass_fail','status','yes_no','text');
create type public.safety_result as enum ('compliant','needs_attention','hazard','not_applicable');
create type public.safety_severity as enum ('low','medium','high','critical');
create type public.safety_inspection_type as enum ('scheduled','ad_hoc','follow_up');
create type public.safety_priority as enum ('low','medium','high','urgent');
create type public.safety_inspection_status as enum ('scheduled','in_progress','submitted','reviewed','completed','cancelled');
create type public.safety_visibility as enum ('standard','restricted');
create type public.safety_likelihood as enum ('unlikely','possible','likely','almost_certain');
create type public.safety_risk_level as enum ('low','medium','high','critical');
create type public.safety_finding_status as enum ('open','assigned','in_progress','resolved','verified','closed','rejected','cancelled');

create table public.school_locations (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  parent_location_id uuid, classroom_id uuid, name text not null check (char_length(btrim(name)) between 2 and 100 and name !~ '[<>]'),
  code text check (code is null or code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'), location_type public.safety_location_type not null,
  description text check (description is null or (char_length(btrim(description)) between 3 and 500 and description !~ '[<>]')),
  status public.safety_record_status not null default 'active', created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict, archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  unique (school_id,id), foreign key (school_id,parent_location_id) references public.school_locations(school_id,id) on delete restrict,
  foreign key (school_id,classroom_id) references public.classrooms(school_id,id) on delete restrict,
  check (parent_location_id is distinct from id), check ((status='archived')=(archived_at is not null and archived_by is not null)),
  check (classroom_id is null or location_type='classroom')
);
create unique index school_locations_code_uidx on public.school_locations(school_id,code) where code is not null;
create index school_locations_tree_idx on public.school_locations(school_id,parent_location_id,status,name) where archived_at is null;

create table public.safety_categories (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 80 and name !~ '[<>]'), code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'),
  description text check (description is null or (char_length(btrim(description)) between 3 and 500 and description !~ '[<>]')),
  status public.safety_record_status not null default 'active', created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict, archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  unique(school_id,id), unique(school_id,code), check ((status='archived')=(archived_at is not null and archived_by is not null))
);
create unique index safety_categories_name_uidx on public.safety_categories(school_id,lower(name));
create index safety_categories_active_idx on public.safety_categories(school_id,name) where status='active';

create table public.safety_checklist_templates (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  series_id uuid not null default gen_random_uuid(), name text not null check (char_length(btrim(name)) between 3 and 120 and name !~ '[<>]'),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'), description text check (description is null or (char_length(btrim(description)) between 3 and 800 and description !~ '[<>]')),
  scope public.safety_template_scope not null, location_type public.safety_location_type, location_id uuid,
  status public.safety_template_status not null default 'draft', version integer not null default 1 check(version>0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  unique(school_id,id), unique(school_id,series_id,version), unique(school_id,code,version),
  foreign key(school_id,location_id) references public.school_locations(school_id,id) on delete restrict,
  check ((scope='general' and location_type is null and location_id is null) or (scope='location_type' and location_type is not null and location_id is null) or (scope='specific_location' and location_type is null and location_id is not null)),
  check ((status='archived')=(archived_at is not null and archived_by is not null))
);
create unique index safety_templates_one_active_idx on public.safety_checklist_templates(school_id,series_id) where status='active';
create index safety_templates_list_idx on public.safety_checklist_templates(school_id,status,updated_at desc,id);

create table public.safety_checklist_items (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, template_id uuid not null, category_id uuid not null,
  title text not null check(char_length(btrim(title)) between 3 and 180 and title !~ '[<>]'),
  description text check(description is null or (char_length(btrim(description)) between 3 and 800 and description !~ '[<>]')),
  response_type public.safety_response_type not null default 'status', required boolean not null default true,
  sequence integer not null check(sequence between 1 and 1000), default_severity public.safety_severity not null default 'medium',
  guidance text check(guidance is null or (char_length(btrim(guidance)) between 3 and 800 and guidance !~ '[<>]')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
  archived_at timestamptz, unique(school_id,id), unique(school_id,template_id,sequence),
  foreign key(school_id,template_id) references public.safety_checklist_templates(school_id,id) on delete restrict,
  foreign key(school_id,category_id) references public.safety_categories(school_id,id) on delete restrict
);
create index safety_items_template_idx on public.safety_checklist_items(school_id,template_id,sequence) where archived_at is null;

create table public.safety_inspections (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  reference_number text not null check(reference_number ~ '^SI-[A-F0-9]{12}$'), template_id uuid not null, template_version integer not null,
  location_id uuid not null, title text not null check(char_length(btrim(title)) between 3 and 160 and title !~ '[<>]'),
  inspection_type public.safety_inspection_type not null, status public.safety_inspection_status not null default 'scheduled', priority public.safety_priority not null default 'medium',
  scheduled_for timestamptz, started_at timestamptz, submitted_at timestamptz, reviewed_at timestamptz, completed_at timestamptz, cancelled_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict, assigned_to uuid not null, submitted_by uuid references auth.users(id) on delete restrict,
  reviewed_by uuid references auth.users(id) on delete restrict, completed_by uuid references auth.users(id) on delete restrict, cancelled_by uuid references auth.users(id) on delete restrict,
  cancel_reason text check(cancel_reason is null or (char_length(btrim(cancel_reason)) between 3 and 500 and cancel_reason !~ '[<>]')),
  notes text check(notes is null or (char_length(btrim(notes)) between 3 and 1000 and notes !~ '[<>]')),
  version integer not null default 1 check(version>0), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  unique(school_id,id), unique(school_id,reference_number), foreign key(school_id,template_id) references public.safety_checklist_templates(school_id,id) on delete restrict,
  foreign key(school_id,location_id) references public.school_locations(school_id,id) on delete restrict,
  foreign key(assigned_to,school_id) references public.school_members(id,school_id) on delete restrict,
  check ((status='cancelled')=(cancelled_at is not null and cancelled_by is not null and cancel_reason is not null)),
  check ((archived_at is null and archived_by is null) or (archived_at is not null and archived_by is not null))
);
create index safety_inspections_list_idx on public.safety_inspections(school_id,status,scheduled_for desc,id) where archived_at is null;
create index safety_inspections_assignee_idx on public.safety_inspections(school_id,assigned_to,status,scheduled_for) where archived_at is null;

create table public.safety_inspection_items (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, inspection_id uuid not null, source_template_item_id uuid,
  category_id uuid not null, title text not null check(char_length(btrim(title)) between 3 and 180 and title !~ '[<>]'),
  description text check(description is null or (char_length(btrim(description)) between 3 and 800 and description !~ '[<>]')),
  response_type public.safety_response_type not null, required boolean not null, sequence integer not null,
  default_severity public.safety_severity not null, guidance text check(guidance is null or (char_length(btrim(guidance)) between 3 and 800 and guidance !~ '[<>]')),
  result public.safety_result, finding_summary text check(finding_summary is null or (char_length(btrim(finding_summary)) between 3 and 800 and finding_summary !~ '[<>]')),
  not_applicable_reason text check(not_applicable_reason is null or (char_length(btrim(not_applicable_reason)) between 3 and 300 and not_applicable_reason !~ '[<>]')),
  no_action_reason text check(no_action_reason is null or (char_length(btrim(no_action_reason)) between 3 and 500 and no_action_reason !~ '[<>]')),
  observed_at timestamptz, observed_by uuid references auth.users(id) on delete restrict, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(school_id,id), unique(school_id,inspection_id,sequence), foreign key(school_id,inspection_id) references public.safety_inspections(school_id,id) on delete restrict,
  foreign key(school_id,source_template_item_id) references public.safety_checklist_items(school_id,id) on delete restrict,
  foreign key(school_id,category_id) references public.safety_categories(school_id,id) on delete restrict,
  check ((result is null and observed_at is null and observed_by is null) or (result is not null and observed_at is not null and observed_by is not null)),
  check (result<>'not_applicable' or not required or not_applicable_reason is not null)
);
create index safety_inspection_items_inspection_idx on public.safety_inspection_items(school_id,inspection_id,sequence);

create table public.safety_findings (
  id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools(id) on delete restrict,
  reference_number text not null check(reference_number ~ '^SF-[A-F0-9]{12}$'), inspection_id uuid, inspection_item_id uuid, location_id uuid not null, category_id uuid not null,
  title text not null check(char_length(btrim(title)) between 3 and 160 and title !~ '[<>]'), description text not null check(char_length(btrim(description)) between 3 and 1200 and description !~ '[<>]'),
  severity public.safety_severity not null, likelihood public.safety_likelihood not null, risk_level public.safety_risk_level not null,
  status public.safety_finding_status not null default 'open', visibility public.safety_visibility not null default 'standard', detected_at timestamptz not null default now(),
  detected_by uuid not null references auth.users(id) on delete restrict, assigned_to uuid, due_at timestamptz,
  resolved_at timestamptz, resolved_by uuid references auth.users(id) on delete restrict, resolution_summary text check(resolution_summary is null or (char_length(btrim(resolution_summary)) between 5 and 1000 and resolution_summary !~ '[<>]')),
  verified_at timestamptz, verified_by uuid references auth.users(id) on delete restrict, verification_summary text check(verification_summary is null or (char_length(btrim(verification_summary)) between 5 and 1000 and verification_summary !~ '[<>]')),
  closed_at timestamptz, closed_by uuid references auth.users(id) on delete restrict, reopened_at timestamptz, reopened_by uuid references auth.users(id) on delete restrict,
  reopen_reason text check(reopen_reason is null or (char_length(btrim(reopen_reason)) between 3 and 500 and reopen_reason !~ '[<>]')),
  version integer not null default 1 check(version>0), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz, archived_by uuid references auth.users(id) on delete restrict,
  unique(school_id,id), unique(school_id,reference_number), foreign key(school_id,inspection_id) references public.safety_inspections(school_id,id) on delete restrict,
  foreign key(school_id,inspection_item_id) references public.safety_inspection_items(school_id,id) on delete restrict,
  foreign key(school_id,location_id) references public.school_locations(school_id,id) on delete restrict,
  foreign key(school_id,category_id) references public.safety_categories(school_id,id) on delete restrict,
  foreign key(assigned_to,school_id) references public.school_members(id,school_id) on delete restrict,
  check ((inspection_id is null and inspection_item_id is null) or inspection_id is not null),
  check ((status in ('assigned','in_progress','resolved','verified','closed'))=(assigned_to is not null)),
  check ((status='resolved')=(resolved_at is not null and resolved_by is not null and resolution_summary is not null) or status in ('verified','closed') or (resolved_at is null and resolved_by is null and resolution_summary is null)),
  check ((archived_at is null and archived_by is null) or (archived_at is not null and archived_by is not null))
);
create index safety_findings_list_idx on public.safety_findings(school_id,status,risk_level,due_at,id) where archived_at is null;
create index safety_findings_assignee_idx on public.safety_findings(school_id,assigned_to,status,due_at) where archived_at is null;
create unique index safety_findings_item_uidx on public.safety_findings(school_id,inspection_item_id) where inspection_item_id is not null and archived_at is null;

create table public.safety_inspection_events (
 id uuid primary key default gen_random_uuid(), school_id uuid not null, inspection_id uuid not null, event_type text not null check(event_type ~ '^[a-z][a-z_]{2,39}$'),
 from_status public.safety_inspection_status, to_status public.safety_inspection_status, reason text check(reason is null or (char_length(btrim(reason)) between 3 and 500 and reason !~ '[<>]')),
 related_member_id uuid, item_count integer check(item_count is null or item_count>=0), created_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
 foreign key(school_id,inspection_id) references public.safety_inspections(school_id,id) on delete restrict, foreign key(related_member_id,school_id) references public.school_members(id,school_id) on delete restrict
);
create index safety_inspection_events_timeline_idx on public.safety_inspection_events(school_id,inspection_id,created_at,id);

create table public.safety_finding_events (
 id uuid primary key default gen_random_uuid(), school_id uuid not null, finding_id uuid not null, event_type text not null check(event_type ~ '^[a-z][a-z_]{2,39}$'),
 from_status public.safety_finding_status, to_status public.safety_finding_status, reason text check(reason is null or (char_length(btrim(reason)) between 3 and 500 and reason !~ '[<>]')),
 related_member_id uuid, created_at timestamptz not null default now(), created_by uuid not null references auth.users(id) on delete restrict,
 foreign key(school_id,finding_id) references public.safety_findings(school_id,id) on delete restrict, foreign key(related_member_id,school_id) references public.school_members(id,school_id) on delete restrict
);
create index safety_finding_events_timeline_idx on public.safety_finding_events(school_id,finding_id,created_at,id);

create function private.safety_risk_level(severity public.safety_severity, likelihood public.safety_likelihood)
returns public.safety_risk_level language sql immutable set search_path='' as $$
  select case
    when (case severity when 'low' then 1 when 'medium' then 2 when 'high' then 3 else 4 end) *
         (case likelihood when 'unlikely' then 1 when 'possible' then 2 when 'likely' then 3 else 4 end) <= 3 then 'low'::public.safety_risk_level
    when (case severity when 'low' then 1 when 'medium' then 2 when 'high' then 3 else 4 end) *
         (case likelihood when 'unlikely' then 1 when 'possible' then 2 when 'likely' then 3 else 4 end) <= 7 then 'medium'::public.safety_risk_level
    when (case severity when 'low' then 1 when 'medium' then 2 when 'high' then 3 else 4 end) *
         (case likelihood when 'unlikely' then 1 when 'possible' then 2 when 'likely' then 3 else 4 end) <= 11 then 'high'::public.safety_risk_level
    else 'critical'::public.safety_risk_level end
$$;

create function private.active_school_member(target_school_id uuid, target_user_id uuid default auth.uid())
returns uuid language sql stable security definer set search_path='' as $$
 select id from public.school_members where school_id=target_school_id and user_id=target_user_id and status='active' limit 1
$$;

create function private.can_view_safety_inspection(target_id uuid,target_school_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select private.has_school_permission(target_school_id,'safety_inspections.view') and exists(
   select 1 from public.safety_inspections i where i.id=target_id and i.school_id=target_school_id and (
     i.assigned_to=private.active_school_member(target_school_id,auth.uid()) or
     private.has_school_permission(target_school_id,'safety_inspections.create') or private.has_school_permission(target_school_id,'safety_inspections.assign') or
     private.has_school_permission(target_school_id,'safety_inspections.review') or private.has_school_permission(target_school_id,'safety_inspections.complete') or
     private.has_school_permission(target_school_id,'safety_inspections.reopen')
   )
 )
$$;

create function private.can_view_safety_finding(target_id uuid,target_school_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select private.has_school_permission(target_school_id,'safety_findings.view') and exists(
   select 1 from public.safety_findings f where f.id=target_id and f.school_id=target_school_id
   and (f.visibility='standard' or private.has_school_permission(target_school_id,'safety_restricted.view'))
   and (f.assigned_to=private.active_school_member(target_school_id,auth.uid()) or private.has_school_permission(target_school_id,'safety_findings.create') or
        private.has_school_permission(target_school_id,'safety_findings.assign') or private.has_school_permission(target_school_id,'safety_findings.verify') or
        private.has_school_permission(target_school_id,'safety_findings.close'))
 )
$$;

create function private.prevent_safety_delete() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'safety_records_cannot_be_deleted' using errcode='42501'; end $$;
create function private.validate_location_tree() returns trigger language plpgsql set search_path='' as $$
begin
 if new.parent_location_id is not null and exists(
   with recursive descendants as (
     select id from public.school_locations where school_id=new.school_id and parent_location_id=new.id
     union all select l.id from public.school_locations l join descendants d on l.parent_location_id=d.id where l.school_id=new.school_id
   ) select 1 from descendants where id=new.parent_location_id
 ) then raise exception 'safety_location_cycle' using errcode='23514'; end if;
 return new;
end $$;
create function private.protect_safety_template() returns trigger language plpgsql set search_path='' as $$
begin
 if old.school_id<>new.school_id or old.series_id<>new.series_id or old.version<>new.version then raise exception 'immutable_safety_template_identity' using errcode='42501'; end if;
 if old.status<>'draft' and current_setting('app.safety_template_transition',true)<>'allowed' and current_user not in ('postgres','supabase_admin') then raise exception 'published_template_is_immutable' using errcode='42501'; end if;
 return new;
end $$;
create function private.protect_safety_item() returns trigger language plpgsql set search_path='' as $$
declare s public.safety_template_status;
begin
 select status into s from public.safety_checklist_templates where id=coalesce(new.template_id,old.template_id) and school_id=coalesce(new.school_id,old.school_id);
 if s<>'draft' or (current_setting('app.safety_item_write',true)<>'allowed' and current_user not in ('postgres','supabase_admin')) then raise exception 'template_items_require_draft_rpc' using errcode='42501'; end if;
 return coalesce(new,old);
end $$;
create function private.protect_inspection_update() returns trigger language plpgsql set search_path='' as $$
begin
 if old.school_id<>new.school_id or old.template_id<>new.template_id or old.template_version<>new.template_version or old.location_id<>new.location_id or old.created_by<>new.created_by then raise exception 'immutable_inspection_identity' using errcode='42501'; end if;
 if (old.status<>new.status or old.assigned_to<>new.assigned_to or old.archived_at is distinct from new.archived_at) and current_setting('app.safety_inspection_transition',true)<>'allowed' then raise exception 'inspection_transition_requires_rpc' using errcode='42501'; end if;
 return new;
end $$;
create function private.protect_inspection_item() returns trigger language plpgsql set search_path='' as $$
declare s public.safety_inspection_status;
begin
 if tg_op='DELETE' then raise exception 'safety_records_cannot_be_deleted' using errcode='42501'; end if;
 select status into s from public.safety_inspections where id=coalesce(new.inspection_id,old.inspection_id) and school_id=coalesce(new.school_id,old.school_id);
 if tg_op='INSERT' and (current_setting('app.safety_snapshot_write',true)='allowed' or current_user in ('postgres','supabase_admin')) then return new; end if;
 if tg_op='UPDATE' and s='in_progress' and current_setting('app.safety_result_write',true)='allowed'
   and row(old.id,old.school_id,old.inspection_id,old.source_template_item_id,old.category_id,old.title,old.description,old.response_type,old.required,old.sequence,old.default_severity,old.guidance,old.created_at)
       is not distinct from row(new.id,new.school_id,new.inspection_id,new.source_template_item_id,new.category_id,new.title,new.description,new.response_type,new.required,new.sequence,new.default_severity,new.guidance,new.created_at)
 then return new; end if;
 raise exception 'inspection_items_require_execution_rpc' using errcode='42501';
end $$;
create function private.protect_finding_update() returns trigger language plpgsql set search_path='' as $$
begin
 if old.school_id<>new.school_id or old.detected_by<>new.detected_by or old.inspection_id is distinct from new.inspection_id or old.inspection_item_id is distinct from new.inspection_item_id then raise exception 'immutable_finding_identity' using errcode='42501'; end if;
 if (old.status<>new.status or old.assigned_to is distinct from new.assigned_to or old.risk_level<>new.risk_level or old.archived_at is distinct from new.archived_at)
    and current_setting('app.safety_finding_transition',true)<>'allowed' then raise exception 'finding_transition_requires_rpc' using errcode='42501'; end if;
 return new;
end $$;
create function private.prevent_event_change() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'safety_timeline_is_append_only' using errcode='42501'; end $$;

create trigger school_locations_updated before update on public.school_locations for each row execute function private.set_updated_at();
create trigger school_locations_tree before insert or update of parent_location_id on public.school_locations for each row execute function private.validate_location_tree();
create trigger school_locations_no_delete before delete on public.school_locations for each row execute function private.prevent_safety_delete();
create trigger safety_categories_updated before update on public.safety_categories for each row execute function private.set_updated_at();
create trigger safety_categories_no_delete before delete on public.safety_categories for each row execute function private.prevent_safety_delete();
create trigger safety_templates_updated before update on public.safety_checklist_templates for each row execute function private.set_updated_at();
create trigger safety_templates_protected before update on public.safety_checklist_templates for each row execute function private.protect_safety_template();
create trigger safety_templates_no_delete before delete on public.safety_checklist_templates for each row execute function private.prevent_safety_delete();
create trigger safety_items_updated before update on public.safety_checklist_items for each row execute function private.set_updated_at();
create trigger safety_items_protected before insert or update or delete on public.safety_checklist_items for each row execute function private.protect_safety_item();
create trigger safety_inspections_updated before update on public.safety_inspections for each row execute function private.set_updated_at();
create trigger safety_inspections_protected before update on public.safety_inspections for each row execute function private.protect_inspection_update();
create trigger safety_inspections_no_delete before delete on public.safety_inspections for each row execute function private.prevent_safety_delete();
create trigger safety_inspection_items_updated before update on public.safety_inspection_items for each row execute function private.set_updated_at();
create trigger safety_inspection_items_protected before insert or update or delete on public.safety_inspection_items for each row execute function private.protect_inspection_item();
create trigger safety_findings_updated before update on public.safety_findings for each row execute function private.set_updated_at();
create trigger safety_findings_protected before update on public.safety_findings for each row execute function private.protect_finding_update();
create trigger safety_findings_no_delete before delete on public.safety_findings for each row execute function private.prevent_safety_delete();
create trigger safety_inspection_events_immutable before update or delete on public.safety_inspection_events for each row execute function private.prevent_event_change();
create trigger safety_finding_events_immutable before update or delete on public.safety_finding_events for each row execute function private.prevent_event_change();

create function public.save_school_location(target_id uuid,payload jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_locations.manage'); result_id uuid:=coalesce(target_id,gen_random_uuid());
begin
 if payload ?| array['school_id','created_by','archived_at','archived_by'] then raise exception 'protected_field' using errcode='42501'; end if;
 if target_id is null then
  insert into public.school_locations(id,school_id,parent_location_id,classroom_id,name,code,location_type,description,status,created_by)
  values(result_id,s,(payload->>'parent_location_id')::uuid,(payload->>'classroom_id')::uuid,payload->>'name',nullif(payload->>'code',''),(payload->>'location_type')::public.safety_location_type,nullif(payload->>'description',''),coalesce((payload->>'status')::public.safety_record_status,'active'),auth.uid());
 else
  update public.school_locations set parent_location_id=(payload->>'parent_location_id')::uuid,classroom_id=(payload->>'classroom_id')::uuid,name=payload->>'name',code=nullif(payload->>'code',''),location_type=(payload->>'location_type')::public.safety_location_type,description=nullif(payload->>'description',''),status=coalesce((payload->>'status')::public.safety_record_status,status)
  where id=target_id and school_id=s and archived_at is null; if not found then raise exception 'location_not_found' using errcode='P0002'; end if;
 end if;
 perform private.write_audit(s,case when target_id is null then 'safety_location.created' else 'safety_location.updated' end,'school_location',result_id);
 return result_id;
end $$;

create function public.archive_school_location(target_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_locations.manage');
begin
 if exists(select 1 from public.school_locations where school_id=s and parent_location_id=target_id and archived_at is null) then raise exception 'location_has_active_children' using errcode='23514'; end if;
 update public.school_locations set status='archived',archived_at=now(),archived_by=auth.uid() where id=target_id and school_id=s and archived_at is null;
 if not found then raise exception 'location_not_found' using errcode='P0002'; end if;
 perform private.write_audit(s,'safety_location.archived','school_location',target_id);
end $$;

create function public.save_safety_category(target_id uuid,payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_locations.manage'); result_id uuid:=coalesce(target_id,gen_random_uuid());
begin
 if payload ?| array['school_id','created_by','archived_at','archived_by'] then raise exception 'protected_field' using errcode='42501'; end if;
 if target_id is null then insert into public.safety_categories(id,school_id,name,code,description,status,created_by) values(result_id,s,payload->>'name',payload->>'code',nullif(payload->>'description',''),coalesce((payload->>'status')::public.safety_record_status,'active'),auth.uid());
 else update public.safety_categories set name=payload->>'name',code=payload->>'code',description=nullif(payload->>'description',''),status=coalesce((payload->>'status')::public.safety_record_status,status) where id=target_id and school_id=s and archived_at is null; if not found then raise exception 'category_not_found' using errcode='P0002'; end if; end if;
 perform private.write_audit(s,case when target_id is null then 'safety_category.created' else 'safety_category.updated' end,'safety_category',result_id); return result_id;
end $$;

create function public.archive_safety_category(target_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_locations.manage'); begin update public.safety_categories set status='archived',archived_at=now(),archived_by=auth.uid() where id=target_id and school_id=s and archived_at is null; if not found then raise exception 'category_not_found' using errcode='P0002'; end if; perform private.write_audit(s,'safety_category.archived','safety_category',target_id); end $$;

create function public.create_safety_template(payload jsonb, items jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_templates.create'); tid uuid:=gen_random_uuid(); item jsonb;
begin
 if payload ?| array['school_id','series_id','version','created_by','status','archived_at'] or jsonb_typeof(items)<>'array' or jsonb_array_length(items)=0 then raise exception 'invalid_template_payload' using errcode='22023'; end if;
 insert into public.safety_checklist_templates(id,school_id,name,code,description,scope,location_type,location_id,created_by)
 values(tid,s,payload->>'name',payload->>'code',nullif(payload->>'description',''),(payload->>'scope')::public.safety_template_scope,(payload->>'location_type')::public.safety_location_type,(payload->>'location_id')::uuid,auth.uid());
 perform set_config('app.safety_item_write','allowed',true);
 for item in select value from jsonb_array_elements(items) loop
  if not exists(select 1 from public.safety_categories where id=(item->>'category_id')::uuid and school_id=s and status='active' and archived_at is null) then raise exception 'active_safety_category_required' using errcode='23514'; end if;
  insert into public.safety_checklist_items(school_id,template_id,category_id,title,description,response_type,required,sequence,default_severity,guidance,created_by)
  values(s,tid,(item->>'category_id')::uuid,item->>'title',nullif(item->>'description',''),coalesce((item->>'response_type')::public.safety_response_type,'status'),coalesce((item->>'required')::boolean,true),(item->>'sequence')::integer,coalesce((item->>'default_severity')::public.safety_severity,'medium'),nullif(item->>'guidance',''),auth.uid());
 end loop;
 perform set_config('app.safety_item_write','',true); perform private.write_audit(s,'safety_template.created','safety_checklist_template',tid,jsonb_build_object('item_count',jsonb_array_length(items))); return tid;
end $$;

create function public.update_safety_template(target_id uuid,expected_version integer,payload jsonb,items jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_templates.update'); current_record public.safety_checklist_templates%rowtype; item jsonb;
begin
 select * into current_record from public.safety_checklist_templates where id=target_id and school_id=s and status='draft' and archived_at is null for update;
 if not found then raise exception 'draft_template_not_found' using errcode='P0002'; end if; if current_record.version<>expected_version then raise exception 'template_version_conflict' using errcode='40001'; end if;
 if jsonb_typeof(items)<>'array' or jsonb_array_length(items)=0 then raise exception 'template_requires_items' using errcode='23514'; end if;
 update public.safety_checklist_templates set name=payload->>'name',code=payload->>'code',description=nullif(payload->>'description',''),scope=(payload->>'scope')::public.safety_template_scope,location_type=(payload->>'location_type')::public.safety_location_type,location_id=(payload->>'location_id')::uuid,version=version+1 where id=target_id and school_id=s;
 perform set_config('app.safety_item_write','allowed',true); delete from public.safety_checklist_items where template_id=target_id and school_id=s;
 for item in select value from jsonb_array_elements(items) loop if not exists(select 1 from public.safety_categories where id=(item->>'category_id')::uuid and school_id=s and status='active' and archived_at is null) then raise exception 'active_safety_category_required' using errcode='23514'; end if; insert into public.safety_checklist_items(school_id,template_id,category_id,title,description,response_type,required,sequence,default_severity,guidance,created_by) values(s,target_id,(item->>'category_id')::uuid,item->>'title',nullif(item->>'description',''),coalesce((item->>'response_type')::public.safety_response_type,'status'),coalesce((item->>'required')::boolean,true),(item->>'sequence')::integer,coalesce((item->>'default_severity')::public.safety_severity,'medium'),nullif(item->>'guidance',''),auth.uid()); end loop;
 perform set_config('app.safety_item_write','',true); perform private.write_audit(s,'safety_template.updated','safety_checklist_template',target_id,jsonb_build_object('item_count',jsonb_array_length(items))); return expected_version+1;
end $$;

create function public.activate_safety_template(target_id uuid,expected_version integer) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_templates.update'); r public.safety_checklist_templates%rowtype;
begin select * into r from public.safety_checklist_templates where id=target_id and school_id=s and status='draft' and archived_at is null for update; if not found then raise exception 'draft_template_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'template_version_conflict' using errcode='40001'; end if; if not exists(select 1 from public.safety_checklist_items where school_id=s and template_id=target_id and archived_at is null) then raise exception 'template_requires_items' using errcode='23514'; end if; if exists(select 1 from public.safety_checklist_items i join public.safety_categories c on c.id=i.category_id and c.school_id=i.school_id where i.school_id=s and i.template_id=target_id and (c.status<>'active' or c.archived_at is not null)) then raise exception 'active_safety_category_required' using errcode='23514'; end if;
 perform set_config('app.safety_template_transition','allowed',true); update public.safety_checklist_templates set status='inactive' where school_id=s and series_id=r.series_id and status='active'; update public.safety_checklist_templates set status='active',version=version+1 where id=target_id and school_id=s; perform set_config('app.safety_template_transition','',true);
 perform private.write_audit(s,'safety_template.activated','safety_checklist_template',target_id); return expected_version+1; end $$;

create function public.create_safety_template_version(source_template_id uuid,expected_version integer) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_templates.update'); r public.safety_checklist_templates%rowtype; tid uuid:=gen_random_uuid(); next_version integer;
begin select * into r from public.safety_checklist_templates where id=source_template_id and school_id=s and archived_at is null for update; if not found then raise exception 'template_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'template_version_conflict' using errcode='40001'; end if;
 if exists(select 1 from public.safety_checklist_items i join public.safety_categories c on c.id=i.category_id and c.school_id=i.school_id where i.school_id=s and i.template_id=source_template_id and (c.status<>'active' or c.archived_at is not null)) then raise exception 'active_safety_category_required' using errcode='23514'; end if; select coalesce(max(version),0)+1 into next_version from public.safety_checklist_templates where school_id=s and series_id=r.series_id;
 insert into public.safety_checklist_templates(id,school_id,series_id,name,code,description,scope,location_type,location_id,status,version,created_by) values(tid,s,r.series_id,r.name,r.code,r.description,r.scope,r.location_type,r.location_id,'draft',next_version,auth.uid());
 perform set_config('app.safety_item_write','allowed',true); insert into public.safety_checklist_items(school_id,template_id,category_id,title,description,response_type,required,sequence,default_severity,guidance,created_by) select s,tid,category_id,title,description,response_type,required,sequence,default_severity,guidance,auth.uid() from public.safety_checklist_items where school_id=s and template_id=source_template_id and archived_at is null order by sequence; perform set_config('app.safety_item_write','',true);
 perform private.write_audit(s,'safety_template.version_created','safety_checklist_template',tid,jsonb_build_object('source_template_id',source_template_id,'version',next_version)); return tid; end $$;

create function public.archive_safety_template(target_id uuid,expected_version integer) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_templates.archive'); r public.safety_checklist_templates%rowtype;
begin select * into r from public.safety_checklist_templates where id=target_id and school_id=s and archived_at is null for update; if not found then raise exception 'template_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'template_version_conflict' using errcode='40001'; end if; perform set_config('app.safety_template_transition','allowed',true); update public.safety_checklist_templates set status='archived',archived_at=now(),archived_by=auth.uid(),version=version+1 where id=target_id and school_id=s; perform set_config('app.safety_template_transition','',true); perform private.write_audit(s,'safety_template.archived','safety_checklist_template',target_id); return expected_version+1; end $$;

create function public.create_safety_inspection(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_inspections.create'); iid uuid:=gen_random_uuid(); t public.safety_checklist_templates%rowtype; assignee uuid:=(payload->>'assigned_to')::uuid; loc public.school_locations%rowtype; copied integer;
begin
 if payload ?| array['school_id','reference_number','created_by','status','version'] then raise exception 'protected_field' using errcode='42501'; end if;
 select * into t from public.safety_checklist_templates where id=(payload->>'template_id')::uuid and school_id=s and status='active' and archived_at is null; if not found then raise exception 'active_template_not_found' using errcode='P0002'; end if;
 select * into loc from public.school_locations where id=(payload->>'location_id')::uuid and school_id=s and status='active' and archived_at is null; if not found then raise exception 'active_location_not_found' using errcode='P0002'; end if;
 if not exists(select 1 from public.school_members where id=assignee and school_id=s and status='active') then raise exception 'active_assignee_not_found' using errcode='P0002'; end if;
 if (t.scope='specific_location' and t.location_id<>loc.id) or (t.scope='location_type' and t.location_type<>loc.location_type) then raise exception 'template_location_scope_mismatch' using errcode='23514'; end if;
 insert into public.safety_inspections(id,school_id,reference_number,template_id,template_version,location_id,title,inspection_type,priority,scheduled_for,created_by,assigned_to,notes)
 values(iid,s,'SI-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),t.id,t.version,loc.id,payload->>'title',(payload->>'inspection_type')::public.safety_inspection_type,coalesce((payload->>'priority')::public.safety_priority,'medium'),(payload->>'scheduled_for')::timestamptz,auth.uid(),assignee,nullif(payload->>'notes',''));
 perform set_config('app.safety_snapshot_write','allowed',true); insert into public.safety_inspection_items(school_id,inspection_id,source_template_item_id,category_id,title,description,response_type,required,sequence,default_severity,guidance)
 select s,iid,id,category_id,title,description,response_type,required,sequence,default_severity,guidance from public.safety_checklist_items where school_id=s and template_id=t.id and archived_at is null order by sequence; get diagnostics copied=row_count; perform set_config('app.safety_snapshot_write','',true);
 if copied=0 then raise exception 'template_requires_items' using errcode='23514'; end if;
 insert into public.safety_inspection_events(school_id,inspection_id,event_type,to_status,related_member_id,item_count,created_by) values(s,iid,'created','scheduled',assignee,copied,auth.uid()); perform private.write_audit(s,'safety_inspection.created','safety_inspection',iid,jsonb_build_object('template_id',t.id,'location_id',loc.id,'assigned_to',assignee,'item_count',copied)); return iid;
end $$;

create function public.assign_safety_inspection(target_id uuid,expected_version integer,member_id uuid) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_inspections.assign'); r public.safety_inspections%rowtype;
begin select * into r from public.safety_inspections where id=target_id and school_id=s and archived_at is null for update; if not found then raise exception 'inspection_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'inspection_version_conflict' using errcode='40001'; end if; if r.status not in ('scheduled','in_progress') or not exists(select 1 from public.school_members where id=member_id and school_id=s and status='active') then raise exception 'invalid_inspection_assignment' using errcode='23514'; end if;
 perform set_config('app.safety_inspection_transition','allowed',true); update public.safety_inspections set assigned_to=member_id,version=version+1 where id=target_id and school_id=s; perform set_config('app.safety_inspection_transition','',true); insert into public.safety_inspection_events(school_id,inspection_id,event_type,related_member_id,created_by) values(s,target_id,'assigned',member_id,auth.uid()); perform private.write_audit(s,'safety_inspection.assigned','safety_inspection',target_id,jsonb_build_object('assigned_to',member_id)); return expected_version+1; end $$;

create function public.start_safety_inspection(target_id uuid,expected_version integer) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_inspections.execute'); r public.safety_inspections%rowtype;
begin select * into r from public.safety_inspections where id=target_id and school_id=s and archived_at is null for update; if not found or (r.assigned_to<>private.active_school_member(s,auth.uid()) and not private.has_school_permission(s,'safety_inspections.assign')) then raise exception 'inspection_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'inspection_version_conflict' using errcode='40001'; end if; if r.status<>'scheduled' then raise exception 'invalid_inspection_transition' using errcode='23514'; end if;
 perform set_config('app.safety_inspection_transition','allowed',true); update public.safety_inspections set status='in_progress',started_at=now(),version=version+1 where id=target_id; perform set_config('app.safety_inspection_transition','',true); insert into public.safety_inspection_events(school_id,inspection_id,event_type,from_status,to_status,created_by) values(s,target_id,'started','scheduled','in_progress',auth.uid()); perform private.write_audit(s,'safety_inspection.started','safety_inspection',target_id); return expected_version+1; end $$;

create function public.save_safety_inspection_results(target_id uuid,expected_version integer,results jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_inspections.execute'); r public.safety_inspections%rowtype; item jsonb; supplied integer:=0; updated_count integer:=0;
begin select * into r from public.safety_inspections where id=target_id and school_id=s and archived_at is null for update; if not found or (r.assigned_to<>private.active_school_member(s,auth.uid()) and not private.has_school_permission(s,'safety_inspections.assign')) then raise exception 'inspection_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'inspection_version_conflict' using errcode='40001'; end if; if r.status<>'in_progress' or jsonb_typeof(results)<>'array' then raise exception 'invalid_results_payload' using errcode='22023'; end if;
 perform set_config('app.safety_result_write','allowed',true);
 for item in select value from jsonb_array_elements(results) loop supplied:=supplied+1; update public.safety_inspection_items set result=(item->>'result')::public.safety_result,finding_summary=nullif(item->>'finding_summary',''),not_applicable_reason=nullif(item->>'not_applicable_reason',''),no_action_reason=nullif(item->>'no_action_reason',''),observed_at=now(),observed_by=auth.uid() where id=(item->>'id')::uuid and inspection_id=target_id and school_id=s; if not found then raise exception 'inspection_item_not_found' using errcode='P0002'; end if; updated_count:=updated_count+1; end loop;
 perform set_config('app.safety_result_write','',true); update public.safety_inspections set version=version+1 where id=target_id; insert into public.safety_inspection_events(school_id,inspection_id,event_type,item_count,created_by) values(s,target_id,'results_saved',updated_count,auth.uid()); perform private.write_audit(s,'safety_inspection.results_saved','safety_inspection',target_id,jsonb_build_object('item_count',updated_count)); return expected_version+1; end $$;

create function public.submit_safety_inspection(target_id uuid,expected_version integer) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_inspections.submit'); r public.safety_inspections%rowtype;
begin select * into r from public.safety_inspections where id=target_id and school_id=s and archived_at is null for update; if not found or (r.assigned_to<>private.active_school_member(s,auth.uid()) and not private.has_school_permission(s,'safety_inspections.assign')) then raise exception 'inspection_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'inspection_version_conflict' using errcode='40001'; end if; if r.status<>'in_progress' then raise exception 'invalid_inspection_transition' using errcode='23514'; end if;
 if exists(select 1 from public.safety_inspection_items where school_id=s and inspection_id=target_id and required and result is null) then raise exception 'required_inspection_results_missing' using errcode='23514'; end if;
 if exists(select 1 from public.safety_inspection_items where school_id=s and inspection_id=target_id and result in ('needs_attention','hazard') and finding_summary is null) then raise exception 'finding_summary_required' using errcode='23514'; end if;
 perform set_config('app.safety_inspection_transition','allowed',true); update public.safety_inspections set status='submitted',submitted_at=now(),submitted_by=auth.uid(),version=version+1 where id=target_id; perform set_config('app.safety_inspection_transition','',true); insert into public.safety_inspection_events(school_id,inspection_id,event_type,from_status,to_status,created_by) values(s,target_id,'submitted','in_progress','submitted',auth.uid()); perform private.write_audit(s,'safety_inspection.submitted','safety_inspection',target_id); return expected_version+1; end $$;

create function public.transition_safety_inspection(target_id uuid,expected_version integer,action text,reason text default null) returns integer language plpgsql security definer set search_path='' as $$
declare permission_key text; s uuid; r public.safety_inspections%rowtype; next_status public.safety_inspection_status; event_name text; actor_member uuid;
begin
 permission_key:=case action when 'return' then 'safety_inspections.review' when 'review' then 'safety_inspections.review' when 'complete' then 'safety_inspections.complete' when 'cancel' then 'safety_inspections.complete' when 'reopen' then 'safety_inspections.reopen' when 'archive' then 'safety_inspections.archive' else null end;
 if permission_key is null then raise exception 'invalid_inspection_action' using errcode='22023'; end if; s:=private.require_school_permission(permission_key);
 select * into r from public.safety_inspections where id=target_id and school_id=s and archived_at is null for update; if not found then raise exception 'inspection_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'inspection_version_conflict' using errcode='40001'; end if; actor_member:=private.active_school_member(s,auth.uid());
 if action='review' then if r.status<>'submitted' then raise exception 'invalid_inspection_transition' using errcode='23514'; end if; if r.assigned_to=actor_member and not private.has_school_permission(s,'safety_inspections.complete') then raise exception 'inspection_separation_of_duties' using errcode='42501'; end if; next_status:='reviewed'; event_name:='reviewed';
 elsif action='return' then if r.status not in ('submitted','reviewed') or reason is null then raise exception 'return_reason_required' using errcode='23514'; end if; next_status:='in_progress'; event_name:='returned';
 elsif action='complete' then if r.status<>'reviewed' then raise exception 'invalid_inspection_transition' using errcode='23514'; end if; if exists(select 1 from public.safety_inspection_items ii where ii.school_id=s and ii.inspection_id=target_id and ii.result in ('needs_attention','hazard') and ii.no_action_reason is null and not exists(select 1 from public.safety_findings f where f.school_id=s and f.inspection_item_id=ii.id and f.archived_at is null)) then raise exception 'inspection_findings_not_addressed' using errcode='23514'; end if; next_status:='completed'; event_name:='completed';
 elsif action='cancel' then if r.status not in ('scheduled','in_progress') or reason is null then raise exception 'cancel_reason_required' using errcode='23514'; end if; next_status:='cancelled'; event_name:='cancelled';
 elsif action='reopen' then if r.status<>'completed' or reason is null then raise exception 'reopen_reason_required' using errcode='23514'; end if; next_status:='in_progress'; event_name:='reopened';
 elsif action='archive' then if r.status not in ('completed','cancelled') then raise exception 'inspection_archive_requires_terminal_status' using errcode='23514'; end if; next_status:=r.status; event_name:='archived'; end if;
 perform set_config('app.safety_inspection_transition','allowed',true);
 update public.safety_inspections set status=next_status,reviewed_at=case when action='review' then now() else reviewed_at end,reviewed_by=case when action='review' then auth.uid() else reviewed_by end,completed_at=case when action='complete' then now() else completed_at end,completed_by=case when action='complete' then auth.uid() else completed_by end,cancelled_at=case when action='cancel' then now() else cancelled_at end,cancelled_by=case when action='cancel' then auth.uid() else cancelled_by end,cancel_reason=case when action='cancel' then reason else cancel_reason end,archived_at=case when action='archive' then now() else archived_at end,archived_by=case when action='archive' then auth.uid() else archived_by end,version=version+1 where id=target_id;
 perform set_config('app.safety_inspection_transition','',true); insert into public.safety_inspection_events(school_id,inspection_id,event_type,from_status,to_status,reason,created_by) values(s,target_id,event_name,r.status,next_status,reason,auth.uid()); perform private.write_audit(s,'safety_inspection.'||event_name,'safety_inspection',target_id,jsonb_build_object('from_status',r.status,'to_status',next_status)); return expected_version+1;
end $$;

create function public.create_safety_finding(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_findings.create'); fid uuid:=gen_random_uuid(); sev public.safety_severity:=(payload->>'severity')::public.safety_severity; lik public.safety_likelihood:=(payload->>'likelihood')::public.safety_likelihood; vis public.safety_visibility:=coalesce((payload->>'visibility')::public.safety_visibility,'standard'); iid uuid:=(payload->>'inspection_id')::uuid; item_id uuid:=(payload->>'inspection_item_id')::uuid; loc uuid:=(payload->>'location_id')::uuid; cat uuid:=(payload->>'category_id')::uuid;
begin
 if payload ?| array['school_id','reference_number','risk_level','status','detected_by','version'] then raise exception 'protected_field' using errcode='42501'; end if;
 if vis='restricted' and not private.has_school_permission(s,'safety_restricted.manage') then raise exception 'restricted_permission_required' using errcode='42501'; end if;
 if item_id is not null then select i.location_id,ii.category_id into loc,cat from public.safety_inspection_items ii join public.safety_inspections i on i.id=ii.inspection_id and i.school_id=ii.school_id where ii.id=item_id and ii.inspection_id=iid and ii.school_id=s and ii.result in ('needs_attention','hazard'); if not found then raise exception 'eligible_inspection_item_not_found' using errcode='P0002'; end if; end if;
 insert into public.safety_findings(id,school_id,reference_number,inspection_id,inspection_item_id,location_id,category_id,title,description,severity,likelihood,risk_level,visibility,detected_by)
 values(fid,s,'SF-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),iid,item_id,loc,cat,payload->>'title',payload->>'description',sev,lik,private.safety_risk_level(sev,lik),vis,auth.uid());
 insert into public.safety_finding_events(school_id,finding_id,event_type,to_status,created_by) values(s,fid,'created','open',auth.uid()); perform private.write_audit(s,'safety_finding.created','safety_finding',fid,jsonb_build_object('inspection_id',iid,'location_id',loc,'category_id',cat,'severity',sev,'likelihood',lik,'risk_level',private.safety_risk_level(sev,lik),'visibility',vis)); return fid;
end $$;

create function public.update_safety_finding(target_id uuid,expected_version integer,payload jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_findings.update'); r public.safety_findings%rowtype; sev public.safety_severity; lik public.safety_likelihood; vis public.safety_visibility;
begin select * into r from public.safety_findings where id=target_id and school_id=s and archived_at is null for update; if not found or not private.can_view_safety_finding(target_id,s) then raise exception 'finding_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'finding_version_conflict' using errcode='40001'; end if; if r.status not in ('open','assigned','in_progress') then raise exception 'finding_not_editable' using errcode='23514'; end if;
 sev:=coalesce((payload->>'severity')::public.safety_severity,r.severity); lik:=coalesce((payload->>'likelihood')::public.safety_likelihood,r.likelihood); vis:=coalesce((payload->>'visibility')::public.safety_visibility,r.visibility); if vis='restricted' and not private.has_school_permission(s,'safety_restricted.manage') then raise exception 'restricted_permission_required' using errcode='42501'; end if;
 perform set_config('app.safety_finding_transition','allowed',true); update public.safety_findings set title=coalesce(payload->>'title',title),description=coalesce(payload->>'description',description),severity=sev,likelihood=lik,risk_level=private.safety_risk_level(sev,lik),visibility=vis,due_at=coalesce((payload->>'due_at')::timestamptz,due_at),version=version+1 where id=target_id; perform set_config('app.safety_finding_transition','',true); insert into public.safety_finding_events(school_id,finding_id,event_type,created_by) values(s,target_id,'details_updated',auth.uid()); perform private.write_audit(s,'safety_finding.updated','safety_finding',target_id,jsonb_build_object('severity',sev,'likelihood',lik,'risk_level',private.safety_risk_level(sev,lik),'visibility',vis)); return expected_version+1; end $$;

create function public.assign_safety_finding(target_id uuid,expected_version integer,member_id uuid,target_due_at timestamptz) returns integer language plpgsql security definer set search_path='' as $$
declare s uuid:=private.require_school_permission('safety_findings.assign'); r public.safety_findings%rowtype;
begin select * into r from public.safety_findings where id=target_id and school_id=s and archived_at is null for update; if not found then raise exception 'finding_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'finding_version_conflict' using errcode='40001'; end if; if r.status not in ('open','assigned') or not exists(select 1 from public.school_members where id=member_id and school_id=s and status='active') or (r.risk_level<>'low' and target_due_at is null) then raise exception 'invalid_finding_assignment' using errcode='23514'; end if;
 perform set_config('app.safety_finding_transition','allowed',true); update public.safety_findings set status='assigned',assigned_to=member_id,due_at=target_due_at,version=version+1 where id=target_id; perform set_config('app.safety_finding_transition','',true); insert into public.safety_finding_events(school_id,finding_id,event_type,from_status,to_status,related_member_id,created_by) values(s,target_id,'assigned',r.status,'assigned',member_id,auth.uid()); perform private.write_audit(s,'safety_finding.assigned','safety_finding',target_id,jsonb_build_object('assigned_to',member_id,'due_at',target_due_at)); return expected_version+1; end $$;

create function public.transition_safety_finding(target_id uuid,expected_version integer,action text,summary text default null) returns integer language plpgsql security definer set search_path='' as $$
declare permission_key text; s uuid; r public.safety_findings%rowtype; next_status public.safety_finding_status; event_name text; actor_member uuid;
begin
 permission_key:=case action when 'start' then 'safety_findings.update' when 'resolve' then 'safety_findings.resolve' when 'reject' then 'safety_findings.verify' when 'verify' then 'safety_findings.verify' when 'verification_failed' then 'safety_findings.verify' when 'close' then 'safety_findings.close' when 'reopen' then 'safety_findings.reopen' when 'cancel' then 'safety_findings.close' when 'archive' then 'safety_findings.archive' else null end; if permission_key is null then raise exception 'invalid_finding_action' using errcode='22023'; end if; s:=private.require_school_permission(permission_key);
 select * into r from public.safety_findings where id=target_id and school_id=s and archived_at is null for update; if not found or not private.can_view_safety_finding(target_id,s) then raise exception 'finding_not_found' using errcode='P0002'; end if; if r.version<>expected_version then raise exception 'finding_version_conflict' using errcode='40001'; end if; actor_member:=private.active_school_member(s,auth.uid());
 if action='start' then if r.status<>'assigned' or (r.assigned_to<>actor_member and not private.has_school_permission(s,'safety_findings.assign')) then raise exception 'invalid_finding_transition' using errcode='23514'; end if; next_status:='in_progress'; event_name:='started';
 elsif action='resolve' then if r.status<>'in_progress' or summary is null or (r.assigned_to<>actor_member and not private.has_school_permission(s,'safety_findings.assign')) then raise exception 'resolution_summary_required' using errcode='23514'; end if; next_status:='resolved'; event_name:='resolved';
 elsif action in ('reject','verification_failed') then if r.status not in ('resolved','verified') or summary is null then raise exception 'rejection_reason_required' using errcode='23514'; end if; next_status:='in_progress'; event_name:=case when action='reject' then 'resolution_rejected' else 'verification_failed' end;
 elsif action='verify' then if r.status<>'resolved' or summary is null then raise exception 'verification_summary_required' using errcode='23514'; end if; if r.risk_level in ('high','critical') and r.assigned_to=actor_member and not private.has_school_permission(s,'safety_findings.close') then raise exception 'finding_separation_of_duties' using errcode='42501'; end if; next_status:='verified'; event_name:='verified';
 elsif action='close' then if r.status<>'verified' then raise exception 'invalid_finding_transition' using errcode='23514'; end if; next_status:='closed'; event_name:='closed';
 elsif action='reopen' then if r.status<>'closed' or summary is null then raise exception 'reopen_reason_required' using errcode='23514'; end if; next_status:='in_progress'; event_name:='reopened';
 elsif action='cancel' then if r.status not in ('open','assigned','in_progress') or summary is null then raise exception 'cancel_reason_required' using errcode='23514'; end if; next_status:='cancelled'; event_name:='cancelled';
 elsif action='archive' then if r.status not in ('closed','cancelled') then raise exception 'finding_archive_requires_terminal_status' using errcode='23514'; end if; next_status:=r.status; event_name:='archived'; end if;
 perform set_config('app.safety_finding_transition','allowed',true);
 update public.safety_findings set status=next_status,resolved_at=case when action='resolve' then now() when action in ('reject','verification_failed','reopen') then null else resolved_at end,resolved_by=case when action='resolve' then auth.uid() when action in ('reject','verification_failed','reopen') then null else resolved_by end,resolution_summary=case when action='resolve' then summary when action in ('reject','verification_failed','reopen') then null else resolution_summary end,verified_at=case when action='verify' then now() when action in ('verification_failed','reopen') then null else verified_at end,verified_by=case when action='verify' then auth.uid() when action in ('verification_failed','reopen') then null else verified_by end,verification_summary=case when action='verify' then summary when action in ('verification_failed','reopen') then null else verification_summary end,closed_at=case when action='close' then now() when action='reopen' then null else closed_at end,closed_by=case when action='close' then auth.uid() when action='reopen' then null else closed_by end,reopened_at=case when action='reopen' then now() else reopened_at end,reopened_by=case when action='reopen' then auth.uid() else reopened_by end,reopen_reason=case when action='reopen' then summary else reopen_reason end,archived_at=case when action='archive' then now() else archived_at end,archived_by=case when action='archive' then auth.uid() else archived_by end,version=version+1 where id=target_id;
 perform set_config('app.safety_finding_transition','',true); insert into public.safety_finding_events(school_id,finding_id,event_type,from_status,to_status,reason,created_by) values(s,target_id,event_name,r.status,next_status,summary,auth.uid()); perform private.write_audit(s,'safety_finding.'||event_name,'safety_finding',target_id,jsonb_build_object('from_status',r.status,'to_status',next_status)); return expected_version+1;
end $$;

insert into public.permissions(key,description) values
 ('safety_locations.view','عرض مواقع وتصنيفات السلامة'),('safety_locations.manage','إدارة مواقع وتصنيفات السلامة'),
 ('safety_templates.view','عرض قوالب قوائم السلامة'),('safety_templates.create','إنشاء قوالب السلامة'),('safety_templates.update','تعديل ونشر نسخ قوالب السلامة'),('safety_templates.archive','أرشفة قوالب السلامة'),
 ('safety_inspections.view','عرض الجولات المسموح بها'),('safety_inspections.create','إنشاء وجدولة جولة'),('safety_inspections.assign','إسناد الجولات'),('safety_inspections.execute','تنفيذ الجولة'),('safety_inspections.submit','إرسال الجولة للمراجعة'),('safety_inspections.review','مراجعة الجولة وإعادتها'),('safety_inspections.complete','إكمال أو إلغاء الجولة'),('safety_inspections.reopen','إعادة فتح جولة مكتملة'),('safety_inspections.archive','أرشفة جولة نهائية'),
 ('safety_findings.view','عرض مخاطر السلامة المسموح بها'),('safety_findings.create','تسجيل خطر سلامة'),('safety_findings.assign','إسناد الخطر'),('safety_findings.update','تحديث الخطر ومعالجته'),('safety_findings.resolve','توثيق حل الخطر'),('safety_findings.verify','التحقق من الحل أو رفضه'),('safety_findings.close','إغلاق أو إلغاء الخطر'),('safety_findings.reopen','إعادة فتح خطر مغلق'),('safety_findings.archive','أرشفة خطر نهائي'),
 ('safety_restricted.view','عرض محتوى السلامة المقيد'),('safety_restricted.manage','إنشاء وإدارة محتوى السلامة المقيد')
on conflict(key) do update set description=excluded.description;

insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key='school-admin' and (p.key like 'safety\_%' escape '\') on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key='school-deputy' and p.key in ('safety_locations.view','safety_templates.view','safety_inspections.view','safety_inspections.create','safety_inspections.assign','safety_inspections.review','safety_inspections.complete','safety_inspections.reopen','safety_findings.view','safety_findings.create','safety_findings.assign','safety_findings.update','safety_findings.resolve','safety_findings.verify','safety_findings.close','safety_findings.reopen') on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key in ('safety-officer','safety_officer') and p.key in ('safety_locations.view','safety_locations.manage','safety_templates.view','safety_templates.create','safety_templates.update','safety_templates.archive','safety_inspections.view','safety_inspections.create','safety_inspections.assign','safety_inspections.execute','safety_inspections.submit','safety_inspections.review','safety_inspections.complete','safety_findings.view','safety_findings.create','safety_findings.assign','safety_findings.update','safety_findings.resolve','safety_findings.verify','safety_findings.close') on conflict do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r cross join public.permissions p where r.key in ('teacher','administrative-staff') and p.key in ('safety_locations.view','safety_templates.view','safety_inspections.view','safety_inspections.execute','safety_inspections.submit','safety_findings.view','safety_findings.update','safety_findings.resolve') on conflict do nothing;

alter table public.school_locations enable row level security; alter table public.safety_categories enable row level security; alter table public.safety_checklist_templates enable row level security; alter table public.safety_checklist_items enable row level security; alter table public.safety_inspections enable row level security; alter table public.safety_inspection_items enable row level security; alter table public.safety_findings enable row level security; alter table public.safety_inspection_events enable row level security; alter table public.safety_finding_events enable row level security;
create policy school_locations_select on public.school_locations for select to authenticated using(private.has_school_permission(school_id,'safety_locations.view') or private.has_school_permission(school_id,'safety_inspections.create'));
create policy safety_categories_select on public.safety_categories for select to authenticated using(private.has_school_permission(school_id,'safety_locations.view') or private.has_school_permission(school_id,'safety_templates.view') or private.has_school_permission(school_id,'safety_findings.view'));
create policy safety_templates_select on public.safety_checklist_templates for select to authenticated using(private.has_school_permission(school_id,'safety_templates.view') or private.has_school_permission(school_id,'safety_inspections.create'));
create policy safety_checklist_items_select on public.safety_checklist_items for select to authenticated using(private.has_school_permission(school_id,'safety_templates.view') or private.has_school_permission(school_id,'safety_inspections.create'));
create policy safety_inspections_select on public.safety_inspections for select to authenticated using(private.can_view_safety_inspection(id,school_id));
create policy safety_inspection_items_select on public.safety_inspection_items for select to authenticated using(private.can_view_safety_inspection(inspection_id,school_id));
create policy safety_findings_select on public.safety_findings for select to authenticated using(private.can_view_safety_finding(id,school_id));
create policy safety_inspection_events_select on public.safety_inspection_events for select to authenticated using(private.can_view_safety_inspection(inspection_id,school_id));
create policy safety_finding_events_select on public.safety_finding_events for select to authenticated using(private.can_view_safety_finding(finding_id,school_id));

revoke all on public.school_locations,public.safety_categories,public.safety_checklist_templates,public.safety_checklist_items,public.safety_inspections,public.safety_inspection_items,public.safety_findings,public.safety_inspection_events,public.safety_finding_events from anon,authenticated;
grant select on public.school_locations,public.safety_categories,public.safety_checklist_templates,public.safety_checklist_items,public.safety_inspections,public.safety_inspection_items,public.safety_findings,public.safety_inspection_events,public.safety_finding_events to authenticated;

revoke execute on function public.save_school_location(uuid,jsonb),public.archive_school_location(uuid),public.save_safety_category(uuid,jsonb),public.archive_safety_category(uuid),public.create_safety_template(jsonb,jsonb),public.update_safety_template(uuid,integer,jsonb,jsonb),public.activate_safety_template(uuid,integer),public.create_safety_template_version(uuid,integer),public.archive_safety_template(uuid,integer),public.create_safety_inspection(jsonb),public.assign_safety_inspection(uuid,integer,uuid),public.start_safety_inspection(uuid,integer),public.save_safety_inspection_results(uuid,integer,jsonb),public.submit_safety_inspection(uuid,integer),public.transition_safety_inspection(uuid,integer,text,text),public.create_safety_finding(jsonb),public.update_safety_finding(uuid,integer,jsonb),public.assign_safety_finding(uuid,integer,uuid,timestamptz),public.transition_safety_finding(uuid,integer,text,text) from public,anon;
grant execute on function public.save_school_location(uuid,jsonb),public.archive_school_location(uuid),public.save_safety_category(uuid,jsonb),public.archive_safety_category(uuid),public.create_safety_template(jsonb,jsonb),public.update_safety_template(uuid,integer,jsonb,jsonb),public.activate_safety_template(uuid,integer),public.create_safety_template_version(uuid,integer),public.archive_safety_template(uuid,integer),public.create_safety_inspection(jsonb),public.assign_safety_inspection(uuid,integer,uuid),public.start_safety_inspection(uuid,integer),public.save_safety_inspection_results(uuid,integer,jsonb),public.submit_safety_inspection(uuid,integer),public.transition_safety_inspection(uuid,integer,text,text),public.create_safety_finding(jsonb),public.update_safety_finding(uuid,integer,jsonb),public.assign_safety_finding(uuid,integer,uuid,timestamptz),public.transition_safety_finding(uuid,integer,text,text) to authenticated;

commit;
