import "server-only";

import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import type {
  AttendanceQuery,
  ExcuseQuery,
  StudentAttendanceQuery,
} from "./schemas";
import { schoolDate } from "./utils";

type Row = Record<string, unknown>;

function relationRow(value: unknown): Row | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object" ? candidate as Row : null;
}

function relationName(value: unknown, fallback = "—") {
  return String(relationRow(value)?.name ?? fallback);
}

async function attendanceClient(permission: "attendance" | "excuses") {
  const context = await getAppContext();
  const allowed = permission === "attendance"
    ? hasPermission(context, "student_attendance.view")
      || hasPermission(context, "student_attendance.create")
    : hasPermission(context, "student_excuses.view");
  // المعلم المكلّف قد لا يحمل صلاحية دورية؛ RLS يحصر البيانات في تكليفه.
  if (!allowed && context.preview) redirect("/unauthorized");
  return { context, supabase: await createClient() };
}

export async function getAttendanceOptions() {
  const { context, supabase } = await attendanceClient("attendance");
  const schoolId = context.activeSchool.id;
  const [settings, years, terms, stages, grades, classrooms] = await Promise.all([
    supabase
      .from("attendance_settings")
      .select("*")
      .eq("school_id", schoolId)
      .maybeSingle(),
    supabase
      .from("academic_years")
      .select("id,name,start_date,end_date,status,is_current")
      .eq("school_id", schoolId)
      .in("status", ["active", "completed"])
      .is("archived_at", null)
      .order("start_date", { ascending: false }),
    supabase
      .from("academic_terms")
      .select("id,academic_year_id,name,start_date,end_date,status")
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("sequence"),
    supabase
      .from("education_stages")
      .select("id,name")
      .eq("school_id", schoolId)
      .eq("is_active", true)
      .is("archived_at", null)
      .order("sequence"),
    supabase
      .from("grade_levels")
      .select("id,education_stage_id,name")
      .eq("school_id", schoolId)
      .eq("is_active", true)
      .is("archived_at", null)
      .order("sequence"),
    supabase
      .from("classrooms")
      .select("id,academic_year_id,grade_level_id,name,code")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null)
      .order("code"),
  ]);
  if ([settings, years, terms, stages, grades, classrooms].some((x) => x.error)) {
    throw new Error("تعذر تحميل خيارات الحضور.");
  }
  const timezone = settings.data?.timezone ?? "Asia/Riyadh";
  return {
    settings: settings.data ?? {
      timezone,
      teacher_same_day_only: true,
      admin_backdate_limit_days: 30,
      auto_lock_after_days: 7,
      weekend_days: [5, 6],
    },
    today: schoolDate(timezone),
    years: years.data ?? [],
    terms: terms.data ?? [],
    stages: stages.data ?? [],
    grades: grades.data ?? [],
    classrooms: classrooms.data ?? [],
    canManageSettings: hasPermission(context, "student_attendance.approve"),
  };
}

export async function getExcuseCandidates() {
  const { context, supabase } = await attendanceClient("excuses");
  if (!hasPermission(context, "student_excuses.create")) return [];
  const result = await supabase
    .from("student_attendance_entries")
    .select(
      "id,status,student_id,students(full_name,student_number),student_attendance_registers!inner(attendance_date,status,classrooms(name,code)),student_attendance_excuses(id,archived_at)",
    )
    .eq("school_id", context.activeSchool.id)
    .in("status", ["absent", "late", "early_leave"])
    .in("student_attendance_registers.status", ["submitted", "approved", "locked"])
    .order("created_at", { ascending: false })
    .limit(50);
  if (result.error) throw new Error("تعذر تحميل إدخالات الأعذار المؤهلة.");
  return (result.data ?? []).filter((item) => {
    const excuses = item.student_attendance_excuses ?? [];
    return !excuses.some((excuse) => !excuse.archived_at);
  });
}

