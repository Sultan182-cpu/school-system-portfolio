import { describe, expect, it } from "vitest";
import {
  attendanceEntrySchema,
  attendanceQuerySchema,
  attendanceSettingsSchema,
  excuseReviewSchema,
  staffAttendanceQuerySchema,
  transitionSchema,
} from "./schemas";
import { canTransitionRegister } from "./types";

const staffId = "60000000-0000-4000-8000-000000000001";
const baseEntry = {
  staff_id: staffId,
  status: "present",
  late_minutes: null,
  arrival_time: null,
  leave_time: null,
  note: null,
} as const;

describe("قواعد حضور الموظفين", () => {
  it("تقبل الحضور الصريح بلا أوقات", () => {
    expect(attendanceEntrySchema.safeParse(baseEntry).success).toBe(true);
  });

  it("تتطلب وقت الوصول ودقائق التأخر", () => {
    expect(attendanceEntrySchema.safeParse({ ...baseEntry, status: "late" }).success).toBe(false);
    expect(attendanceEntrySchema.safeParse({
      ...baseEntry,
      status: "late",
      late_minutes: 10,
      arrival_time: "06:55",
    }).success).toBe(true);
  });

  it("تتطلب وقت الخروج المبكر وتمنع خلط الأوقات", () => {
    expect(attendanceEntrySchema.safeParse({ ...baseEntry, status: "early_leave" }).success).toBe(false);
    expect(attendanceEntrySchema.safeParse({ ...baseEntry, leave_time: "12:00" }).success).toBe(false);
  });

  it("تحصر انتقالات السجل", () => {
    expect(canTransitionRegister("draft", "submitted")).toBe(true);
    expect(canTransitionRegister("submitted", "approved")).toBe(true);
    expect(canTransitionRegister("approved", "locked")).toBe(true);
    expect(canTransitionRegister("locked", "draft")).toBe(false);
  });

  it("تتطلب سبب إعادة الفتح والرفض", () => {
    expect(transitionSchema.safeParse({ register_id: staffId, expected_version: 1, action: "reopen", reason: "" }).success).toBe(false);
    expect(excuseReviewSchema.safeParse({ excuse_id: staffId, decision: "rejected", review_note: null }).success).toBe(false);
  });

  it("تنظف Query Parameters وتحد Pagination", () => {
    const parsed = attendanceQuerySchema.parse({ page: "-2", pageSize: "500", staffType: "unknown" });
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(50);
    expect(parsed.staffType).toBeUndefined();
  });

  it("ترفض نطاق سجل الموظف المعكوس", () => {
    expect(staffAttendanceQuerySchema.safeParse({ from: "2026-07-30", to: "2026-07-01" }).success).toBe(false);
  });

  it("تتحقق من التسلسل المنطقي لأوقات الإعدادات", () => {
    expect(attendanceSettingsSchema.safeParse({
      timezone: "Asia/Riyadh",
      workday_start_time: "07:00",
      late_after_time: "06:45",
      entry_end_time: "09:00",
      admin_backdate_limit_days: 30,
      auto_lock_after_days: 7,
      weekend_days: [5, 6],
    }).success).toBe(false);
  });
});
