begin;

create or replace function private.protect_inspection_item()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  current_status public.safety_inspection_status;
begin
  if tg_op = 'DELETE' then
    raise exception 'safety_records_cannot_be_deleted' using errcode = '42501';
  end if;

  select status into current_status
  from public.safety_inspections
  where id = coalesce(new.inspection_id, old.inspection_id)
    and school_id = coalesce(new.school_id, old.school_id);

  if tg_op = 'INSERT'
    and (
      current_setting('app.safety_snapshot_write', true) = 'allowed'
      or current_user in ('postgres', 'supabase_admin')
    ) then
    return new;
  end if;

  if tg_op = 'UPDATE'
    and current_status = 'in_progress'
    and current_setting('app.safety_result_write', true) = 'allowed'
    and row(
      old.id, old.school_id, old.inspection_id, old.source_template_item_id,
      old.category_id, old.title, old.description, old.response_type,
      old.required, old.sequence, old.default_severity, old.guidance,
      old.created_at, old.no_action_reason
    ) is not distinct from row(
      new.id, new.school_id, new.inspection_id, new.source_template_item_id,
      new.category_id, new.title, new.description, new.response_type,
      new.required, new.sequence, new.default_severity, new.guidance,
      new.created_at, new.no_action_reason
    ) then
    return new;
  end if;

  if tg_op = 'UPDATE'
    and current_status in ('submitted', 'reviewed')
    and current_setting('app.safety_review_write', true) = 'allowed'
    and row(
      old.id, old.school_id, old.inspection_id, old.source_template_item_id,
      old.category_id, old.title, old.description, old.response_type,
      old.required, old.sequence, old.default_severity, old.guidance,
      old.result, old.finding_summary, old.not_applicable_reason,
      old.observed_at, old.observed_by, old.created_at
    ) is not distinct from row(
      new.id, new.school_id, new.inspection_id, new.source_template_item_id,
      new.category_id, new.title, new.description, new.response_type,
      new.required, new.sequence, new.default_severity, new.guidance,
      new.result, new.finding_summary, new.not_applicable_reason,
      new.observed_at, new.observed_by, new.created_at
    ) then
    return new;
  end if;

  raise exception 'inspection_items_require_execution_rpc' using errcode = '42501';
end;
$$;

