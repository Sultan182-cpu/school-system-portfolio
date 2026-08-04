import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import type { AttendanceQuery, ExcuseQuery, StaffAttendanceQuery } from "./schemas";
import { isExpectedStaffRecord, isSelfProtected, schoolDate } from "./utils";

type Row = Record<string, unknown>;

export function relationRow(value: unknown): Row | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object" ? candidate as Row : null;
}

async function attendanceClient(permission: "attendance" | "excuses") {
  const context = await getAppContext();
  const allowed = permission === "attendance"
    ? hasPermission(context, "staff_attendance.view")
      || hasPermission(context, "staff_attendance.create")
    : hasPermission(context, "staff_excuses.view")
      || hasPermission(context, "staff_excuses.create");
  if (!allowed || context.preview) redirect("/unauthorized");
  return { context, supabase: await createClient() };
}

export async function getAttendanceOptions() {
  const { context, supabase } = await attendanceClient("attendance");
  const result = await supabase
    .from("staff_attendance_settings")
    .select("*")
    .eq("school_id", context.activeSchool.id)
    .maybeSingle();
  if (result.error) throw new Error("تعذر تحميل إعدادات حضور الموظفين.");
  const settings = result.data ?? {
    timezone: "Asia/Riyadh",
    workday_start_time: "06:30",
    late_after_time: "06:45",
    entry_end_time: "09:00",
    admin_backdate_limit_days: 30,
    auto_lock_after_days: 7,
    weekend_days: [5, 6],
  };
  return {
    settings,
    today: schoolDate(settings.timezone),
    canCreate: hasPermission(context, "staff_attendance.create"),
    canManageSettings: hasPermission(context, "staff_attendance.approve"),
  };
}

export async function getAttendanceRegisters(query: AttendanceQuery) {
  const { context, supabase } = await attendanceClient("attendance");
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("staff_attendance_registers")
    .select(
      "id,attendance_date,status,version,created_at,created_by,submitted_at,submitted_by,approved_at,approved_by,staff_attendance_entries(status,staff_id,staff(staff_type))",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .order("attendance_date", { ascending: false })
    .range(from, from + query.pageSize - 1);
  if (query.date) request = request.eq("attendance_date", query.date);
  if (query.status) request = request.eq("status", query.status);
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل سجلات حضور الموظفين.");
  const items = (result.data ?? []).map((register) => {
    const entries = (register.staff_attendance_entries ?? []) as Array<{
      status: string;
      staff?: unknown;
    }>;
    const selected = entries.filter((entry) => {
      const employee = relationRow(entry.staff);
      return (!query.entryStatus || entry.status === query.entryStatus)
        && (!query.staffType || employee?.staff_type === query.staffType);
    });
    const counts = { present: 0, absent: 0, late: 0, early_leave: 0 };
    for (const entry of entries) {
      if (entry.status in counts) counts[entry.status as keyof typeof counts] += 1;
    }
    return { ...register, counts, total: entries.length, matches: selected.length };
  }).filter((register) => {
    if (query.entryStatus || query.staffType) return register.matches > 0;
    return !query.q || register.attendance_date.includes(query.q);
  });
  const total = result.count ?? 0;
  return { items, total, pageCount: Math.ceil(total / query.pageSize) };
}

export async function getAttendanceRegister(attendanceDate: string) {
  const { context, supabase } = await attendanceClient("attendance");
  const schoolId = context.activeSchool.id;
  const [register, employees] = await Promise.all([
    supabase
      .from("staff_attendance_registers")
      .select("*,staff_attendance_entries(*)")
      .eq("school_id", schoolId)
      .eq("attendance_date", attendanceDate)
      .maybeSingle(),
    supabase
      .from("staff")
      .select("id,profile_id,full_name,employee_number,staff_type,job_title,hire_date,status")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null)
      .order("staff_type")
      .order("full_name"),
  ]);
  if (register.error || employees.error) {
    throw new Error("تعذر تحميل دفتر حضور الموظفين.");
  }
  const expectedStaff = (employees.data ?? []).filter((employee) =>
    isExpectedStaffRecord(employee, attendanceDate)
  );
  const isPrivilegedSelfEditor = hasPermission(context, "staff_attendance.approve");
  return {
    register: register.data,
    employees: expectedStaff.map((employee) => ({
      ...employee,
      selfProtected: isSelfProtected(employee.profile_id, context.user.id, isPrivilegedSelfEditor),
    })),
    permissions: {
      create: hasPermission(context, "staff_attendance.create"),
      update: hasPermission(context, "staff_attendance.update"),
      submit: hasPermission(context, "staff_attendance.submit"),
      return: hasPermission(context, "staff_attendance.return"),
      approve: hasPermission(context, "staff_attendance.approve"),
      reopen: hasPermission(context, "staff_attendance.reopen"),
      lock: hasPermission(context, "staff_attendance.lock"),
    },
  };
}

