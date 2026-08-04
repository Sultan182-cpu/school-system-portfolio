import "server-only";

import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import type { PermissionKey } from "@/types/auth";
import type { AssignmentQuery, SubjectQuery } from "./schemas";

async function scopedClient(permission: PermissionKey, allowOwn = false) {
  const context = await getAppContext();
  if (!allowOwn && !hasPermission(context, permission)) redirect("/unauthorized");
  return { context, supabase: await createClient() };
}

export async function getSubjects(query: SubjectQuery) {
  const { context, supabase } = await scopedClient("subjects.view");
  const from = (query.page - 1) * query.pageSize;
  let request = supabase
    .from("subjects")
    .select("id,name,code,description,status,created_at,archived_at", {
      count: "exact",
    })
    .eq("school_id", context.activeSchool.id)
    .order(query.sort, { ascending: query.direction === "asc" })
    .range(from, from + query.pageSize - 1);
  if (query.status) request = request.eq("status", query.status);
  if (query.q) {
    request = request.or(`name.ilike.%${query.q}%,code.ilike.%${query.q}%`);
  }
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل المواد.");
  return {
    items: result.data ?? [],
    total: result.count ?? 0,
    pageCount: Math.ceil((result.count ?? 0) / query.pageSize),
  };
}

export async function getAssignmentOptions() {
  const { context, supabase } = await scopedClient(
    "teacher_assignments.view",
    true,
  );
  const schoolId = context.activeSchool.id;
  const [years, terms, grades, classrooms, staff, subjects] = await Promise.all([
    supabase
      .from("academic_years")
      .select("id,name,start_date,end_date")
      .eq("school_id", schoolId)
      .in("status", ["planned", "active"])
      .is("archived_at", null)
      .order("start_date", { ascending: false }),
    supabase
      .from("academic_terms")
      .select("id,academic_year_id,name,start_date,end_date")
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("sequence"),
    supabase
      .from("grade_levels")
      .select("id,name")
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
    supabase
      .from("staff")
      .select("id,full_name,staff_type")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .in("staff_type", ["teacher", "administrator"])
      .is("archived_at", null)
      .order("full_name"),
    supabase
      .from("subjects")
      .select("id,name,code")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null)
      .order("name"),
  ]);
  if ([years, terms, grades, classrooms, staff, subjects].some((x) => x.error)) {
    throw new Error("تعذر تحميل خيارات التكليف.");
  }
  return {
    years: years.data ?? [],
    terms: terms.data ?? [],
    grades: grades.data ?? [],
    classrooms: classrooms.data ?? [],
    staff: staff.data ?? [],
    subjects: subjects.data ?? [],
  };
}

export async function getTeacherAssignments(query: AssignmentQuery) {
  const { context, supabase } = await scopedClient(
    "teacher_assignments.view",
    true,
  );
  const schoolId = context.activeSchool.id;
  const from = (query.page - 1) * query.pageSize;
  const sortColumn = query.sort === "type" ? "assignment_type" : query.sort;
  let request = supabase
    .from("teacher_assignments")
    .select(
      "id,assignment_type,starts_on,ends_on,status,notes,academic_year_id,academic_term_id,staff_id,grade_level_id,classroom_id,subject_id,staff(full_name,staff_type),subjects(name,code),grade_levels(name),classrooms(name,code),academic_years(name),academic_terms(name)",
      { count: "exact" },
    )
    .eq("school_id", schoolId)
    .order(sortColumn, { ascending: query.direction === "asc" })
    .range(from, from + query.pageSize - 1);
  if (query.status) request = request.eq("status", query.status);
  if (query.type) request = request.eq("assignment_type", query.type);
  if (query.year) request = request.eq("academic_year_id", query.year);
  if (query.term) request = request.eq("academic_term_id", query.term);
  if (query.grade) request = request.eq("grade_level_id", query.grade);
  if (query.classroom) request = request.eq("classroom_id", query.classroom);
  if (query.staff) request = request.eq("staff_id", query.staff);
  if (query.subject) request = request.eq("subject_id", query.subject);
  if (query.q) request = request.ilike("notes", `%${query.q}%`);
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل التكليفات.");
  return {
    items: result.data ?? [],
    total: result.count ?? 0,
    pageCount: Math.ceil((result.count ?? 0) / query.pageSize),
    canManage: hasPermission(context, "teacher_assignments.create"),
  };
}

export async function getStaffAssignments(staffId: string) {
  const { context, supabase } = await scopedClient(
    "teacher_assignments.view",
    true,
  );
  const result = await supabase
    .from("teacher_assignments")
    .select(
      "id,assignment_type,starts_on,ends_on,status,subjects(name),classrooms(id,name,code),grade_levels(name),academic_years(name),academic_terms(name)",
    )
    .eq("school_id", context.activeSchool.id)
    .eq("staff_id", staffId)
    .order("starts_on", { ascending: false });
  if (result.error) throw new Error("تعذر تحميل تكليفات الموظف.");
  return result.data ?? [];
}

export async function getClassroomAssignments(classroomId: string) {
  const { context, supabase } = await scopedClient(
    "teacher_assignments.view",
    true,
  );
  const classroom = await supabase
    .from("classrooms")
    .select("id,name,code,status,grade_levels(name),academic_years(name)")
    .eq("school_id", context.activeSchool.id)
    .eq("id", classroomId)
    .maybeSingle();
  if (classroom.error) throw new Error("تعذر تحميل الفصل.");
  if (!classroom.data) notFound();
  const assignments = await supabase
    .from("teacher_assignments")
    .select(
      "id,assignment_type,starts_on,ends_on,status,staff(id,full_name),subjects(name)",
    )
    .eq("school_id", context.activeSchool.id)
    .eq("classroom_id", classroomId)
    .order("starts_on", { ascending: false });
  if (assignments.error) throw new Error("تعذر تحميل تكليفات الفصل.");
  return { classroom: classroom.data, assignments: assignments.data ?? [] };
}
