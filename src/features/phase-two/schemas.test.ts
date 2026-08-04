import { describe, expect, it } from "vitest";
import {
  academicEntitySchema,
  createStudentSchema,
  formDataToObject,
  guardianSchema,
  parseListQuery,
  phoneSchema,
  staffSchema,
  studentSchema,
  transferStudentSchema,
} from "./schemas";

const ids = {
  year: "40000000-0000-4000-8000-000000000001",
  grade: "43000000-0000-4000-8000-000000000001",
  classroom: "44000000-0000-4000-8000-000000000001",
};

describe("مخططات المرحلة الثانية", () => {
  it("يطبع رقم الجوال السعودي المحلي إلى E.164", () => {
    expect(phoneSchema.parse("055 123 4567")).toBe("+966551234567");
  });

  it("يرفض رقم جوال غير صالح", () => {
    expect(phoneSchema.safeParse("123").success).toBe(false);
  });

  it("يرفض سنة تنتهي قبل بدايتها", () => {
    const result = academicEntitySchema.safeParse({
      kind: "year",
      name: "سنة اختبار",
      start_date: "2027-01-01",
      end_date: "2026-01-01",
      status: "planned",
      is_current: false,
    });
    expect(result.success).toBe(false);
  });

  it("ينظف رمز المرحلة ويقبل allowlist فقط", () => {
    const result = academicEntitySchema.parse({
      kind: "stage",
      name: " المرحلة المتوسطة ",
      code: " mid-1 ",
      sequence: "2",
      is_active: "true",
      school_id: "محمي",
      created_by: "محمي",
    });
    expect(result).toEqual({
      kind: "stage",
      name: "المرحلة المتوسطة",
      code: "MID-1",
      sequence: 2,
      is_active: true,
    });
  });

  it("لا يمرر الحقول المحمية في الطالب", () => {
    const result = studentSchema.parse({
      student_number: " ST-1 ",
      first_name: " سلمان ",
      last_name: " الشمري ",
      gender: "male",
      status: "active",
      school_id: ids.year,
      created_by: ids.grade,
      archived_by: ids.classroom,
      full_name: "قيمة غير موثوقة",
    });
    expect(result).not.toHaveProperty("school_id");
    expect(result).not.toHaveProperty("created_by");
    expect(result).not.toHaveProperty("full_name");
    expect(result.first_name).toBe("سلمان");
  });

  it("يتطلب ولي أمر جديدًا كامل البيانات", () => {
    const result = createStudentSchema.safeParse({
      student_number: "ST-2",
      first_name: "ليان",
      last_name: "العتيبي",
      gender: "female",
      status: "active",
      academic_year_id: ids.year,
      education_stage_id: ids.year,
      grade_level_id: ids.grade,
      classroom_id: ids.classroom,
      enrolled_at: "2026-08-16",
      effective_from: "2026-08-16",
      guardian_mode: "new",
      relationship: "mother",
    });
    expect(result.success).toBe(false);
  });

  it("يقبل ولي أمر موجودًا بمعرف صحيح", () => {
    const result = createStudentSchema.safeParse({
      student_number: "ST-3",
      first_name: "راكان",
      last_name: "الحربي",
      gender: "male",
      status: "active",
      academic_year_id: ids.year,
      education_stage_id: ids.year,
      grade_level_id: ids.grade,
      classroom_id: ids.classroom,
      enrolled_at: "2026-08-16",
      effective_from: "2026-08-16",
      guardian_mode: "existing",
      guardian_id: ids.year,
      relationship: "father",
    });
    expect(result.success).toBe(true);
  });

  it("يتحقق من بريد ولي الأمر ويطبع الجوال البديل", () => {
    const result = guardianSchema.parse({
      full_name: " ولي أمر تجريبي ",
      phone: "0551234567",
      alternate_phone: "00966551234568",
      email: "TEST@EXAMPLE.INVALID",
      status: "active",
      national_id: "محمي",
    });
    expect(result.phone).toBe("+966551234567");
    expect(result.alternate_phone).toBe("+966551234568");
    expect(result.email).toBe("test@example.invalid");
    expect(result).not.toHaveProperty("national_id");
  });

  it("يرفض نوع موظف غير معروف ولا يمرر school_id", () => {
    const invalid = staffSchema.safeParse({
      employee_number: "EMP-1",
      first_name: "خالد",
      last_name: "القحطاني",
      staff_type: "super_admin",
      job_title: "معلم",
      status: "active",
    });
    expect(invalid.success).toBe(false);
    const valid = staffSchema.parse({
      employee_number: "EMP-1",
      first_name: "خالد",
      last_name: "القحطاني",
      staff_type: "teacher",
      job_title: "معلم",
      status: "active",
      school_id: ids.year,
    });
    expect(valid).not.toHaveProperty("school_id");
  });

  it("يتطلب سبب نقل مناسبًا وتاريخًا صحيحًا", () => {
    expect(
      transferStudentSchema.safeParse({
        academic_year_id: ids.year,
        grade_level_id: ids.grade,
        classroom_id: ids.classroom,
        effective_from: "غير تاريخ",
        transfer_reason: "لا",
      }).success,
    ).toBe(false);
  });

  it("يقيد الترقيم إلى حد أعلى ثابت", () => {
    expect(() =>
      parseListQuery({ page: "1", pageSize: "500" }),
    ).toThrow();
    expect(parseListQuery({ page: "2", pageSize: "50" }).pageSize).toBe(50);
  });

  it("لا يسمح بأعمدة فرز عشوائية وينظف wildcards", () => {
    expect(() => parseListQuery({ sort: "school_id" })).toThrow();
    expect(parseListQuery({ q: "%سلمان_*" }).q).toBe("سلمان");
  });

  it("يستخدم قيم pagination الآمنة افتراضيًا", () => {
    expect(parseListQuery({})).toMatchObject({
      page: 1,
      pageSize: 20,
      sort: "name",
      direction: "asc",
      status: "active",
    });
  });

  it("يحول FormData إلى allowlist نصية قابلة للتحقق", () => {
    const form = new FormData();
    form.set("first_name", "سلمان");
    form.set("avatar", new File(["x"], "x.png"));
    expect(formDataToObject(form)).toEqual({ first_name: "سلمان" });
  });
});