export async function getAttendanceRegisters(query: AttendanceQuery) {
  const { context, supabase } = await attendanceClient("attendance");
  const schoolId = context.activeSchool.id;
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("student_attendance_registers")
    .select(
      "id,attendance_date,status,version,created_at,created_by,submitted_at,approved_at,approved_by,classroom_id,academic_year_id,academic_term_id,classrooms(name,code,grade_level_id,grade_levels(name,education_stage_id,education_stages(name))),academic_years(name),academic_terms(name),student_attendance_entries(status)",
      { count: "exact" },
    )
    .eq("school_id", schoolId)
    .order("attendance_date", { ascending: false })
    .range(from, from + query.pageSize - 1);
  if (query.date) request = request.eq("attendance_date", query.date);
  if (query.year) request = request.eq("academic_year_id", query.year);
  if (query.term) request = request.eq("academic_term_id", query.term);
  if (query.classroom) request = request.eq("classroom_id", query.classroom);
  if (query.status) request = request.eq("status", query.status);
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل سجلات الحضور.");

  const filtered = (result.data ?? []).filter((register) => {
    const classroom = relationRow(register.classrooms);
    const grade = relationRow(classroom?.grade_levels);
    return (!query.grade || classroom?.grade_level_id === query.grade)
      && (!query.stage || grade?.education_stage_id === query.stage)
      && (!query.q
        || String(classroom?.name ?? "").includes(query.q)
        || String(classroom?.code ?? "").toLowerCase().includes(query.q.toLowerCase()));
  });
  const items = filtered.map((register) => {
    const entries = (register.student_attendance_entries ?? []) as Array<{
      status: string;
    }>;
    const counts = { present: 0, absent: 0, late: 0, early_leave: 0 };
    for (const entry of entries) {
      if (entry.status in counts) {
        counts[entry.status as keyof typeof counts] += 1;
      }
    }
    const classroom = relationRow(register.classrooms);
    const grade = relationRow(classroom?.grade_levels);
    return {
      ...register,
      classroomName: relationName(classroom),
      classroomCode: String(classroom?.code ?? "—"),
      gradeName: relationName(grade),
      stageName: relationName(grade?.education_stages),
      counts,
      total: entries.length,
    };
  });
  const total = result.count ?? 0;
  return {
    items,
    total,
    pageCount: Math.ceil(total / query.pageSize),
    canCreate: hasPermission(context, "student_attendance.create"),
  };
}

export async function getAttendanceRegister(
  attendanceDate: string,
  classroomId: string,
) {
  const { context, supabase } = await attendanceClient("attendance");
  const schoolId = context.activeSchool.id;
  const [classroom, register, enrollmentResult] = await Promise.all([
    supabase
      .from("classrooms")
      .select("id,name,code,academic_year_id,grade_level_id,academic_years(name,start_date,end_date),grade_levels(name,education_stages(name))")
      .eq("school_id", schoolId)
      .eq("id", classroomId)
      .maybeSingle(),
    supabase
      .from("student_attendance_registers")
      .select("*,student_attendance_entries(*)")
      .eq("school_id", schoolId)
      .eq("classroom_id", classroomId)
      .eq("attendance_date", attendanceDate)
      .maybeSingle(),
    supabase
      .from("student_enrollments")
      .select("id,student_id,effective_from,effective_to,students(id,full_name,student_number,status)")
      .eq("school_id", schoolId)
      .eq("classroom_id", classroomId)
      .lte("effective_from", attendanceDate)
      .is("archived_at", null)
      .order("created_at"),
  ]);
  if (classroom.error || register.error || enrollmentResult.error) {
    throw new Error("تعذر تحميل دفتر حضور الفصل.");
  }
  if (!classroom.data) notFound();
  const enrollments = (enrollmentResult.data ?? []).filter(
    (item) => !item.effective_to || item.effective_to >= attendanceDate,
  );
  return {
    classroom: classroom.data,
    register: register.data,
    enrollments,
    permissions: {
      create: hasPermission(context, "student_attendance.create"),
      update: hasPermission(context, "student_attendance.update"),
      submit: hasPermission(context, "student_attendance.submit"),
      return: hasPermission(context, "student_attendance.return"),
      approve: hasPermission(context, "student_attendance.approve"),
      reopen: hasPermission(context, "student_attendance.reopen"),
      lock: hasPermission(context, "student_attendance.lock"),
    },
  };
}

