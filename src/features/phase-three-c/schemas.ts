import { z } from "zod";
import { attendanceStatuses, excuseStatuses, registerStatuses } from "./types";

const uuid = z.string().uuid();
const date = z.string().date();

function positiveInteger(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const attendanceQuerySchema = z.object({
  q: z.string().trim().max(80).catch(""),
  date: date.optional().catch(undefined),
  staffType: z.enum([
    "teacher", "administrator", "counselor", "safety_officer",
    "assets_officer", "support", "other",
  ]).optional().catch(undefined),
  status: z.enum(registerStatuses).optional().catch(undefined),
  entryStatus: z.enum(attendanceStatuses).optional().catch(undefined),
  page: z.preprocess((value) => positiveInteger(value, 1), z.number().int()),
  pageSize: z.preprocess(
    (value) => Math.min(50, positiveInteger(value, 20)),
    z.number().int(),
  ),
});

export const excuseQuerySchema = z.object({
  q: z.string().trim().max(80).catch(""),
  status: z.enum(excuseStatuses).optional().catch(undefined),
  date: date.optional().catch(undefined),
  page: z.preprocess((value) => positiveInteger(value, 1), z.number().int()),
  pageSize: z.preprocess(
    (value) => Math.min(50, positiveInteger(value, 20)),
    z.number().int(),
  ),
});

export const staffAttendanceQuerySchema = z.object({
  status: z.enum(attendanceStatuses).optional().catch(undefined),
  from: date.optional().catch(undefined),
  to: date.optional().catch(undefined),
  page: z.preprocess((value) => positiveInteger(value, 1), z.number().int()),
  pageSize: z.preprocess(
    (value) => Math.min(50, positiveInteger(value, 10)),
    z.number().int(),
  ),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "نطاق التاريخ غير صحيح.",
  path: ["to"],
});

export const attendanceEntrySchema = z.object({
  staff_id: uuid,
  status: z.enum(attendanceStatuses),
  late_minutes: z.number().int().min(1).max(360).nullable(),
  arrival_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  leave_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  note: z.string().trim().max(240).nullable(),
}).superRefine((entry, context) => {
  if (entry.status === "late") {
    if (!entry.late_minutes || !entry.arrival_time) {
      context.addIssue({ code: "custom", message: "وقت الوصول ودقائق التأخر مطلوبان." });
    }
    if (entry.leave_time) {
      context.addIssue({ code: "custom", message: "وقت الانصراف غير مسموح للتأخر." });
    }
  } else if (entry.status === "early_leave") {
    if (!entry.leave_time) {
      context.addIssue({ code: "custom", message: "وقت الانصراف مطلوب." });
    }
    if (entry.late_minutes || entry.arrival_time) {
      context.addIssue({ code: "custom", message: "بيانات التأخر غير مسموحة." });
    }
  } else if (entry.late_minutes || entry.arrival_time || entry.leave_time) {
    context.addIssue({ code: "custom", message: "تفاصيل الوقت لا تطابق الحالة." });
  }
});

export const saveAttendanceSchema = z.object({
  register_id: uuid.nullable(),
  attendance_date: date,
  expected_version: z.number().int().positive().nullable(),
  notes: z.string().trim().max(500).nullable(),
  entries: z.array(attendanceEntrySchema).min(1),
});

export const transitionSchema = z.object({
  register_id: uuid,
  expected_version: z.number().int().positive(),
  action: z.enum(["submit", "return", "approve", "reopen", "lock"]),
  reason: z.string().trim().max(500).nullable(),
}).superRefine((value, context) => {
  if (
    (value.action === "return" || value.action === "reopen")
    && (!value.reason || value.reason.length < 3)
  ) {
    context.addIssue({
      code: "custom",
      path: ["reason"],
      message: "السبب مطلوب وبثلاثة أحرف على الأقل.",
    });
  }
});

export const excuseSubmissionSchema = z.object({
  entry_id: uuid,
  reason: z.string().trim().min(3).max(500),
});

export const excuseReviewSchema = z.object({
  excuse_id: uuid,
  decision: z.enum(["approved", "rejected"]),
  review_note: z.string().trim().max(500).nullable(),
}).superRefine((value, context) => {
  if (value.decision === "rejected" && (!value.review_note || value.review_note.length < 3)) {
    context.addIssue({ code: "custom", path: ["review_note"], message: "سبب الرفض مطلوب." });
  }
});

export const attendanceSettingsSchema = z.object({
  timezone: z.string().trim().min(3).max(80),
  workday_start_time: z.string().regex(/^\d{2}:\d{2}$/),
  late_after_time: z.string().regex(/^\d{2}:\d{2}$/),
  entry_end_time: z.string().regex(/^\d{2}:\d{2}$/),
  admin_backdate_limit_days: z.number().int().min(0).max(365),
  auto_lock_after_days: z.number().int().min(0).max(365),
  weekend_days: z.array(z.number().int().min(0).max(6)).min(1).max(6),
}).superRefine((value, context) => {
  if (value.late_after_time < value.workday_start_time) {
    context.addIssue({ code: "custom", path: ["late_after_time"], message: "وقت بدء التأخر يسبق بداية الدوام." });
  }
  if (value.entry_end_time <= value.workday_start_time) {
    context.addIssue({ code: "custom", path: ["entry_end_time"], message: "نهاية الإدخال يجب أن تكون بعد بداية الدوام." });
  }
});

export type AttendanceQuery = z.infer<typeof attendanceQuerySchema>;
export type ExcuseQuery = z.infer<typeof excuseQuerySchema>;
export type StaffAttendanceQuery = z.infer<typeof staffAttendanceQuerySchema>;
export type SaveAttendanceInput = z.infer<typeof saveAttendanceSchema>;
