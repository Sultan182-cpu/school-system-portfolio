import { z } from "zod";

const uuid = z.uuid("المعرف غير صالح.");
const clean = (minimum: number, maximum: number) =>
  z
    .string()
    .trim()
    .min(minimum, "النص أقصر من المطلوب.")
    .max(maximum, "النص أطول من المسموح.")
    .refine((value) => !/[<>]/.test(value), "لا يسمح بعلامات HTML.");
const optionalClean = (minimum: number, maximum: number) =>
  z.union([clean(minimum, maximum), z.literal("")]);

export const safetyResultSchema = z.enum([
  "compliant",
  "needs_attention",
  "hazard",
  "not_applicable",
]);
export const safetySeveritySchema = z.enum([
  "low",
  "medium",
  "high",
  "critical",
]);
export const safetyLikelihoodSchema = z.enum([
  "unlikely",
  "possible",
  "likely",
  "almost_certain",
]);

export const inspectionSchema = z
  .object({
    title: clean(3, 160),
    template_id: uuid,
    location_id: uuid,
    inspection_type: z.enum(["scheduled", "ad_hoc", "follow_up"]),
    assigned_to: uuid,
    priority: z.enum(["low", "medium", "high", "urgent"]),
    scheduled_for: z.iso.datetime({ offset: true }).nullable().optional(),
    notes: optionalClean(3, 1000).optional(),
  })
  .strict();

export const locationSchema = z
  .object({
    id: uuid.optional(),
    name: clean(2, 100),
    code: z
      .string()
      .trim()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,23}$/)
      .or(z.literal("")),
    location_type: z.enum([
      "building",
      "floor",
      "classroom",
      "laboratory",
      "office",
      "corridor",
      "staircase",
      "yard",
      "gate",
      "cafeteria",
      "restroom",
      "storage",
      "electrical_room",
      "other",
    ]),
    parent_location_id: uuid.nullable().optional(),
    classroom_id: uuid.nullable().optional(),
    description: optionalClean(3, 500).optional(),
    status: z.enum(["active", "inactive"]).default("active"),
  })
  .strict();

export const categorySchema = z
  .object({
    name: clean(2, 80),
    code: z
      .string()
      .trim()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,23}$/),
    description: optionalClean(3, 500).optional(),
    status: z.enum(["active", "inactive"]).default("active"),
  })
  .strict();

export const checklistItemSchema = z
  .object({
    category_id: uuid,
    title: clean(3, 180),
    description: optionalClean(3, 800).optional(),
    response_type: z.enum(["pass_fail", "status", "yes_no", "text"]),
    required: z.boolean(),
    sequence: z.number().int().min(1).max(1000),
    default_severity: safetySeveritySchema,
    guidance: optionalClean(3, 800).optional(),
  })
  .strict();

export const updateTemplateSchema = z
  .object({
    id: uuid,
    version: z.number().int().positive(),
    name: clean(3, 120),
    code: z
      .string()
      .trim()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,23}$/),
    description: optionalClean(3, 800).optional(),
    scope: z.enum(["general", "location_type", "specific_location"]),
    location_type: z
      .enum([
        "building",
        "floor",
        "classroom",
        "laboratory",
        "office",
        "corridor",
        "staircase",
        "yard",
        "gate",
        "cafeteria",
        "restroom",
        "storage",
        "electrical_room",
        "other",
      ])
      .nullable()
      .optional(),
    location_id: uuid.nullable().optional(),
    items: z.array(checklistItemSchema).min(1).max(200),
  })
  .strict()
  .superRefine((value, context) => {
    const sequences = new Set(value.items.map((item) => item.sequence));
    if (sequences.size !== value.items.length) {
      context.addIssue({
        code: "custom",
        message: "ترتيب العناصر يجب أن يكون فريدًا.",
      });
    }
    if (
      value.scope === "general" &&
      (value.location_type || value.location_id)
    ) {
      context.addIssue({
        code: "custom",
        message: "القالب العام لا يرتبط بموقع.",
      });
    }
    if (value.scope === "location_type" && !value.location_type) {
      context.addIssue({ code: "custom", message: "اختر نوع الموقع." });
    }
    if (value.scope === "specific_location" && !value.location_id) {
      context.addIssue({ code: "custom", message: "اختر الموقع المحدد." });
    }
  });

export const findingSchema = z
  .object({
    inspection_id: uuid.nullable().optional(),
    inspection_item_id: uuid.nullable().optional(),
    location_id: uuid,
    category_id: uuid,
    title: clean(3, 160),
    description: clean(3, 1200),
    severity: safetySeveritySchema,
    likelihood: safetyLikelihoodSchema,
    visibility: z.enum(["standard", "restricted"]).default("standard"),
  })
  .strict();

export const transitionSchema = z.object({
  id: uuid,
  version: z.coerce.number().int().positive(),
  action: z.string().min(2).max(30),
  summary: z.string().trim().max(1000).optional(),
});

const queryText = z
  .string()
  .trim()
  .max(80)
  .regex(/^[\p{L}\p{N}\s._-]*$/u)
  .optional();
const queryDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional();
const queryBase = {
  q: queryText,
  page: z.coerce.number().int().positive().catch(1),
  from: queryDate,
  to: queryDate,
};

export const inspectionQuerySchema = z
  .object({
    ...queryBase,
    status: z
      .enum([
        "scheduled",
        "in_progress",
        "submitted",
        "reviewed",
        "completed",
        "cancelled",
      ])
      .optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    type: z.enum(["scheduled", "ad_hoc", "follow_up"]).optional(),
    location: uuid.optional(),
    template: uuid.optional(),
    assignee: uuid.optional(),
    overdue: z.literal("1").optional(),
    sort: z
      .enum(["scheduled_desc", "scheduled_asc", "updated_desc"])
      .catch("scheduled_desc"),
  })
  .strip();

export const findingQuerySchema = z
  .object({
    ...queryBase,
    status: z
      .enum([
        "open",
        "assigned",
        "in_progress",
        "resolved",
        "verified",
        "closed",
        "rejected",
        "cancelled",
      ])
      .optional(),
    risk: safetySeveritySchema.optional(),
    severity: safetySeveritySchema.optional(),
    location: uuid.optional(),
    category: uuid.optional(),
    assignee: uuid.optional(),
    visibility: z.enum(["standard", "restricted"]).optional(),
    overdue: z.literal("1").optional(),
    sort: z
      .enum(["updated_desc", "due_asc", "risk_desc"])
      .catch("updated_desc"),
  })
  .strip();

export const locationQuerySchema = z
  .object({
    q: queryText,
    page: z.coerce.number().int().positive().catch(1),
    type: locationSchema.shape.location_type.optional(),
    status: z.enum(["active", "inactive"]).optional(),
  })
  .strip();

export const templateQuerySchema = z
  .object({
    q: queryText,
    page: z.coerce.number().int().positive().catch(1),
    status: z.enum(["draft", "active", "inactive"]).optional(),
    scope: z.enum(["general", "location_type", "specific_location"]).optional(),
  })
  .strip();
