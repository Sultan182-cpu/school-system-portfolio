import { z } from "zod";
import {
  assignmentRoles,
  categoryScopes,
  commentTypes,
  followUpStatuses,
  priorities,
  targetTypes,
  visibilityLevels,
} from "./types";

const uuid = z.string().uuid("المعرف غير صالح.");
const safeText = (minimum: number, maximum: number, label: string) =>
  z.string().trim()
    .min(minimum, `${label} قصير جدًا.`)
    .max(maximum, `${label} طويل جدًا.`)
    .refine((value) => !/[<>]/.test(value), `${label} لا يقبل HTML.`);
const optionalTimestamp = z.union([
  z.literal(""),
  z.string().datetime({ offset: true, message: "التاريخ والوقت غير صالحين." }),
]).optional().nullable();

export const createFollowUpSchema = z.object({
  target_type: z.enum(targetTypes),
  student_id: z.union([uuid, z.literal("")]).optional(),
  staff_id: z.union([uuid, z.literal("")]).optional(),
  category_id: uuid,
  title: safeText(3, 160, "العنوان"),
  summary: safeText(3, 1000, "الملخص"),
  priority: z.enum(priorities),
  visibility: z.enum(visibilityLevels),
  owner_member_id: uuid,
  collaborator_member_ids: z.array(uuid).max(20, "عدد المتعاونين كبير."),
  due_at: optionalTimestamp,
  next_action_at: optionalTimestamp,
  initial_comment: z.union([z.literal(""), safeText(2, 2000, "التحديث")]).optional(),
}).strict().superRefine((value, context) => {
  const hasStudent = Boolean(value.student_id);
  const hasStaff = Boolean(value.staff_id);
  if (value.target_type === "student" && (!hasStudent || hasStaff)) {
    context.addIssue({ code: "custom", path: ["student_id"], message: "اختر طالبًا واحدًا فقط." });
  }
  if (value.target_type === "staff" && (!hasStaff || hasStudent)) {
    context.addIssue({ code: "custom", path: ["staff_id"], message: "اختر موظفًا واحدًا فقط." });
  }
  if (value.collaborator_member_ids.includes(value.owner_member_id)) {
    context.addIssue({ code: "custom", path: ["collaborator_member_ids"], message: "المسؤول الأساسي لا يضاف متعاونًا." });
  }
});

export const updateFollowUpSchema = z.object({
  follow_up_id: uuid,
  expected_version: z.coerce.number().int().positive(),
  category_id: uuid.optional(),
  title: safeText(3, 160, "العنوان").optional(),
  summary: safeText(3, 1000, "الملخص").optional(),
  priority: z.enum(priorities).optional(),
  visibility: z.enum(visibilityLevels).optional(),
  due_at: optionalTimestamp,
  next_action_at: optionalTimestamp,
}).strict().refine((value) => Object.keys(value).length > 2, {
  message: "لا توجد تغييرات للحفظ.",
});

export const transitionFollowUpSchema = z.object({
  follow_up_id: uuid,
  expected_version: z.coerce.number().int().positive(),
  action: z.enum(["start", "wait", "complete", "cancel", "reopen"]),
  reason: z.union([z.literal(""), safeText(3, 500, "السبب")]).optional(),
  outcome_summary: z.union([z.literal(""), safeText(5, 1000, "ملخص النتيجة")]).optional(),
}).strict().superRefine((value, context) => {
  if (["cancel", "reopen"].includes(value.action) && !value.reason) {
    context.addIssue({ code: "custom", path: ["reason"], message: "السبب مطلوب لهذا الانتقال." });
  }
  if (value.action === "complete" && !value.outcome_summary) {
    context.addIssue({ code: "custom", path: ["outcome_summary"], message: "ملخص النتيجة مطلوب." });
  }
});

export const commentSchema = z.object({
  follow_up_id: uuid,
  comment_type: z.enum(commentTypes),
  body: safeText(2, 2000, "التعليق"),
}).strict();

export const assignmentSchema = z.object({
  follow_up_id: uuid,
  expected_version: z.coerce.number().int().positive(),
  member_id: uuid,
  assignment_role: z.enum(assignmentRoles),
  action: z.enum(["owner", "add", "remove"]),
}).strict().refine(
  (value) => value.action === "owner" || value.assignment_role !== "owner",
  { message: "استخدم عملية تغيير المسؤول الأساسي." },
);

export const categorySchema = z.object({
  category_id: z.union([uuid, z.literal("")]).optional(),
  name: safeText(2, 80, "اسم التصنيف"),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{1,23}$/, "رمز التصنيف غير صالح."),
  target_scope: z.enum(categoryScopes),
  description: z.union([z.literal(""), safeText(3, 500, "الوصف")]).optional(),
  status: z.enum(["active", "inactive"]),
}).strict();

const searchText = z.string().trim().max(80).regex(/^[\p{L}\p{N}\s-]*$/u, "نص البحث غير صالح.");
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const followUpQuerySchema = z.object({
  q: searchText.optional().catch(undefined),
  target: z.enum(targetTypes).optional().catch(undefined),
  targetId: uuid.optional().catch(undefined),
  category: uuid.optional().catch(undefined),
  assignee: uuid.optional().catch(undefined),
  priority: z.enum(priorities).optional().catch(undefined),
  status: z.enum(followUpStatuses).optional().catch(undefined),
  visibility: z.enum(visibilityLevels).optional().catch(undefined),
  overdue: z.enum(["1"]).optional().catch(undefined),
  from: dateOnly.optional().catch(undefined),
  to: dateOnly.optional().catch(undefined),
  sort: z.enum(["updated_desc", "due_asc", "priority_desc"]).default("updated_desc").catch("updated_desc"),
  page: z.coerce.number().int().min(1).default(1).catch(1),
  pageSize: z.coerce.number().int().min(10).max(50).default(20).catch(20),
}).strict();

export const profileFollowUpQuerySchema = z.object({
  followUpPage: z.coerce.number().int().min(1).default(1).catch(1),
  followUpStatus: z.enum(followUpStatuses).optional().catch(undefined),
}).strict();

export type CreateFollowUpInput = z.infer<typeof createFollowUpSchema>;
export type FollowUpQuery = z.infer<typeof followUpQuerySchema>;
export type ProfileFollowUpQuery = z.infer<typeof profileFollowUpQuerySchema>;