export async function getExcuseCandidates() {
  const { context, supabase } = await attendanceClient("excuses");
  if (!hasPermission(context, "staff_excuses.create")) return [];
  const result = await supabase
    .from("staff_attendance_entries")
    .select(
      "id,status,staff_id,staff(full_name,employee_number),staff_attendance_registers!inner(attendance_date,status),staff_attendance_excuses(id,archived_at)",
    )
    .eq("school_id", context.activeSchool.id)
    .in("status", ["absent", "late", "early_leave"])
    .in("staff_attendance_registers.status", ["submitted", "approved", "locked"])
    .order("created_at", { ascending: false })
    .limit(50);
  if (result.error) throw new Error("تعذر تحميل إدخالات الأعذار المؤهلة.");
  return (result.data ?? []).filter((item) => {
    const excuses = item.staff_attendance_excuses ?? [];
    return !excuses.some((excuse) => !excuse.archived_at);
  });
}

export async function getExcuses(query: ExcuseQuery) {
  const { context, supabase } = await attendanceClient("excuses");
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("staff_attendance_excuses")
    .select(
      "id,status,reason,review_note,submitted_by,submitted_at,reviewed_by,reviewed_at,archived_at,staff_id,staff(full_name,employee_number),staff_attendance_entries(status,staff_attendance_registers(attendance_date))",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .is("archived_at", null)
    .order("submitted_at", { ascending: false })
    .range(from, from + query.pageSize - 1);
  if (query.status) request = request.eq("status", query.status);
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل أعذار الموظفين.");
  const items = (result.data ?? []).filter((item) => {
    const employee = relationRow(item.staff);
    const entry = relationRow(item.staff_attendance_entries);
    const register = relationRow(entry?.staff_attendance_registers);
    const matchesSearch = !query.q
      || String(employee?.full_name ?? "").includes(query.q)
      || String(employee?.employee_number ?? "").toLowerCase().includes(query.q.toLowerCase());
    return matchesSearch && (!query.date || register?.attendance_date === query.date);
  });
  const total = result.count ?? 0;
  return {
    items,
    total,
    pageCount: Math.ceil(total / query.pageSize),
    canReview: hasPermission(context, "staff_excuses.review"),
    canArchive: hasPermission(context, "staff_excuses.archive"),
  };
}

export async function getStaffAttendance(staffId: string, query: StaffAttendanceQuery) {
  const { context, supabase } = await attendanceClient("attendance");
  if (!hasPermission(context, "staff.view")) return null;
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("staff_attendance_entries")
    .select(
      "id,status,late_minutes,arrival_time,leave_time,staff_attendance_registers!inner(attendance_date,status),staff_attendance_excuses(status)",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .eq("staff_id", staffId)
    .order("created_at", { ascending: false })
    .range(from, from + query.pageSize - 1);
  if (query.status) request = request.eq("status", query.status);
  if (query.from) request = request.gte("staff_attendance_registers.attendance_date", query.from);
  if (query.to) request = request.lte("staff_attendance_registers.attendance_date", query.to);
  const [result, summary] = await Promise.all([
    request,
    supabase
      .from("staff_attendance_entries")
      .select("status,staff_attendance_excuses(status)")
      .eq("school_id", context.activeSchool.id)
      .eq("staff_id", staffId),
  ]);
  if (result.error || summary.error) throw new Error("تعذر تحميل سجل حضور الموظف.");
  const counts = { present: 0, absent: 0, late: 0, early_leave: 0, excuses: 0 };
  for (const item of summary.data ?? []) {
    if (item.status in counts) counts[item.status as keyof typeof counts] += 1;
    counts.excuses += item.staff_attendance_excuses?.length ?? 0;
  }
  const total = result.count ?? 0;
  return { items: result.data ?? [], counts, total, pageCount: Math.ceil(total / query.pageSize) };
}

export async function getDailyStaffAttendanceMetrics() {
  const { context, supabase } = await attendanceClient("attendance");
  const options = await getAttendanceOptions();
  const today = options.today;
  const schoolId = context.activeSchool.id;
  const [employees, register] = await Promise.all([
    supabase
      .from("staff")
      .select("id,hire_date")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null),
    supabase
      .from("staff_attendance_registers")
      .select("id,status,staff_attendance_entries(status)")
      .eq("school_id", schoolId)
      .eq("attendance_date", today)
      .maybeSingle(),
  ]);
  if (employees.error || register.error) return null;
  const expected = (employees.data ?? []).filter((employee) =>
    isExpectedStaffRecord({ ...employee, status: "active", archived_at: null }, today)
  ).length;
  const counts = { present: 0, absent: 0, late: 0, early_leave: 0 };
  for (const entry of register.data?.staff_attendance_entries ?? []) {
    if (entry.status in counts) counts[entry.status as keyof typeof counts] += 1;
  }
  return {
    today,
    expected,
    ...counts,
    registerStatus: register.data?.status ?? null,
    pendingApproval: register.data?.status === "submitted",
    recorded: Boolean(register.data),
  };
}
