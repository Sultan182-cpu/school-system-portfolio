import { describe, expect, it } from "vitest";
import {
  categorySchema,
  commentSchema,
  createFollowUpSchema,
  followUpQuerySchema,
  transitionFollowUpSchema,
  updateFollowUpSchema,
} from "./schemas";

const valid = {
  target_type: "student" as const,
  student_id: "50000000-0000-4000-8000-000000000001",
  staff_id: "",
  category_id: "68000000-0000-4000-8000-000000000001",
  title: "متابعة أكاديمية",
  summary: "ملخص متابعة عام ومحدود.",
  priority: "medium" as const,
  visibility: "standard" as const,
  owner_member_id: "d9100000-0000-4000-8000-000000000001",
  collaborator_member_ids: [],
  due_at: "2026-08-10T08:00:00+03:00",
  next_action_at: "",
  initial_comment: "تحديث أول",
};

describe("مخططات المرحلة 4A", () => {
  it("يقبل متابعة طالب سليمة", () => {
    expect(createFollowUpSchema.safeParse(valid).success).toBe(true);
  });

  it("يفرض هدفًا واحدًا فقط", () => {
    expect(createFollowUpSchema.safeParse({ ...valid, staff_id: "54000000-0000-4000-8000-000000000001" }).success).toBe(false);
    expect(createFollowUpSchema.safeParse({ ...valid, student_id: "" }).success).toBe(false);
  });

  it("يمنع الحقول المحمية وMass Assignment", () => {
    expect(createFollowUpSchema.safeParse({ ...valid, school_id: "10000000-0000-4000-8000-000000000001" }).success).toBe(false);
    expect(updateFollowUpSchema.safeParse({ follow_up_id: valid.student_id, expected_version: 1, status: "completed" }).success).toBe(false);
  });

  it("يتحقق من التواريخ ذات المنطقة الزمنية", () => {
    expect(createFollowUpSchema.safeParse({ ...valid, due_at: "2026-08-10 08:00" }).success).toBe(false);
    expect(createFollowUpSchema.safeParse({ ...valid, due_at: "2026-08-10T08:00:00+03:00" }).success).toBe(true);
  });

  it("يفرض نتيجة الإكمال وسبب إعادة الفتح والإلغاء", () => {
    const base = { follow_up_id: valid.student_id, expected_version: 1 };
    expect(transitionFollowUpSchema.safeParse({ ...base, action: "complete", outcome_summary: "" }).success).toBe(false);
    expect(transitionFollowUpSchema.safeParse({ ...base, action: "reopen", reason: "" }).success).toBe(false);
    expect(transitionFollowUpSchema.safeParse({ ...base, action: "cancel", reason: "سبب موثق" }).success).toBe(true);
  });

  it("يمنع التعليق الفارغ وHTML ويحد الطول", () => {
    const base = { follow_up_id: valid.student_id, comment_type: "note" as const };
    expect(commentSchema.safeParse({ ...base, body: "" }).success).toBe(false);
    expect(commentSchema.safeParse({ ...base, body: "<b>نص</b>" }).success).toBe(false);
    expect(commentSchema.safeParse({ ...base, body: "نص آمن" }).success).toBe(true);
  });

  it("يتحقق من التصنيف والنطاق والرمز", () => {
    expect(categorySchema.safeParse({ name: "متابعة عامة", code: "GEN-1", target_scope: "both", description: "وصف عام آمن", status: "active" }).success).toBe(true);
    expect(categorySchema.safeParse({ name: "متابعة عامة", code: "رمز", target_scope: "both", status: "active" }).success).toBe(false);
  });

  it("يضبط Pagination وAllowlist الفرز", () => {
    expect(followUpQuerySchema.parse({ page: "2", pageSize: "20", sort: "due_asc" })).toMatchObject({ page: 2, pageSize: 20, sort: "due_asc" });
    expect(followUpQuerySchema.parse({ sort: "raw_sql" }).sort).toBe("updated_desc");
    expect(followUpQuerySchema.parse({ pageSize: "500" }).pageSize).toBe(20);
  });

  it("يرفض محارف حقن فلتر البحث", () => {
    expect(followUpQuerySchema.parse({ q: "عنوان,or(status.eq.new)" }).q).toBeUndefined();
  });

  it("يفرض رقم نسخة موجبًا للتعديل المتزامن", () => {
    expect(updateFollowUpSchema.safeParse({ follow_up_id: valid.student_id, expected_version: 0, priority: "high" }).success).toBe(false);
    expect(updateFollowUpSchema.safeParse({ follow_up_id: valid.student_id, expected_version: 2, priority: "high" }).success).toBe(true);
  });
});
