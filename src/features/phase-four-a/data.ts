import "server-only";

import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import type { AppContext } from "@/types/auth";
import type { FollowUpQuery, ProfileFollowUpQuery } from "./schemas";
import type { FollowUpPermissionSet, TargetType } from "./types";

type Row = Record<string, unknown>;

function relationRow(value: unknown): Row | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object" ? candidate as Row : null;
}

function permissions(context: AppContext): FollowUpPermissionSet {
  return {
    create: hasPermission(context, "follow_ups.create"),
    update: hasPermission(context, "follow_ups.update"),
    assign: hasPermission(context, "follow_ups.assign"),
    changeStatus: hasPermission(context, "follow_ups.change-status"),
    complete: hasPermission(context, "follow_ups.complete"),
    reopen: hasPermission(context, "follow_ups.reopen"),
    archive: hasPermission(context, "follow_ups.archive"),
    restrictedView: hasPermission(context, "follow_ups.restricted-view"),
    restrictedManage: hasPermission(context, "follow_ups.restricted-manage"),
    comment: hasPermission(context, "follow_up_comments.create"),
    manageCategories: hasPermission(context, "follow_up_categories.manage"),
  };
}

async function followUpClient() {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, "follow_ups.view")) {
    redirect("/unauthorized");
  }
  return { context, supabase: await createClient(), permissions: permissions(context) };
}

async function loadMemberNames(
  supabase: Awaited<ReturnType<typeof createClient>>,
  schoolId: string,
  memberIds: string[],
) {
  const uniqueIds = [...new Set(memberIds)].filter(Boolean);
  if (!uniqueIds.length) return new Map<string, string>();
  const members = await supabase
    .from("school_members")
    .select("id,user_id")
    .eq("school_id", schoolId)
    .in("id", uniqueIds);
  if (members.error) throw new Error("تعذر تحميل أسماء مسؤولي المتابعة.");
  const userIds = [...new Set((members.data ?? []).map((member) => member.user_id))];
  const profiles = userIds.length
    ? await supabase.from("profiles").select("id,full_name").in("id", userIds)
    : { data: [], error: null };
  if (profiles.error) throw new Error("تعذر تحميل أسماء مسؤولي المتابعة.");
  const profileNames = new Map(
    (profiles.data ?? []).map((profile) => [profile.id, profile.full_name]),
  );
  return new Map(
    (members.data ?? []).map((member) => [
      member.id,
      profileNames.get(member.user_id) ?? "عضو مدرسة",
    ]),
  );
}

export async function getFollowUpOptions() {
  const { context, supabase, permissions: permissionSet } = await followUpClient();
  const schoolId = context.activeSchool.id;
  const [categories, students, staff, members] = await Promise.all([
    supabase
      .from("follow_up_categories")
      .select("id,name,target_scope")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null)
      .order("name"),
    supabase
      .from("students")
      .select("id,full_name,student_number")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null)
      .order("full_name")
      .limit(300),
    supabase
      .from("staff")
      .select("id,full_name,employee_number,staff_type")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null)
      .order("full_name")
      .limit(300),
    permissionSet.assign
      ? supabase
        .from("school_members")
        .select("id,user_id")
        .eq("school_id", schoolId)
        .eq("status", "active")
        .order("created_at")
        .limit(300)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (categories.error || students.error || staff.error || members.error) {
    throw new Error("تعذر تحميل خيارات المتابعة.");
  }
  const memberIds = (members.data ?? []).map((member) => member.id);
  const memberNames = await loadMemberNames(supabase, schoolId, memberIds);
  return {
    categories: (categories.data ?? []).map((category) => ({
      id: category.id,
      label: category.name,
      scope: category.target_scope,
    })),
    students: (students.data ?? []).map((student) => ({
      id: student.id,
      label: `${student.full_name} — ${student.student_number}`,
    })),
    staff: (staff.data ?? []).map((employee) => ({
      id: employee.id,
      label: `${employee.full_name} — ${employee.employee_number}`,
    })),
    members: memberIds.map((id) => ({ id, label: memberNames.get(id) ?? "عضو مدرسة" })),
    permissions: permissionSet,
  };
}

