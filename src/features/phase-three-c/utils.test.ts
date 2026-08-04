import { describe, expect, it } from "vitest";
import { isExpectedStaffRecord, isSelfProtected, schoolDate } from "./utils";

describe("قواعد تاريخ وتوقع موظفي الحضور", () => {
  it("يحسب يوم المدرسة في Asia/Riyadh", () => {
    const instant = new Date("2026-07-30T21:30:00.000Z");
    expect(schoolDate("Asia/Riyadh", instant)).toBe("2026-07-31");
  });

  it("يختار النشط المعين قبل التاريخ فقط", () => {
    expect(isExpectedStaffRecord({ status: "active", hire_date: "2026-07-01" }, "2026-07-31")).toBe(true);
    expect(isExpectedStaffRecord({ status: "active", hire_date: "2026-08-01" }, "2026-07-31")).toBe(false);
    expect(isExpectedStaffRecord({ status: "archived", archived_at: "2026-07-01" }, "2026-07-31")).toBe(false);
  });

  it("يحمي قيد المستخدم العادي ويسمح بالاستثناء الإداري", () => {
    expect(isSelfProtected("user-1", "user-1", false)).toBe(true);
    expect(isSelfProtected("user-1", "user-1", true)).toBe(false);
    expect(isSelfProtected("user-2", "user-1", false)).toBe(false);
  });
});
