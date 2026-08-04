-- Remove PostgreSQL's default EXECUTE grant from every application routine.
-- Public API functions keep their explicit authenticated/service_role grants
-- from the phase migrations; private RLS helpers are granted narrowly below.
revoke execute on all functions in schema public from public, anon;
revoke execute on all functions in schema private from public, anon;

grant execute on function private.active_school_member(uuid, uuid) to authenticated;
grant execute on function private.can_view_safety_inspection(uuid, uuid) to authenticated;
grant execute on function private.can_view_safety_finding(uuid, uuid) to authenticated;
grant execute on function private.can_view_inventory(uuid, uuid) to authenticated;
grant execute on function private.can_view_maintenance(uuid, uuid) to authenticated;