create or replace function public.save_safety_inspection_results(
  target_id uuid,
  expected_version integer,
  results jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('safety_inspections.execute');
  current_record public.safety_inspections%rowtype;
  item jsonb;
  updated_count integer := 0;
begin
  select * into current_record
  from public.safety_inspections
  where id = target_id
    and school_id = selected_school_id
    and archived_at is null
  for update;

  if not found or (
    current_record.assigned_to <>
      private.active_school_member(selected_school_id, auth.uid())
    and not private.has_school_permission(
      selected_school_id, 'safety_inspections.assign'
    )
  ) then
    raise exception 'inspection_not_found' using errcode = 'P0002';
  end if;
  if current_record.version <> expected_version then
    raise exception 'inspection_version_conflict' using errcode = '40001';
  end if;
  if current_record.status <> 'in_progress'
    or jsonb_typeof(results) <> 'array'
    or jsonb_array_length(results) = 0 then
    raise exception 'invalid_results_payload' using errcode = '22023';
  end if;

  perform set_config('app.safety_result_write', 'allowed', true);
  for item in select value from jsonb_array_elements(results) loop
    if item ?| array['school_id', 'inspection_id', 'no_action_reason'] then
      raise exception 'protected_field' using errcode = '42501';
    end if;
    update public.safety_inspection_items
    set result = (item ->> 'result')::public.safety_result,
        finding_summary = nullif(item ->> 'finding_summary', ''),
        not_applicable_reason = nullif(item ->> 'not_applicable_reason', ''),
        observed_at = now(),
        observed_by = auth.uid()
    where id = (item ->> 'id')::uuid
      and inspection_id = target_id
      and school_id = selected_school_id;
    if not found then
      raise exception 'inspection_item_not_found' using errcode = 'P0002';
    end if;
    updated_count := updated_count + 1;
  end loop;
  perform set_config('app.safety_result_write', '', true);

  update public.safety_inspections
  set version = version + 1
  where id = target_id and school_id = selected_school_id;
  insert into public.safety_inspection_events(
    school_id, inspection_id, event_type, item_count, created_by
  ) values (
    selected_school_id, target_id, 'results_saved', updated_count, auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'safety_inspection.results_saved',
    'safety_inspection', target_id,
    jsonb_build_object('item_count', updated_count)
  );
  return expected_version + 1;
end;
$$;

create function public.record_safety_no_action_decision(
  target_inspection_id uuid,
  target_item_id uuid,
  expected_version integer,
  decision_reason text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_school_id uuid :=
    private.require_school_permission('safety_inspections.review');
  current_record public.safety_inspections%rowtype;
begin
  if decision_reason is null
    or char_length(btrim(decision_reason)) not between 3 and 500
    or decision_reason ~ '[<>]' then
    raise exception 'no_action_reason_required' using errcode = '22023';
  end if;

  select * into current_record
  from public.safety_inspections
  where id = target_inspection_id
    and school_id = selected_school_id
    and archived_at is null
  for update;
  if not found then
    raise exception 'inspection_not_found' using errcode = 'P0002';
  end if;
  if current_record.version <> expected_version then
    raise exception 'inspection_version_conflict' using errcode = '40001';
  end if;
  if current_record.status not in ('submitted', 'reviewed') then
    raise exception 'no_action_requires_review' using errcode = '23514';
  end if;

  perform set_config('app.safety_review_write', 'allowed', true);
  update public.safety_inspection_items
  set no_action_reason = btrim(decision_reason)
  where id = target_item_id
    and inspection_id = target_inspection_id
    and school_id = selected_school_id
    and result in ('needs_attention', 'hazard')
    and not exists (
      select 1 from public.safety_findings finding
      where finding.school_id = selected_school_id
        and finding.inspection_item_id = target_item_id
        and finding.archived_at is null
    );
  if not found then
    raise exception 'inspection_item_not_found' using errcode = 'P0002';
  end if;
  perform set_config('app.safety_review_write', '', true);

  update public.safety_inspections
  set version = version + 1
  where id = target_inspection_id and school_id = selected_school_id;
  insert into public.safety_inspection_events(
    school_id, inspection_id, event_type, item_count, created_by
  ) values (
    selected_school_id, target_inspection_id,
    'no_action_approved', 1, auth.uid()
  );
  perform private.write_audit(
    selected_school_id, 'safety_inspection.no_action_approved',
    'safety_inspection', target_inspection_id,
    jsonb_build_object('inspection_item_id', target_item_id)
  );
  return expected_version + 1;
end;
$$;

create view public.safety_inspection_list
with (security_invoker = true)
as
select
  inspection.id,
  inspection.school_id,
  inspection.reference_number,
  inspection.template_id,
  inspection.location_id,
  inspection.title,
  inspection.inspection_type,
  inspection.status,
  inspection.priority,
  inspection.scheduled_for,
  inspection.updated_at,
  inspection.assigned_to,
  inspection.version,
  inspection.archived_at,
  location.name as location_name,
  template.name as template_name,
  count(distinct item.id)::integer as total_items,
  count(distinct item.id) filter (where item.result is not null)::integer
    as answered_items,
  count(distinct finding.id)::integer as finding_count
from public.safety_inspections inspection
join public.school_locations location
  on location.school_id = inspection.school_id
 and location.id = inspection.location_id
join public.safety_checklist_templates template
  on template.school_id = inspection.school_id
 and template.id = inspection.template_id
left join public.safety_inspection_items item
  on item.school_id = inspection.school_id
 and item.inspection_id = inspection.id
left join public.safety_findings finding
  on finding.school_id = inspection.school_id
 and finding.inspection_id = inspection.id
 and finding.archived_at is null
group by inspection.id, location.name, template.name;

revoke all on public.safety_inspection_list from public, anon, authenticated;
grant select on public.safety_inspection_list to authenticated;
revoke execute on function public.record_safety_no_action_decision(
  uuid, uuid, integer, text
) from public, anon;
grant execute on function public.record_safety_no_action_decision(
  uuid, uuid, integer, text
) to authenticated;

commit;
