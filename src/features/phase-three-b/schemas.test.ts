import { describe, expect, it } from "vitest";
import {
  attendanceEntrySchema,
  attendanceSettingsSchema,
  attendanceQuerySchema,
  excuseReviewSchema,
  studentAttendanceQuerySchema,
  transitionSchema,
} from "./schemas";
import { canTransitionRegister } from "./types";

const baseEntry = {
  student_id: "50000000-0000-4000-8000-000000000001",
  enrollment_id: "53000000-0000-4000-8000-000000000001",
  status: "present",
  late_minutes: null,
  arrival_time: null,
  leave_time: null,
  note: null,
} as const;

describe("قواعد حضور الطلاب", () => {
  it("تقبل الحضور بلا حقول وقت", () => {
    expect(attendanceEntrySchema.safeParse(baseEntry).success).toBe(true);
  });

  it("تتطلب تفاصيل التأخر", () => {
    expect(
      attendanceEntrySchema.safeParse({ ...baseEntry, status: "late" }).success,
    ).toBe(false);
  });

  it("تقبل تأخرًا مضبوطًا", () => {
    expect(attendanceEntrySchema.safeParse({
      ...baseEntry,
      status: "late",
      late_minutes: 12,
      arrival_time: "07:12",
    }).success).toBe(true);
  });

  it("تتطلب وقت الانصراف المبكر", () => {
    expect(attendanceEntrySchema.safeParse({
      ...baseEntry,
      status: "early_leave",
    }).success).toBe(false);
  });

  it("تحد الملاحظة القصيرة", () => {
    expect(attendanceEntrySchema.safeParse({
      ...baseEntry,
      note: "س".repeat(241),
    }).success).toBe(false);
  });

  it("تعرف انتقالات السجل فقط", () => {
    expect(canTransitionRegister("draft", "submitted")).toBe(true);
    expect(canTransitionRegister("submitted", "approved")).toBe(true);
    expect(canTransitionRegister("approved", "locked")).toBe(true);
    expect(canTransitionRegister("locked", "draft")).toBe(false);
    expect(canTransitionRegister("draft", "approved")).toBe(false);
  });

  it("تتطلب سبب الإعادة وإعادة الفتح", () => {
    const result = transitionSchema.safeParse({
      register_id: baseEntry.student_id,
      expected_version: 1,
      action: "reopen",
      reason: "",
    });
    expect(result.success).toBe(false);
  });

  it("تمنع رفض العذر بلا سبب", () => {
    expect(excuseReviewSchema.safeParse({
      excuse_id: baseEntry.student_id,
      decision: "rejected",
      review_note: null,
    }).success).toBe(false);
  });

  it("تنظف مرشحات القائمة وتحد حجم الصفحة", () => {
    const parsed = attendanceQuerySchema.parse({ page: "-3", pageSize: "200" });
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(50);
  });

  it("ترفض نطاق تاريخ الطالب المعكوس", () => {
    expect(studentAttendanceQuerySchema.safeParse({
      from: "2026-07-30",
      to: "2026-07-01",
    }).success).toBe(false);
  });

  it("تتحقق من نافذة إدخال إعدادات المدرسة", () => {
    expect(attendanceSettingsSchema.safeParse({
      timezone: "Asia/Riyadh",
      entry_starts_at: "09:00",
      entry_ends_at: "06:30",
      teacher_same_day_only: true,
      admin_backdate_limit_days: 30,
      auto_lock_after_days: 7,
      weekend_days: [5, 6],
    }).success).toBe(false);
  });
});