async function currentMemberId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  schoolId: string,
  userId: string,
) {
  const result = await supabase
    .from("school_members")
    .select("id")
    .eq("school_id", schoolId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  return result.data?.id ?? null;
}

export async function getFollowUpMetrics() {
  const { context, supabase } = await followUpClient();
  const schoolId = context.activeSchool.id;
  const now = new Date();
  const soon = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const memberId = await currentMemberId(supabase, schoolId, context.user.id);
  const base = () => supabase
    .from("follow_ups")
    .select("id", { count: "exact", head: true })
    .eq("school_id", schoolId)
    .is("archived_at", null);
  const [open, overdue, high, waiting, dueSoon, assigned] = await Promise.all([
    base().in("status", ["new", "in_progress", "waiting"]),
    base().in("status", ["new", "in_progress", "waiting"]).lt("due_at", now.toISOString()),
    base().in("status", ["new", "in_progress", "waiting"]).in("priority", ["high", "urgent"]),
    base().eq("status", "waiting"),
    base().in("status", ["new", "in_progress", "waiting"]).gte("due_at", now.toISOString()).lte("due_at", soon.toISOString()),
    memberId
      ? supabase
        .from("follow_up_assignees")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("school_member_id", memberId)
        .is("removed_at", null)
      : Promise.resolve({ count: 0, error: null }),
  ]);
  if ([open, overdue, high, waiting, dueSoon, assigned].some((item) => item.error)) {
    throw new Error("تعذر تحميل مؤشرات المتابعات.");
  }
  return {
    open: open.count ?? 0,
    overdue: overdue.count ?? 0,
    high: high.count ?? 0,
    waiting: waiting.count ?? 0,
    dueSoon: dueSoon.count ?? 0,
    assigned: assigned.count ?? 0,
  };
}

export async function getFollowUps(query: FollowUpQuery) {
  const { context, supabase, permissions: permissionSet } = await followUpClient();
  const schoolId = context.activeSchool.id;
  let allowedIds: string[] | null = null;
  if (query.assignee) {
    const assigned = await supabase
      .from("follow_up_assignees")
      .select("follow_up_id")
      .eq("school_id", schoolId)
      .eq("school_member_id", query.assignee)
      .is("removed_at", null)
      .limit(1000);
    if (assigned.error) throw new Error("تعذر تطبيق فلتر المسؤول.");
    allowedIds = (assigned.data ?? []).map((item) => item.follow_up_id);
    if (!allowedIds.length) return { items: [], total: 0, pageCount: 0, permissions: permissionSet };
  }
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("follow_ups")
    .select(
      "id,reference_number,target_type,student_id,staff_id,title,priority,status,visibility,due_at,next_action_at,updated_at,archived_at,version,follow_up_categories(name),students(full_name,student_number),staff(full_name,employee_number),follow_up_assignees(school_member_id,assignment_role,removed_at)",
      { count: "exact" },
    )
    .eq("school_id", schoolId)
    .is("archived_at", null);
  if (query.q) request = request.or(`reference_number.ilike.%${query.q}%,title.ilike.%${query.q}%`);
  if (query.target) request = request.eq("target_type", query.target);
  if (query.targetId && query.target === "student") request = request.eq("student_id", query.targetId);
  if (query.targetId && query.target === "staff") request = request.eq("staff_id", query.targetId);
  if (query.category) request = request.eq("category_id", query.category);
  if (query.priority) request = request.eq("priority", query.priority);
  if (query.status) request = request.eq("status", query.status);
  if (query.visibility) request = request.eq("visibility", query.visibility);
  if (query.overdue) request = request
    .in("status", ["new", "in_progress", "waiting"])
    .lt("due_at", new Date().toISOString());
  if (query.from) request = request.gte("due_at", `${query.from}T00:00:00+03:00`);
  if (query.to) request = request.lte("due_at", `${query.to}T23:59:59+03:00`);
  if (allowedIds) request = request.in("id", allowedIds);
  if (query.sort === "due_asc") {
    request = request.order("due_at", { ascending: true, nullsFirst: false }).order("id");
  } else if (query.sort === "priority_desc") {
    request = request.order("priority", { ascending: false }).order("updated_at", { ascending: false });
  } else {
    request = request.order("updated_at", { ascending: false }).order("id", { ascending: false });
  }
  const result = await request.range(from, from + query.pageSize - 1);
  if (result.error) throw new Error("تعذر تحميل قائمة المتابعات.");
  const memberIds = (result.data ?? []).flatMap((item) =>
    (item.follow_up_assignees ?? [])
      .filter((assignee) => !assignee.removed_at)
      .map((assignee) => assignee.school_member_id),
  );
  const memberNames = await loadMemberNames(supabase, schoolId, memberIds);
  const items = (result.data ?? []).map((item) => {
    const assignees = (item.follow_up_assignees ?? []).filter((assignee) => !assignee.removed_at);
    const owner = assignees.find((assignee) => assignee.assignment_role === "owner");
    const student = relationRow(item.students);
    const employee = relationRow(item.staff);
    const category = relationRow(item.follow_up_categories);
    return {
      ...item,
      targetName: String(student?.full_name ?? employee?.full_name ?? "هدف غير متاح"),
      targetNumber: String(student?.student_number ?? employee?.employee_number ?? ""),
      categoryName: String(category?.name ?? "تصنيف غير متاح"),
      ownerName: owner ? memberNames.get(owner.school_member_id) ?? "مسؤول متابعة" : "غير مسند",
    };
  });
  const total = result.count ?? 0;
  return { items, total, pageCount: Math.ceil(total / query.pageSize), permissions: permissionSet };
}

export async function getFollowUp(followUpId: string) {
  const { context, supabase, permissions: permissionSet } = await followUpClient();
  const schoolId = context.activeSchool.id;
  const result = await supabase
    .from("follow_ups")
    .select("*,follow_up_categories(id,name,target_scope),students(id,full_name,student_number),staff(id,full_name,employee_number,staff_type),follow_up_assignees(*),follow_up_comments(*),follow_up_status_history(*),follow_up_events(*)")
    .eq("school_id", schoolId)
    .eq("id", followUpId)
    .maybeSingle();
  if (result.error) throw new Error("تعذر تحميل المتابعة.");
  if (!result.data) notFound();
  const assignees = (result.data.follow_up_assignees ?? []) as Array<{
    id: string;
    school_member_id: string;
    assignment_role: string;
    assigned_by: string;
    removed_at: string | null;
    [key: string]: unknown;
  }>;
  const comments = (result.data.follow_up_comments ?? []) as Array<{ created_by: string }>;
  const history = (result.data.follow_up_status_history ?? []) as Array<{ changed_by: string }>;
  const events = (result.data.follow_up_events ?? []) as Array<{ created_by: string }>;
  const actorIds = [
    result.data.created_by,
    ...assignees.map((item) => item.assigned_by),
    ...comments.map((item) => item.created_by),
    ...history.map((item) => item.changed_by),
    ...events.map((item) => item.created_by),
  ];
  const memberIds = assignees.map((item) => item.school_member_id);
  const memberNames = await loadMemberNames(supabase, schoolId, memberIds);
  const profiles = await supabase.from("profiles").select("id,full_name").in("id", [...new Set(actorIds)]);
  const actorNames = new Map((profiles.data ?? []).map((profile) => [profile.id, profile.full_name]));
  const student = relationRow(result.data.students);
  const employee = relationRow(result.data.staff);
  const category = relationRow(result.data.follow_up_categories);
  return {
    followUp: {
      ...result.data,
      targetName: String(student?.full_name ?? employee?.full_name ?? "هدف غير متاح"),
      targetNumber: String(student?.student_number ?? employee?.employee_number ?? ""),
      categoryName: String(category?.name ?? "تصنيف غير متاح"),
    },
    assignees: assignees.map((assignee) => ({
      ...assignee,
      name: memberNames.get(assignee.school_member_id) ?? "عضو مدرسة",
    })),
    actorNames,
    permissions: permissionSet,
  };
}

export async function getProfileFollowUps(
  targetType: TargetType,
  targetId: string,
  query: ProfileFollowUpQuery,
) {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, "follow_ups.view")) return null;
  const supabase = await createClient();
  const schoolId = context.activeSchool.id;
  const from = (query.followUpPage - 1) * 6;
  let request = supabase
    .from("follow_ups")
    .select("id,reference_number,priority,status,due_at,archived_at,follow_up_categories(name),follow_up_assignees(school_member_id,assignment_role,removed_at)", { count: "exact" })
    .eq("school_id", schoolId)
    .eq(targetType === "student" ? "student_id" : "staff_id", targetId)
    .is("archived_at", null)
    .order("updated_at", { ascending: false })
    .range(from, from + 5);
  if (query.followUpStatus) request = request.eq("status", query.followUpStatus);
  const [result, summary] = await Promise.all([
    request,
    supabase
      .from("follow_ups")
      .select("status,due_at,archived_at")
      .eq("school_id", schoolId)
      .eq(targetType === "student" ? "student_id" : "staff_id", targetId)
      .is("archived_at", null),
  ]);
  if (result.error || summary.error) throw new Error("تعذر تحميل متابعات الملف.");
  const memberIds = (result.data ?? []).flatMap((item) =>
    (item.follow_up_assignees ?? []).map((assignee) => assignee.school_member_id),
  );
  const memberNames = await loadMemberNames(supabase, schoolId, memberIds);
  const now = Date.now();
  const counts = { active: 0, completed: 0, overdue: 0 };
  for (const item of summary.data ?? []) {
    if (["new", "in_progress", "waiting"].includes(item.status)) counts.active += 1;
    if (item.status === "completed") counts.completed += 1;
    if (item.due_at && new Date(item.due_at).getTime() < now && !["completed", "cancelled"].includes(item.status)) counts.overdue += 1;
  }
  const items = (result.data ?? []).map((item) => {
    const owner = (item.follow_up_assignees ?? []).find((assignee) => assignee.assignment_role === "owner" && !assignee.removed_at);
    return {
      ...item,
      categoryName: String(relationRow(item.follow_up_categories)?.name ?? "—"),
      ownerName: owner ? memberNames.get(owner.school_member_id) ?? "مسؤول متابعة" : "غير مسند",
    };
  });
  const total = result.count ?? 0;
  return { items, counts, total, pageCount: Math.ceil(total / 6) };
}