export async function getExcuses(query: ExcuseQuery) {
  const { context, supabase } = await attendanceClient("excuses");
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("student_attendance_excuses")
    .select(
      "id,status,reason,review_note,submitted_at,reviewed_at,archived_at,student_id,students(full_name,student_number),student_attendance_entries(status,student_attendance_registers(attendance_date,classrooms(name,code)))",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .is("archived_at", null)
    .order("submitted_at", { ascending: false })
    .range(from, from + query.pageSize - 1);
  if (query.status) request = request.eq("status", query.status);
  if (query.q) request = request.or(`reason.ilike.%${query.q}%,review_note.ilike.%${query.q}%`);
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل أعذار الحضور.");
  const items = (result.data ?? []).filter((item) => {
    const entry = relationRow(item.student_attendance_entries);
    const register = relationRow(entry?.student_attendance_registers);
    return !query.date || register?.attendance_date === query.date;
  });
  const total = result.count ?? 0;
  return {
    items,
    total,
    pageCount: Math.ceil(total / query.pageSize),
    canReview: hasPermission(context, "student_excuses.review"),
    canArchive: hasPermission(context, "student_excuses.archive"),
  };
}

export async function getStudentAttendance(
  studentId: string,
  query: StudentAttendanceQuery,
) {
  const { context, supabase } = await attendanceClient("attendance");
  if (!hasPermission(context, "students.view")) return null;
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("student_attendance_entries")
    .select(
      "id,status,late_minutes,arrival_time,leave_time,note,student_attendance_registers!inner(attendance_date,status,classrooms(name,code)),student_attendance_excuses(status,reason)",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .range(from, from + query.pageSize - 1);
  if (query.status) request = request.eq("status", query.status);
  if (query.from) {
    request = request.gte("student_attendance_registers.attendance_date", query.from);
  }
  if (query.to) {
    request = request.lte("student_attendance_registers.attendance_date", query.to);
  }
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل سجل حضور الطالب.");
  const counts = { present: 0, absent: 0, late: 0, early_leave: 0 };
  for (const item of result.data ?? []) {
    if (item.status in counts) counts[item.status as keyof typeof counts] += 1;
  }
  const total = result.count ?? 0;
  return {
    items: result.data ?? [],
    counts,
    total,
    pageCount: Math.ceil(total / query.pageSize),
  };
}

export async function getDailyAttendanceMetrics() {
  const { context, supabase } = await attendanceClient("attendance");
  if (!hasPermission(context, "student_attendance.view")) return null;
  const options = await getAttendanceOptions();
  const today = options.today;
  const schoolId = context.activeSchool.id;
  const [enrollments, registers] = await Promise.all([
    supabase
      .from("student_enrollments")
      .select("id,classroom_id,effective_from,effective_to")
      .eq("school_id", schoolId)
      .lte("effective_from", today)
      .is("archived_at", null),
    supabase
      .from("student_attendance_registers")
      .select("id,status,classroom_id,student_attendance_entries(status)")
      .eq("school_id", schoolId)
      .eq("attendance_date", today),
  ]);
  if (enrollments.error || registers.error) return null;
  const expectedRows = (enrollments.data ?? []).filter(
    (item) => !item.effective_to || item.effective_to >= today,
  );
  const expectedClassrooms = new Set(expectedRows.map((item) => item.classroom_id));
  const recordedClassrooms = new Set((registers.data ?? []).map((item) => item.classroom_id));
  const counts = { present: 0, absent: 0, late: 0, early_leave: 0 };
  for (const register of registers.data ?? []) {
    for (const entry of register.student_attendance_entries ?? []) {
      if (entry.status in counts) counts[entry.status as keyof typeof counts] += 1;
    }
  }
  const recorded = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return {
    today,
    expected: expectedRows.length,
    ...counts,
    unrecordedClassrooms: [...expectedClassrooms]
      .filter((id) => !recordedClassrooms.has(id)).length,
    pendingApproval: (registers.data ?? [])
      .filter((item) => item.status === "submitted").length,
    completionRate: expectedRows.length
      ? Math.round((recorded / expectedRows.length) * 100)
      : 0,
  };
}
