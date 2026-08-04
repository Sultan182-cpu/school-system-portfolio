import { z } from "zod";

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `الحد الأقصى ${max} حرفًا`)
    .optional()
    .transform((value) => value || undefined);

const requiredText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} مطلوب`)
    .max(max, `${label} أطول من الحد المسموح`);

const uuid = z.uuid("المعرف المحدد غير صالح");
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/u, "التاريخ غير صالح");
const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/u.test(value), {
    message: "التاريخ غير صالح",
  });

export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => {
    const compact = value.replace(/[\s()-]/gu, "");
    if (compact.startsWith("00")) return `+${compact.slice(2)}`;
    if (compact.startsWith("05")) return `+966${compact.slice(1)}`;
    return compact;
  })
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/u, "أدخل رقمًا دوليًا صالحًا"));

export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
  .pipe(z.union([phoneSchema, z.undefined()]));

export const academicKinds = [
  "year",
  "term",
  "stage",
  "grade",
  "classroom",
] as const;

export const academicEntitySchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("year"),
      id: uuid.optional(),
      name: requiredText("اسم السنة", 2, 80),
      start_date: isoDate,
      end_date: isoDate,
      status: z.enum(["planned", "active", "completed"]),
      is_current: z.coerce.boolean().default(false),
    })
    .refine((data) => data.end_date > data.start_date, {
      path: ["end_date"],
      message: "تاريخ النهاية يجب أن يلي تاريخ البداية",
    }),
  z
    .object({
      kind: z.literal("term"),
      id: uuid.optional(),
      academic_year_id: uuid,
      name: requiredText("اسم الفصل الدراسي", 2, 80),
      sequence: z.coerce.number().int().min(1).max(12),
      start_date: isoDate,
      end_date: isoDate,
      status: z.enum(["planned", "active", "completed"]),
    })
    .refine((data) => data.end_date >= data.start_date, {
      path: ["end_date"],
      message: "تاريخ النهاية يجب ألا يسبق البداية",
    }),
  z.object({
    kind: z.literal("stage"),
    id: uuid.optional(),
    name: requiredText("اسم المرحلة", 2, 80),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,15}$/u, "الرمز غير صالح"),
    sequence: z.coerce.number().int().min(1).max(20),
    is_active: z.coerce.boolean().default(true),
  }),
  z.object({
    kind: z.literal("grade"),
    id: uuid.optional(),
    education_stage_id: uuid,
    name: requiredText("اسم الصف", 2, 80),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,15}$/u, "الرمز غير صالح"),
    sequence: z.coerce.number().int().min(1).max(20),
    is_active: z.coerce.boolean().default(true),
  }),
  z.object({
    kind: z.literal("classroom"),
    id: uuid.optional(),
    academic_year_id: uuid,
    grade_level_id: uuid,
    name: requiredText("اسم الفصل", 1, 80),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,23}$/u, "الرمز غير صالح"),
    capacity: z.coerce.number().int().min(1).max(80),
    status: z.enum(["active", "inactive"]),
  }),
]);

export const guardianRelationshipSchema = z.enum([
  "father",
  "mother",
  "brother",
  "sister",
  "grandfather",
  "grandmother",
  "uncle",
  "aunt",
  "legal_guardian",
  "other",
]);

const guardianDetailsSchema = z.object({
  full_name: requiredText("اسم ولي الأمر", 4, 160),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.union([z.email("البريد الإلكتروني غير صالح"), z.undefined()])),
});

export const studentSchema = z.object({
  student_number: requiredText("الرقم الطلابي", 2, 32),
  first_name: requiredText("الاسم الأول", 2, 60),
  middle_name: optionalTrimmed(60),
  last_name: requiredText("اسم العائلة", 2, 60),
  gender: z.enum(["male", "female"]),
  date_of_birth: optionalDate,
  nationality: optionalTrimmed(60),
  status: z.enum([
    "active",
    "transferred",
    "withdrawn",
    "graduated",
    "suspended",
  ]),
  notes: optionalTrimmed(1000),
});

export const createStudentSchema = studentSchema.extend({
  academic_year_id: uuid,
  education_stage_id: uuid,
  grade_level_id: uuid,
  classroom_id: uuid,
  enrolled_at: isoDate,
  effective_from: isoDate,
  guardian_mode: z.enum(["new", "existing"]),
  guardian_id: uuid.optional(),
  guardian_full_name: z.string().optional(),
  guardian_phone: z.string().optional(),
  guardian_email: z.string().optional(),
  relationship: guardianRelationshipSchema,
  can_receive_notifications: z.coerce.boolean().default(true),
  can_pick_up_student: z.coerce.boolean().default(false),
}).superRefine((data, context) => {
  if (data.guardian_mode === "existing" && !data.guardian_id) {
    context.addIssue({
      code: "custom",
      path: ["guardian_id"],
      message: "اختر ولي أمر موجودًا",
    });
  }
  if (data.guardian_mode === "new") {
    const result = guardianDetailsSchema.safeParse({
      full_name: data.guardian_full_name,
      phone: data.guardian_phone,
      email: data.guardian_email,
    });
    if (!result.success) {
      for (const issue of result.error.issues) {
        context.addIssue({
          code: "custom",
          path: [`guardian_${String(issue.path[0])}`],
          message: issue.message,
        });
      }
    }
  }
});

export const guardianSchema = z.object({
  full_name: requiredText("الاسم", 4, 160),
  phone: phoneSchema,
  alternate_phone: optionalPhoneSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.union([z.email("البريد الإلكتروني غير صالح"), z.undefined()])),
  occupation: optionalTrimmed(100),
  status: z.enum(["active", "inactive"]),
});

export const staffSchema = z.object({
  employee_number: requiredText("الرقم الوظيفي", 2, 32),
  profile_id: uuid.optional(),
  first_name: requiredText("الاسم الأول", 2, 60),
  middle_name: optionalTrimmed(60),
  last_name: requiredText("اسم العائلة", 2, 60),
  staff_type: z.enum([
    "teacher",
    "administrator",
    "counselor",
    "safety_officer",
    "assets_officer",
    "support",
    "other",
  ]),
  job_title: requiredText("المسمى الوظيفي", 2, 100),
  specialization: optionalTrimmed(100),
  phone: optionalPhoneSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.union([z.email("البريد الإلكتروني غير صالح"), z.undefined()])),
  hire_date: optionalDate,
  status: z.enum(["active", "on_leave", "inactive", "terminated"]),
});

export const transferStudentSchema = z.object({
  academic_year_id: uuid,
  grade_level_id: uuid,
  classroom_id: uuid,
  effective_from: isoDate,
  transfer_reason: requiredText("سبب النقل", 3, 300),
});

const safeSearch = z
  .string()
  .trim()
  .max(80)
  .default("")
  .transform((value) => value.replace(/[%_*,()]/gu, ""));

export const listQuerySchema = z.object({
  q: safeSearch,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(50).default(20),
  status: z.string().trim().max(30).default("active"),
  year: z.union([uuid, z.literal("")]).default(""),
  stage: z.union([uuid, z.literal("")]).default(""),
  grade: z.union([uuid, z.literal("")]).default(""),
  classroom: z.union([uuid, z.literal("")]).default(""),
  type: z.string().trim().max(30).default(""),
  job: z.string().trim().max(100).default(""),
  sort: z
    .enum(["name", "number", "created_at"])
    .default("name"),
  direction: z.enum(["asc", "desc"]).default("asc"),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

export function parseListQuery(input: Record<string, string | string[] | undefined>) {
  const flattened = Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  return listQuerySchema.parse(flattened);
}

export function formDataToObject(formData: FormData) {
  return Object.fromEntries(
    [...formData.entries()]
      .filter(([, value]) => typeof value === "string")
      .map(([key, value]) => [key, value]),
  );
}
