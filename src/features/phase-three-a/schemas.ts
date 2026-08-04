import { z } from "zod";

const uuid = z.uuid("المعرف المحدد غير صالح");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u, "التاريخ غير صالح");
const optionalUuid = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
  .pipe(z.union([uuid, z.undefined()]));
const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/u.test(value), {
    message: "التاريخ غير صالح",
  });
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `الحد الأقصى ${max} حرفًا`)
    .optional()
    .transform((value) => value || undefined);

export const subjectSchema = z.object({
  id: uuid.optional(),
  name: z.string().trim().min(2, "اسم المادة مطلوب").max(100),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9-]{1,23}$/u, "استخدم أحرفًا لاتينية وأرقامًا وشرطة"),
  description: optionalText(500),
  status: z.enum(["active", "inactive"]),
});

export const assignmentTypes = [
  "subject_teacher",
  "homeroom_teacher",
  "attendance_recorder",
  "assistant_teacher",
] as const;

export const teacherAssignmentSchema = z
  .object({
    id: uuid.optional(),
    academic_year_id: uuid,
    academic_term_id: optionalUuid,
    staff_id: uuid,
    grade_level_id: uuid,
    classroom_id: uuid,
    subject_id: optionalUuid,
    assignment_type: z.enum(assignmentTypes),
    starts_on: date,
    ends_on: optionalDate,
    status: z.enum(["active", "inactive", "completed"]),
    notes: optionalText(500),
  })
  .superRefine((data, context) => {
    if (data.ends_on && data.ends_on < data.starts_on) {
      context.addIssue({
        code: "custom",
        path: ["ends_on"],
        message: "تاريخ النهاية يجب ألا يسبق البداية",
      });
    }
    if (data.assignment_type === "subject_teacher" && !data.subject_id) {
      context.addIssue({
        code: "custom",
        path: ["subject_id"],
        message: "المادة مطلوبة لمعلم المادة",
      });
    }
    if (
      ["homeroom_teacher", "attendance_recorder"].includes(
        data.assignment_type,
      ) &&
      data.subject_id
    ) {
      context.addIssue({
        code: "custom",
        path: ["subject_id"],
        message: "هذا النوع لا يرتبط بمادة",
      });
    }
  });

const safeSearch = z
  .string()
  .trim()
  .max(80)
  .default("")
  .transform((value) => value.replace(/[%_*,()]/gu, ""));

export const subjectQuerySchema = z.object({
  q: safeSearch,
  status: z.enum(["", "active", "inactive", "archived"]).default("active"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(50).default(20),
  sort: z.enum(["name", "code", "created_at"]).default("name"),
  direction: z.enum(["asc", "desc"]).default("asc"),
});

export const assignmentQuerySchema = z.object({
  q: safeSearch,
  status: z
    .enum(["", "active", "inactive", "completed", "archived"])
    .default("active"),
  type: z.union([z.enum(assignmentTypes), z.literal("")]).default(""),
  year: z.union([uuid, z.literal("")]).default(""),
  term: z.union([uuid, z.literal("")]).default(""),
  grade: z.union([uuid, z.literal("")]).default(""),
  classroom: z.union([uuid, z.literal("")]).default(""),
  staff: z.union([uuid, z.literal("")]).default(""),
  subject: z.union([uuid, z.literal("")]).default(""),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(50).default(20),
  sort: z.enum(["starts_on", "created_at", "type"]).default("starts_on"),
  direction: z.enum(["asc", "desc"]).default("desc"),
});

export type SubjectQuery = z.infer<typeof subjectQuerySchema>;
export type AssignmentQuery = z.infer<typeof assignmentQuerySchema>;

export function parseQuery<T>(
  schema: z.ZodType<T>,
  input: Record<string, string | string[] | undefined>,
) {
  return schema.parse(
    Object.fromEntries(
      Object.entries(input).map(([key, value]) => [
        key,
        Array.isArray(value) ? value[0] : value,
      ]),
    ),
  );
}
