import "server-only";
import { redirect } from "next/navigation";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { createClient } from "@/lib/supabase/server";
import { reportDefinitions, reportList } from "./definitions";
import { normalizeSearchParams, operationalReportSchema, reportQuerySchema } from "./schemas";
import { resolveReportPeriod, todayInRiyadh } from "./periods";
import type { ReportKey } from "./types";

function reportFailure(): never {
  throw new Error("تعذر تحميل التقرير بأمان. تحقق من الفترة والمرشحات ثم أعد المحاولة.");
}

export async function getAvailableReports() {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, "reports.view")) redirect("/unauthorized");
  const reports = reportList.filter((report) => hasPermission(context, report.viewPermission));
  const period = resolveReportPeriod({ preset: "last_30_days" }, todayInRiyadh());
  const supabase = await createClient();
  const overviewResults = await Promise.all(reports.map(async (definition) => {
    const result = await supabase.rpc("get_operational_report", { report_key: definition.key, period_start: period.start, period_end: period.end, filters: {} });
    const parsed = result.error ? null : operationalReportSchema.safeParse(result.data);
    return [definition.key, parsed?.success ? parsed.data : null] as const;
  }));
  return { context, reports, period, overview: Object.fromEntries(overviewResults) };
}

export async function getOperationalReport(key: ReportKey, raw: Record<string, string | string[] | undefined>) {
  const definition = reportDefinitions[key];
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, "reports.view") || !hasPermission(context, definition.viewPermission)) redirect("/unauthorized");
  const parsed = reportQuerySchema.safeParse(normalizeSearchParams(raw));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "مرشحات التقرير غير صالحة.");
  if (parsed.data.status && !definition.statuses?.includes(parsed.data.status)) throw new Error("قيمة الحالة غير مسموحة لهذا التقرير.");
  if (parsed.data.priority && !definition.priorities?.includes(parsed.data.priority)) throw new Error("قيمة الأولوية غير مسموحة لهذا التقرير.");
  const supabase = await createClient();
  const [yearResult, termResult] = await Promise.all([
    supabase.from("academic_years").select("start_date,end_date").eq("school_id", context.activeSchool.id).eq("is_current", true).maybeSingle(),
    supabase.from("academic_terms").select("start_date,end_date").eq("school_id", context.activeSchool.id).eq("status", "active").maybeSingle(),
  ]);
  const bounds = {
    ...(yearResult.data ? { year: { start: yearResult.data.start_date, end: yearResult.data.end_date } } : {}),
    ...(termResult.data ? { term: { start: termResult.data.start_date, end: termResult.data.end_date } } : {}),
  };
  const period = resolveReportPeriod(parsed.data, todayInRiyadh(), bounds);
  const filters = Object.fromEntries(definition.filters.map((name) => [name, parsed.data[name as keyof typeof parsed.data]]).filter((entry) => entry[1] !== undefined));
  const result = await supabase.rpc("get_operational_report", {
    report_key: key, period_start: period.start, period_end: period.end, filters,
  });
  if (result.error) reportFailure();
  const report = operationalReportSchema.safeParse(result.data);
  if (!report.success || report.data.report !== key) reportFailure();
  return {
    context, definition, query: parsed.data, period, report: report.data,
    canExport: hasPermission(context, "reports.export") && hasPermission(context, definition.exportPermission),
  };
}
