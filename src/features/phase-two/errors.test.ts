import { describe, expect, it } from "vitest";
import { safeActionMessage } from "./errors";

describe("معالجة أخطاء المرحلة الثانية", () => {
  it("يحول التعارض إلى رسالة عربية آمنة", () => {
    expect(safeActionMessage({ message: "duplicate key value" })).toContain(
      "يوجد سجل",
    );
  });

  it("لا يعيد خطأ قاعدة البيانات الخام", () => {
    const raw = 'relation "public.students" does not exist';
    expect(safeActionMessage({ message: raw })).not.toContain("public.students");
  });

  it("يترجم خطأ السعة المعروف", () => {
    expect(
      safeActionMessage({ message: "classroom_capacity_reached" }),
    ).toBe("اكتملت سعة الفصل المحدد.");
  });

  it("يترجم منع تعديل الموظف لحضوره دون كشف اسم الوظيفة", () => {
    expect(safeActionMessage({ message: "attendance_self_edit_forbidden" })).toBe(
      "لا يمكنك تسجيل أو تعديل قيد حضورك الشخصي.",
    );
  });

  it("يترجم تعارض نسخة المتابعة دون كشف اسم RPC", () => {
    expect(safeActionMessage({ message: "follow_up_version_conflict" })).toBe(
      "عُدلت المتابعة في جلسة أخرى؛ حدّث الصفحة قبل المتابعة.",
    );
  });
});
