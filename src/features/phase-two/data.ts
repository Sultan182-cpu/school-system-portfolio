import "server-only";

import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import type { ListQuery } from "./schemas";
import type { PermissionKey } from "@/types/auth";

async function scopedClient(permission: PermissionKey) {
  const context = await getAppContext();
  if (!hasPermission(context, permission)) redirect("/unauthorized");
  return { context, supabase: await createClient() };
}

export type AcademicData = {
  years: Array<Record<string, unknown>>;
  terms: Array<Record<string, unknown>>;
  stages: Array<Record<string, unknown>>;
  grades: Array<Record<string, unknown>>;
  classrooms: Array<Record<string, unknown>>;
};

export async function getAcademicData(): Promise<AcademicData> {
  const { context, supabase } = await scopedClient("academic_structure.view");
  const schoolId = context.activeSchool.id;
  const [years, terms, stages, grades, classrooms] = await Promise.all([
    supabase
      .from("academic_years")
      .select("id,name,start_date,end_date,status,is_current,archived_at")
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("start_date", { ascending: false }),
    supabase
      .from("academic_terms")
      .select(
        "id,academic_year_id,name,sequence,start_date,end_date,status,archived_at",
      )
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("sequence"),
    supabase
      .from("education_stages")
      .select("id,name,code,sequence,is_active,archived_at")
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("sequence"),
    supabase
      .from("grade_levels")
      .select(
        "id,education_stage_id,name,code,sequence,is_active,archived_at",
      )
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("sequence"),
    supabase
      .from("classrooms")
      .select(
        "id,academic_year_id,grade_level_id,name,code,capacity,status,archived_at",
      )
      .eq("school_id", schoolId)
      .is("archived_at", null)
      .order("code"),
  ]);
  if (
    years.error ||
    terms.error ||
    stages.error ||
    grades.error ||
    classrooms.error
  ) {
    throw new Error("تعذر تحميل الهيكل الأكاديمي.");
  }
  return {
    years: years.data ?? [],
    terms: terms.data ?? [],
    stages: stages.data ?? [],
    grades: grades.data ?? [],
    classrooms: classrooms.data ?? [],
  };
}

export type StudentListItem = {
  id: string;
  fullName: string;
  studentNumber: string;
  status: string;
  stage: string;
  grade: string;
  classroom: string;
  guardian: string;
  phone?: string;
};

