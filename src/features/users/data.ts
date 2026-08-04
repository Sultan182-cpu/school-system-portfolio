import "server-only";

import { notFound, redirect } from "next/navigation";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { createClient } from "@/lib/supabase/server";
import type { PermissionKey } from "@/types/auth";
import { userListQuerySchema } from "./schemas";

async function scoped(permission: PermissionKey) {
  const context = await getAppContext();
  if (!hasPermission(context, permission)) redirect("/unauthorized");
  return { context, supabase: await createClient() };
}

export async function getUsers(raw: Record<string, string | undefined>) {
  const query = userListQuerySchema.parse(raw);
  const { context, supabase } = await scoped("users.view");
  if (context.preview) return { query, items: [], total: 0, pageCount: 0, roles: [] };
  const [users, roles] = await Promise.all([
    supabase.rpc("list_school_users", {
      search_query: query.q || null,
      status_filter: query.status || null,
      role_filter: query.role || null,
      page_number: query.page,
      page_size: 20,
    }),
    supabase
      .from("roles")
      .select("id,key,name")
      .eq("school_id", context.activeSchool.id)
      .order("name"),
  ]);
  if (users.error || roles.error) throw new Error("تعذر تحميل دليل المستخدمين.");
  const items = (users.data ?? []) as Array<Record<string, unknown>>;
  const total = Number(items[0]?.total_count ?? 0);
  return {
    query,
    items,
    total,
    pageCount: Math.ceil(total / 20),
    roles: roles.data ?? [],
  };
}

export async function getInvitationOptions() {
  const { context, supabase } = await scoped("invitations.create");
  const [roles, staff] = await Promise.all([
    supabase
      .from("roles")
      .select("id,key,name")
      .eq("school_id", context.activeSchool.id)
      .order("name"),
    supabase
      .from("staff")
      .select("id,full_name,employee_number,email")
      .eq("school_id", context.activeSchool.id)
      .is("profile_id", null)
      .is("archived_at", null)
      .order("full_name"),
  ]);
  if (roles.error || staff.error) throw new Error("تعذر تحميل خيارات الدعوة.");
  return { roles: roles.data ?? [], staff: staff.data ?? [] };
}

export async function getInvitations() {
  const { context, supabase } = await scoped("invitations.view");
  const result = await supabase
    .from("school_invitations")
    .select("id,email,full_name,status,expires_at,send_count,last_sent_at,failure_code,accepted_at,cancelled_at,created_at,roles(name,key),staff(full_name,employee_number)")
    .eq("school_id", context.activeSchool.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (result.error) throw new Error("تعذر تحميل الدعوات.");
  return result.data ?? [];
}

export async function getUserDetail(memberId: string) {
  const { context, supabase } = await scoped("users.view");
  const detail = await supabase.rpc("get_school_user_details", { member_id: memberId });
  if (detail.error || !detail.data) notFound();
  const [roles, staff, roleHistory, statusHistory, linkHistory] = await Promise.all([
    supabase.from("roles").select("id,key,name").eq("school_id", context.activeSchool.id).order("name"),
    supabase.from("staff").select("id,full_name,employee_number,email,profile_id").eq("school_id", context.activeSchool.id).is("archived_at", null).order("full_name"),
    hasPermission(context, "roles.review")
      ? supabase.from("role_assignment_history").select("id,action,source,created_at,roles(name,key)").eq("school_id", context.activeSchool.id).eq("school_member_id", memberId).order("created_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [], error: null }),
    hasPermission(context, "roles.review")
      ? supabase.from("membership_status_history").select("id,from_status,to_status,reason,created_at").eq("school_id", context.activeSchool.id).eq("school_member_id", memberId).order("created_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [], error: null }),
    hasPermission(context, "user_staff_links.view")
      ? supabase.from("user_staff_link_history").select("id,action,created_at,staff(full_name,employee_number)").eq("school_id", context.activeSchool.id).eq("school_member_id", memberId).order("created_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (roles.error || staff.error || roleHistory.error || statusHistory.error || linkHistory.error) {
    throw new Error("تعذر تحميل تفاصيل المستخدم.");
  }
  return {
    context,
    detail: detail.data as Record<string, unknown>,
    roles: roles.data ?? [],
    staff: staff.data ?? [],
    roleHistory: roleHistory.data ?? [],
    statusHistory: statusHistory.data ?? [],
    linkHistory: linkHistory.data ?? [],
  };
}

export async function getRolesReview() {
  const { context, supabase } = await scoped("roles.view");
  const [roles, assignments, history] = await Promise.all([
    supabase
      .from("roles")
      .select("id,key,name,role_permissions(permissions(key,description))")
      .eq("school_id", context.activeSchool.id)
      .order("name"),
    supabase
      .from("school_member_roles")
      .select("role_id")
      .eq("school_id", context.activeSchool.id),
    hasPermission(context, "roles.review")
      ? supabase
          .from("role_assignment_history")
          .select("id,action,source,created_at,roles(name),school_member_id")
          .eq("school_id", context.activeSchool.id)
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (roles.error || assignments.error || history.error) throw new Error("تعذر تحميل مراجعة الأدوار.");
  const counts = new Map<string, number>();
  for (const row of assignments.data ?? []) counts.set(row.role_id, (counts.get(row.role_id) ?? 0) + 1);
  return { roles: roles.data ?? [], counts, history: history.data ?? [] };
}

export async function getAccessLogs(raw: Record<string, string | undefined>) {
  const { context, supabase } = await scoped("access_logs.view");
  const page = Math.max(1, Number(raw.page) || 1);
  const pageSize = 30;
  let query = supabase
    .from("access_events")
    .select("id,event_type,result,actor_user_id,subject_user_id,user_agent_summary,metadata,created_at", { count: "exact" })
    .eq("school_id", context.activeSchool.id)
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (raw.type) query = query.eq("event_type", raw.type);
  if (raw.result === "success" || raw.result === "failure") query = query.eq("result", raw.result);
  const result = await query;
  if (result.error) throw new Error("تعذر تحميل سجل الوصول.");
  return {
    items: result.data ?? [],
    page,
    total: result.count ?? 0,
    pageCount: Math.ceil((result.count ?? 0) / pageSize),
  };
}

export async function getAccessReview() {
  const { context, supabase } = await scoped("user_sessions.view");
  const [members, invitations, events] = await Promise.all([
    supabase.from("school_members").select("status", { count: "exact", head: false }).eq("school_id", context.activeSchool.id),
    supabase.from("school_invitations").select("status", { count: "exact", head: false }).eq("school_id", context.activeSchool.id),
    hasPermission(context, "access_logs.view")
      ? supabase.from("access_events").select("id", { count: "exact", head: true }).eq("school_id", context.activeSchool.id).gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString())
      : Promise.resolve({ count: null, error: null }),
  ]);
  if (members.error || invitations.error || events.error) throw new Error("تعذر تحميل مراجعة الوصول.");
  const byStatus = (members.data ?? []).reduce<Record<string, number>>((acc, row) => {
    acc[row.status] = (acc[row.status] ?? 0) + 1;
    return acc;
  }, {});
  return { byStatus, invitations: invitations.data ?? [], events30d: events.count ?? 0 };
}
