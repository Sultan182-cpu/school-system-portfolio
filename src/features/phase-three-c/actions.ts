"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { safeActionMessage } from "@/features/phase-two/errors";
import type { ActionState } from "@/features/phase-two/types";
import type { PermissionKey } from "@/types/auth";
import {
  attendanceSettingsSchema,
  excuseReviewSchema,
  excuseSubmissionSchema,
  saveAttendanceSchema,
  transitionSchema,
} from "./schemas";

function parsePayload(formData: FormData) {
  const raw = formData.get("payload");
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

async function clientFor(permission: PermissionKey) {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, permission)) return null;
  return createClient();
}

function failure(message = "راجع البيانات ثم أعد المحاولة."): ActionState {
  return { status: "error", message };
}

export async function saveAttendanceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = saveAttendanceSchema.safeParse(parsePayload(formData));
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor(
    parsed.data.register_id ? "staff_attendance.update" : "staff_attendance.create",
  );
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = await supabase.rpc("save_staff_attendance_draft", {
    target_register_id: parsed.data.register_id,
    target_attendance_date: parsed.data.attendance_date,
    expected_version: parsed.data.expected_version,
    entries: parsed.data.entries,
    register_notes: parsed.data.notes,
  });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidatePath("/attendance/staff");
  revalidatePath(`/attendance/staff/${parsed.data.attendance_date}`);
  revalidatePath("/dashboard");
  return {
    status: "success",
    message: parsed.data.register_id
      ? "حُفظت المسودة بإصدار جديد."
      : "أُنشئت مسودة حضور الموظفين دون إرسالها.",
  };
}

export async function transitionAttendanceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = transitionSchema.safeParse(parsePayload(formData) ?? {
    register_id: formData.get("register_id"),
    expected_version: Number(formData.get("expected_version")),
    action: formData.get("action"),
    reason: formData.get("reason") || null,
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const permission = {
    submit: "staff_attendance.submit",
    return: "staff_attendance.return",
    approve: "staff_attendance.approve",
    reopen: "staff_attendance.reopen",
    lock: "staff_attendance.lock",
  }[parsed.data.action] as PermissionKey;
  const supabase = await clientFor(permission);
  if (!supabase) return failure("العملية غير مصرح بها.");
  const rpc = {
    submit: "submit_staff_attendance",
    return: "return_staff_attendance",
    approve: "approve_staff_attendance",
    reopen: "reopen_staff_attendance",
    lock: "lock_staff_attendance",
  }[parsed.data.action];
  const params: Record<string, unknown> = {
    target_register_id: parsed.data.register_id,
    expected_version: parsed.data.expected_version,
  };
  if (parsed.data.action === "return" || parsed.data.action === "reopen") {
    params.reason = parsed.data.reason;
  }
  const result = await supabase.rpc(rpc, params);
  if (result.error) return failure(safeActionMessage(result.error));
  revalidatePath("/attendance/staff");
  revalidatePath("/dashboard");
  return { status: "success", message: "تم تحديث حالة السجل بنجاح." };
}

export async function submitExcuseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = excuseSubmissionSchema.safeParse(parsePayload(formData));
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor("staff_excuses.create");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = await supabase.rpc("submit_staff_excuse", {
    target_entry_id: parsed.data.entry_id,
    reason: parsed.data.reason,
  });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidatePath("/attendance/staff/excuses");
  return { status: "success", message: "أُرسل عذر الموظف للمراجعة." };
}

export async function reviewExcuseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = excuseReviewSchema.safeParse(parsePayload(formData));
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor("staff_excuses.review");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = await supabase.rpc("review_staff_excuse", {
    target_excuse_id: parsed.data.excuse_id,
    decision: parsed.data.decision,
    review_note: parsed.data.review_note,
  });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidatePath("/attendance/staff/excuses");
  return { status: "success", message: "حُفظ قرار مراجعة العذر." };
}

export async function archiveExcuseAction(formData: FormData) {
  const id = formData.get("id");
  if (typeof id !== "string") return;
  const supabase = await clientFor("staff_excuses.archive");
  if (!supabase) return;
  await supabase.rpc("archive_staff_excuse", { target_excuse_id: id });
  revalidatePath("/attendance/staff/excuses");
}

export async function saveAttendanceSettingsAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = attendanceSettingsSchema.safeParse({
    timezone: formData.get("timezone"),
    workday_start_time: formData.get("workday_start_time"),
    late_after_time: formData.get("late_after_time"),
    entry_end_time: formData.get("entry_end_time"),
    admin_backdate_limit_days: Number(formData.get("admin_backdate_limit_days")),
    auto_lock_after_days: Number(formData.get("auto_lock_after_days")),
    weekend_days: formData.getAll("weekend_days").map(Number),
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor("staff_attendance.approve");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = await supabase.rpc("save_staff_attendance_settings", {
    payload: parsed.data,
  });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidatePath("/attendance/staff");
  return { status: "success", message: "حُفظت إعدادات حضور الموظفين." };
}
