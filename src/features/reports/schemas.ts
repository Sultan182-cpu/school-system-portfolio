import { z } from "zod";
import { reportKeys } from "./types";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optionalText = z.preprocess((value) => value === "" ? undefined : value, z.string().max(80).optional());
const optionalUuid = z.preprocess((value) => value === "" ? undefined : value, z.uuid().optional());

export const periodPresetSchema = z.enum([
  "today", "yesterday", "last_7_days", "last_30_days", "last_90_days",
  "current_week", "previous_week", "current_month", "previous_month",
  "current_term", "current_year", "custom",
]);

export const reportQuerySchema = z.object({
  preset: periodPresetSchema.default("last_30_days"),
  start: isoDate.optional(),
  end: isoDate.optional(),
  status: optionalText,
  priority: optionalText,
  category_id: optionalUuid,
  location_id: optionalUuid,
  classroom_id: optionalUuid,
  grade_id: optionalUuid,
}).strict().superRefine((value, context) => {
  if (value.preset === "custom" && (!value.start || !value.end)) {
    context.addIssue({ code: "custom", message: "يلزم تحديد تاريخي البداية والنهاية للفترة المخصصة." });
  }
});

export const exportRequestSchema = z.object({
  report: z.enum(reportKeys),
  period_start: isoDate,
  period_end: isoDate,
  status: optionalText,
  priority: optionalText,
  category_id: optionalUuid,
  location_id: optionalUuid,
  classroom_id: optionalUuid,
  grade_id: optionalUuid,
}).strict();

const metricRecordSchema = z.record(z.string(), z.number().nullable());
export const operationalReportSchema = z.object({
  report: z.enum(reportKeys),
  period: z.object({ start: isoDate, end: isoDate }),
  comparison_period: z.object({ start: isoDate, end: isoDate }),
  generated_at: z.string(),
  timezone: z.literal("Asia/Riyadh"),
  restricted_included: z.boolean(),
  metrics: metricRecordSchema,
  comparison_metrics: metricRecordSchema,
  rows: z.array(z.record(z.string(), z.unknown())).max(5000),
});

export type ReportQuery = z.infer<typeof reportQuerySchema>;

export function normalizeSearchParams(raw: Record<string, string | string[] | undefined>) {
  return Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]).filter((entry) => entry[1] !== undefined));
}
