import { describe, expect, it } from "vitest";
import {
  filterPermissionKeys,
  hasPermission,
  isPermissionKey,
} from "./permissions";

describe("permissions helpers", () => {
  it("يتعرف على الصلاحيات المعرفة فقط", () => {
    expect(isPermissionKey("dashboard.view")).toBe(true);
    expect(isPermissionKey("admin.everything")).toBe(false);
    expect(isPermissionKey("academic_structure.view")).toBe(true);
    expect(isPermissionKey("students.archive")).toBe(true);
    expect(isPermissionKey("guardians.update")).toBe(true);
    expect(isPermissionKey("staff.create")).toBe(true);
    expect(isPermissionKey("student_attendance.approve")).toBe(true);
    expect(isPermissionKey("student_excuses.review")).toBe(true);
    expect(isPermissionKey("staff_attendance.approve")).toBe(true);
    expect(isPermissionKey("staff_excuses.review")).toBe(true);
    expect(isPermissionKey("follow_ups.restricted-view")).toBe(true);
    expect(isPermissionKey("follow_up_comments.create")).toBe(true);
  });

  it("لا يمرر صلاحية غير معروفة من قاعدة البيانات", () => {
    expect(
      filterPermissionKeys(["dashboard.view", "admin.everything"]),
    ).toEqual(["dashboard.view"]);
  });

  it("يتحقق من الصلاحية المطلوبة", () => {
    expect(
      hasPermission(
        { permissions: ["dashboard.view"] },
        "dashboard.view",
      ),
    ).toBe(true);
    expect(
      hasPermission({ permissions: ["dashboard.view"] }, "users.view"),
    ).toBe(false);
  });
});
