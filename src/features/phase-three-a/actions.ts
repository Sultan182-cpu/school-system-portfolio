"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { safeActionMessage } from "@/features/phase-two/errors";
import { formDataToObject } from "@/features/phase-two/schemas";
import type { ActionState } from "@/features/phase-two/types";
import type { PermissionKey } from "@/types/auth";
import { subjectSchema, teacherAssignmentSchema } from "./schemas";

async function authorized(permission: PermissionKey) {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, permission)) return null;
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

export async function saveSubjectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = subjectSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized(
    parsed.data.id ? "subjects.update" : "subjects.create",
  );
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };
  const { id, ...payload } = parsed.data;
  const result = await supabase.rpc("save_subject", {
    subject_id: id ?? null,
    payload,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath("/academic/subjects");
  return { status: "success", message: "تم حفظ المادة بنجاح." };
}

export async function archiveSubjectAction(formData: FormData) {
  const id = formData.get("id");
  if (typeof id !== "string") return;
  const supabase = await authorized("subjects.archive");
  if (!supabase) return;
  await supabase.rpc("archive_subject", { target_subject_id: id });
  revalidatePath("/academic/subjects");
}

export async function saveTeacherAssignmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = teacherAssignmentSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return validationFailure(parsed.error);
  const supabase = await authorized(
    parsed.data.id
      ? "teacher_assignments.update"
      : "teacher_assignments.create",
  );
  if (!supabase) return { status: "error", message: "العملية غير مصرح بها." };
  const { id, ...payload } = parsed.data;
  const result = await supabase.rpc("save_teacher_assignment", {
    assignment_id: id ?? null,
    payload,
  });
  if (result.error) {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  revalidatePath("/academic/teacher-assignments");
  revalidatePath(`/staff/${payload.staff_id}`);
  revalidatePath(`/academic/classrooms/${payload.classroom_id}`);
  return { status: "success", message: "تم حفظ التكليف بنجاح." };
}

export async function archiveTeacherAssignmentAction(formData: FormData) {
  const id = formData.get("id");
  if (typeof id !== "string") return;
  const supabase = await authorized("teacher_assignments.archive");
  if (!supabase) return;
  await supabase.rpc("archive_teacher_assignment", { assignment_id: id });
  revalidatePath("/academic/teacher-assignments");
}
