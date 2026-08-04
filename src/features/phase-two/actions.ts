"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import {
  academicEntitySchema,
  createStudentSchema,
  formDataToObject,
  guardianSchema,
  guardianRelationshipSchema,
  staffSchema,
  studentSchema,
  transferStudentSchema,
} from "./schemas";
import { safeActionMessage } from "./errors";
import type { ActionState } from "./types";
import type { PermissionKey } from "@/types/auth";
import { z } from "zod";

async function authorized(permission: PermissionKey) {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, permission)) {
    return null;
  }
  return createClient();
}

function validationFailure(error: {
  flatten(): { fieldErrors: Record<string, string[] | undefined> };
}): ActionState {
  return {
    status: "error",
    message: "راجع الحقول الموضحة ثم أعد المحاولة.",
    fieldErrors: error.flatten().fieldErrors,
  };
}

export async function saveAcademicAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = academicEntitySchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized(
    parsed.data.id
      ? "academic_structure.update"
      : "academic_structure.create",
  );
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };

  const { kind, id, ...payload } = parsed.data;
  const result = await supabase.rpc("save_academic_entity", {
    entity_kind: kind,
    entity_id: id ?? null,
    payload,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath("/academic");
  return { status: "success", message: "تم حفظ العنصر الأكاديمي بنجاح." };
}

export async function archiveAcademicAction(formData: FormData) {
  const kind = formData.get("kind");
  const id = formData.get("id");
  if (
    typeof kind !== "string" ||
    !["year", "term", "stage", "grade", "classroom"].includes(kind) ||
    typeof id !== "string"
  ) {
    return;
  }
  const supabase = await authorized("academic_structure.archive");
  if (!supabase) return;
  await supabase.rpc("archive_academic_entity", {
    entity_kind: kind,
    entity_id: id,
  });
  revalidatePath("/academic");
}

export async function createStudentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = createStudentSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized("students.create");
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };

  const data = parsed.data;
  const payload = {
    student_number: data.student_number,
    first_name: data.first_name,
    middle_name: data.middle_name ?? "",
    last_name: data.last_name,
    gender: data.gender,
    date_of_birth: data.date_of_birth ?? "",
    nationality: data.nationality ?? "",
    status: data.status,
    notes: data.notes ?? "",
    enrollment: {
      academic_year_id: data.academic_year_id,
      grade_level_id: data.grade_level_id,
      classroom_id: data.classroom_id,
      enrolled_at: data.enrolled_at,
      effective_from: data.effective_from,
    },
    guardian: {
      mode: data.guardian_mode,
      id: data.guardian_id,
      full_name: data.guardian_full_name,
      phone:
        data.guardian_mode === "new"
          ? (
              await import("./schemas")
            ).phoneSchema.parse(data.guardian_phone)
          : undefined,
      email: data.guardian_email || undefined,
      relationship: data.relationship,
      can_receive_notifications: data.can_receive_notifications,
      can_pick_up_student: data.can_pick_up_student,
    },
  };
  const result = await supabase.rpc("create_student_bundle", { payload });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath("/students");
  return {
    status: "success",
    message: "تم إنشاء الطالب وتسجيله وربطه بولي الأمر.",
    redirectTo: `/students/${String(result.data)}`,
  };
}

export async function updateStudentAction(
  studentId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = studentSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized("students.update");
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };
  const result = await supabase.rpc("update_student_record", {
    student_id: studentId,
    payload: parsed.data,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath(`/students/${studentId}`);
  revalidatePath("/students");
  return { status: "success", message: "تم تحديث بيانات الطالب." };
}

export async function transferStudentAction(
  studentId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = transferStudentSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized("students.update");
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };
  const result = await supabase.rpc("transfer_student", {
    student_id: studentId,
    ...parsed.data,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath(`/students/${studentId}`);
  revalidatePath("/students");
  return { status: "success", message: "تم نقل الطالب مع حفظ التسجيل السابق." };
}

export async function archiveStudentAction(formData: FormData) {
  const studentId = formData.get("id");
  const reason = formData.get("reason");
  if (typeof studentId !== "string" || typeof reason !== "string") return;
  const supabase = await authorized("students.archive");
  if (!supabase) return;
  await supabase.rpc("archive_student_record", {
    student_id: studentId,
    reason,
  });
  revalidatePath("/students");
  revalidatePath(`/students/${studentId}`);
}

export async function saveGuardianAction(
  guardianId: string | null,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = guardianSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized(
    guardianId ? "guardians.update" : "guardians.create",
  );
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };
  const result = await supabase.rpc("save_guardian_record", {
    guardian_id: guardianId,
    payload: parsed.data,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath("/guardians");
  return { status: "success", message: "تم حفظ بيانات ولي الأمر." };
}

export async function archiveGuardianAction(formData: FormData) {
  const guardianId = formData.get("id");
  if (typeof guardianId !== "string") return;
  const supabase = await authorized("guardians.archive");
  if (!supabase) return;
  await supabase.rpc("archive_guardian_record", { guardian_id: guardianId });
  revalidatePath("/guardians");
}

export async function linkGuardianAction(
  studentId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const schema = z.object({
    guardian_id: z.uuid(),
    relationship: guardianRelationshipSchema,
    is_primary: z.coerce.boolean().default(false),
    can_receive_notifications: z.coerce.boolean().default(false),
    can_pick_up_student: z.coerce.boolean().default(false),
  });
  const parsed = schema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized("guardians.update");
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };
  const result = await supabase.rpc("link_guardian_to_student", {
    student_id: studentId,
    guardian_id: parsed.data.guardian_id,
    relationship: parsed.data.relationship,
    make_primary: parsed.data.is_primary,
    can_receive_notifications: parsed.data.can_receive_notifications,
    can_pick_up_student: parsed.data.can_pick_up_student,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath(`/students/${studentId}`);
  revalidatePath("/guardians");
  return { status: "success", message: "تم ربط ولي الأمر بالطالب." };
}

export async function setPrimaryGuardianAction(formData: FormData) {
  const studentId = formData.get("student_id");
  const guardianId = formData.get("guardian_id");
  if (typeof studentId !== "string" || typeof guardianId !== "string") return;
  const supabase = await authorized("guardians.update");
  if (!supabase) return;
  await supabase.rpc("set_primary_guardian", {
    student_id: studentId,
    guardian_id: guardianId,
  });
  revalidatePath(`/students/${studentId}`);
}

export async function saveStaffAction(
  staffId: string | null,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = staffSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized(staffId ? "staff.update" : "staff.create");
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };
  const result = await supabase.rpc("save_staff_record", {
    staff_id: staffId,
    payload: parsed.data,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath("/staff");
  return {
    status: "success",
    message: "تم حفظ بيانات الموظف.",
    redirectTo: `/staff/${String(result.data)}`,
  };
}

export async function archiveStaffAction(formData: FormData) {
  const staffId = formData.get("id");
  if (typeof staffId !== "string") return;
  const supabase = await authorized("staff.archive");
  if (!supabase) return;
  await supabase.rpc("archive_staff_record", { staff_id: staffId });
  revalidatePath("/staff");
}