export async function getStudents(query: ListQuery) {
  const { context, supabase } = await scopedClient("students.view");
  const schoolId = context.activeSchool.id;
  const canViewContacts = hasPermission(context, "guardians.view");
  let filteredIds: string[] | null = null;

  if (query.year || query.grade || query.classroom || query.stage) {
    let enrollmentQuery = supabase
      .from("student_enrollments")
      .select(
        "student_id,academic_year_id,grade_level_id,classroom_id,grade_levels!inner(education_stage_id)",
      )
      .eq("school_id", schoolId)
      .eq("status", "active")
      .is("archived_at", null);
    if (query.year) enrollmentQuery = enrollmentQuery.eq("academic_year_id", query.year);
    if (query.grade) enrollmentQuery = enrollmentQuery.eq("grade_level_id", query.grade);
    if (query.classroom) enrollmentQuery = enrollmentQuery.eq("classroom_id", query.classroom);
    if (query.stage) {
      enrollmentQuery = enrollmentQuery.eq(
        "grade_levels.education_stage_id",
        query.stage,
      );
    }
    const enrollmentFilter = await enrollmentQuery;
    if (enrollmentFilter.error) throw new Error("تعذر تطبيق فلاتر الطلاب.");
    filteredIds = (enrollmentFilter.data ?? []).map((row) => row.student_id);
    if (filteredIds.length === 0) {
      return { items: [] as StudentListItem[], total: 0, pageCount: 0 };
    }
  }

  const sortColumn = {
    name: "full_name",
    number: "student_number",
    created_at: "created_at",
  }[query.sort];
  const from = (query.page - 1) * query.pageSize;
  const to = from + query.pageSize - 1;
  let studentsQuery = supabase
    .from("students")
    .select("id,full_name,student_number,status", { count: "exact" })
    .eq("school_id", schoolId)
    .order(sortColumn, { ascending: query.direction === "asc" })
    .range(from, to);
  if (query.status) studentsQuery = studentsQuery.eq("status", query.status);
  if (query.q) {
    studentsQuery = studentsQuery.or(
      `full_name.ilike.%${query.q}%,student_number.ilike.%${query.q}%`,
    );
  }
  if (filteredIds) studentsQuery = studentsQuery.in("id", filteredIds);
  const students = await studentsQuery;
  if (students.error) throw new Error("تعذر تحميل الطلاب.");

  const ids = (students.data ?? []).map((student) => student.id);
  const [enrollments, links] = ids.length
    ? await Promise.all([
        supabase
          .from("student_enrollments")
          .select(
            "student_id,classrooms(name),grade_levels(name,education_stages(name))",
          )
          .eq("school_id", schoolId)
          .in("student_id", ids)
          .eq("status", "active")
          .is("archived_at", null),
        supabase
          .from("student_guardians")
          .select(
            canViewContacts
              ? "student_id,guardians(full_name,phone)"
              : "student_id,guardians(full_name)",
          )
          .eq("school_id", schoolId)
          .in("student_id", ids)
          .eq("is_primary", true)
          .is("archived_at", null),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];
  if (enrollments.error || links.error) {
    throw new Error("تعذر تحميل علاقات الطلاب.");
  }

  const enrollmentByStudent = new Map(
    (enrollments.data ?? []).map((row) => [row.student_id, row]),
  );
  const guardianByStudent = new Map(
    (links.data ?? []).map((row) => [row.student_id, row]),
  );
  const items: StudentListItem[] = (students.data ?? []).map((student) => {
    const enrollment = enrollmentByStudent.get(student.id) as
      | {
          classrooms: { name?: string } | null;
          grade_levels:
            | { name?: string; education_stages: { name?: string } | null }
            | null;
        }
      | undefined;
    const link = guardianByStudent.get(student.id) as
      | { guardians: { full_name?: string; phone?: string } | null }
      | undefined;
    return {
      id: student.id,
      fullName: student.full_name,
      studentNumber: student.student_number,
      status: student.status,
      stage: enrollment?.grade_levels?.education_stages?.name ?? "—",
      grade: enrollment?.grade_levels?.name ?? "—",
      classroom: enrollment?.classrooms?.name ?? "—",
      guardian: link?.guardians?.full_name ?? "—",
      ...(canViewContacts && link?.guardians?.phone
        ? { phone: link.guardians.phone }
        : {}),
    };
  });
  const total = students.count ?? 0;
  return { items, total, pageCount: Math.ceil(total / query.pageSize) };
}

export async function getStudent(studentId: string) {
  const { context, supabase } = await scopedClient("students.view");
  const schoolId = context.activeSchool.id;
  const canViewContacts = hasPermission(context, "guardians.view");
  const student = await supabase
    .from("students")
    .select(
      "id,student_number,first_name,middle_name,last_name,full_name,gender,date_of_birth,nationality,status,notes,created_at,updated_at",
    )
    .eq("school_id", schoolId)
    .eq("id", studentId)
    .maybeSingle();
  if (student.error || !student.data) notFound();

  const [enrollments, guardianLinks] = await Promise.all([
    supabase
      .from("student_enrollments")
      .select(
        "id,status,enrolled_at,effective_from,effective_to,transfer_reason,academic_years(name),grade_levels(name,education_stages(name)),classrooms(name,code)",
      )
      .eq("school_id", schoolId)
      .eq("student_id", studentId)
      .order("effective_from", { ascending: false }),
    supabase
      .from("student_guardians")
      .select(
        canViewContacts
          ? "id,relationship,is_primary,can_receive_notifications,can_pick_up_student,guardians(id,full_name,phone,email,status)"
          : "id,relationship,is_primary,can_receive_notifications,can_pick_up_student,guardians(id,full_name,status)",
      )
      .eq("school_id", schoolId)
      .eq("student_id", studentId)
      .is("archived_at", null),
  ]);
  if (enrollments.error || guardianLinks.error) {
    throw new Error("تعذر تحميل ملف الطالب.");
  }
  return {
    student: student.data,
    enrollments: enrollments.data ?? [],
    guardians: guardianLinks.data ?? [],
    canViewContacts,
  };
}

export async function getGuardians(query: ListQuery) {
  const { context, supabase } = await scopedClient("guardians.view");
  const schoolId = context.activeSchool.id;
  const from = (query.page - 1) * query.pageSize;
  const to = from + query.pageSize - 1;
  let request = supabase
    .from("guardians")
    .select("id,full_name,phone,email,occupation,status,created_at", {
      count: "exact",
    })
    .eq("school_id", schoolId)
    .order(query.sort === "created_at" ? "created_at" : "full_name", {
      ascending: query.direction === "asc",
    })
    .range(from, to);
  if (query.status) request = request.eq("status", query.status);
  if (query.q) {
    request = request.or(`full_name.ilike.%${query.q}%,phone.ilike.%${query.q}%`);
  }
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل أولياء الأمور.");
  const ids = (result.data ?? []).map((item) => item.id);
  const links = ids.length
    ? await supabase
        .from("student_guardians")
        .select("guardian_id,students(full_name)")
        .eq("school_id", schoolId)
        .in("guardian_id", ids)
        .is("archived_at", null)
    : { data: [], error: null };
  if (links.error) throw new Error("تعذر تحميل علاقات أولياء الأمور.");
  const studentsByGuardian = new Map<string, string[]>();
  for (const link of links.data ?? []) {
    const row = link as {
      guardian_id: string;
      students: { full_name?: string } | null;
    };
    const names = studentsByGuardian.get(row.guardian_id) ?? [];
    if (row.students?.full_name) names.push(row.students.full_name);
    studentsByGuardian.set(row.guardian_id, names);
  }
  const total = result.count ?? 0;
  return {
    items: (result.data ?? []).map((guardian) => ({
      ...guardian,
      students: studentsByGuardian.get(guardian.id) ?? [],
    })),
    total,
    pageCount: Math.ceil(total / query.pageSize),
  };
}

export async function getStaff(query: ListQuery) {
  const { context, supabase } = await scopedClient("staff.view");
  const schoolId = context.activeSchool.id;
  const from = (query.page - 1) * query.pageSize;
  const to = from + query.pageSize - 1;
  const sortColumn = {
    name: "full_name",
    number: "employee_number",
    created_at: "created_at",
  }[query.sort];
  let request = supabase
    .from("staff")
    .select(
      "id,employee_number,full_name,staff_type,job_title,specialization,phone,email,status,profile_id,created_at",
      { count: "exact" },
    )
    .eq("school_id", schoolId)
    .order(sortColumn, { ascending: query.direction === "asc" })
    .range(from, to);
  if (query.status) request = request.eq("status", query.status);
  if (query.type) request = request.eq("staff_type", query.type);
  if (query.job) request = request.ilike("job_title", `%${query.job}%`);
  if (query.q) {
    request = request.or(
      `full_name.ilike.%${query.q}%,employee_number.ilike.%${query.q}%`,
    );
  }
  const result = await request;
  if (result.error) throw new Error("تعذر تحميل الموظفين.");
  const total = result.count ?? 0;
  return {
    items: result.data ?? [],
    total,
    pageCount: Math.ceil(total / query.pageSize),
  };
}

export async function getStaffMember(staffId: string) {
  const { context, supabase } = await scopedClient("staff.view");
  const result = await supabase
    .from("staff")
    .select(
      "id,employee_number,profile_id,first_name,middle_name,last_name,full_name,staff_type,job_title,specialization,phone,email,hire_date,status,created_at,updated_at",
    )
    .eq("school_id", context.activeSchool.id)
    .eq("id", staffId)
    .maybeSingle();
  if (result.error || !result.data) notFound();
  return result.data;
}

export async function getFormOptions() {
  const context = await getAppContext();
  if (
    !hasPermission(context, "academic_structure.view") &&
    !hasPermission(context, "students.view") &&
    !hasPermission(context, "students.create")
  ) {
    redirect("/unauthorized");
  }
  const supabase = await createClient();
  const schoolId = context.activeSchool.id;
  const [years, stages, grades, classrooms, guardians] =
    await Promise.all([
      supabase
        .from("academic_years")
        .select("id,name,start_date,end_date")
        .eq("school_id", schoolId)
        .in("status", ["planned", "active"])
        .is("archived_at", null)
        .order("start_date", { ascending: false }),
      supabase
        .from("education_stages")
        .select("id,name")
        .eq("school_id", schoolId)
        .eq("is_active", true)
        .is("archived_at", null)
        .order("sequence"),
      supabase
        .from("grade_levels")
        .select("id,name,education_stage_id")
        .eq("school_id", schoolId)
        .eq("is_active", true)
        .is("archived_at", null)
        .order("sequence"),
      supabase
        .from("classrooms")
        .select("id,name,code,academic_year_id,grade_level_id")
        .eq("school_id", schoolId)
        .eq("status", "active")
        .is("archived_at", null)
        .order("code"),
      hasPermission(context, "guardians.view")
        ? supabase
            .from("guardians")
            .select("id,full_name,phone")
            .eq("school_id", schoolId)
            .eq("status", "active")
            .is("archived_at", null)
            .order("full_name")
            .limit(200)
        : Promise.resolve({ data: [], error: null }),
    ]);
  if (
    years.error ||
    stages.error ||
    grades.error ||
    classrooms.error ||
    guardians.error
  ) {
    throw new Error("تعذر تحميل خيارات النموذج.");
  }
  return {
    years: years.data ?? [],
    stages: stages.data ?? [],
    grades: grades.data ?? [],
    classrooms: classrooms.data ?? [],
    guardians: guardians.data ?? [],
    members: [],
  };
}
