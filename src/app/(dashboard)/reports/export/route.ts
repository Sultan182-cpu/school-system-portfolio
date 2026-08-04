import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rowsToCsv, safeReportFilename } from "@/features/reports/csv";
import { reportDefinitions } from "@/features/reports/definitions";
import { exportRequestSchema } from "@/features/reports/schemas";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const exportResultSchema = z.object({
  report: z.string(), period_start: z.string(), period_end: z.string(), generated_at: z.string(),
  timezone: z.literal("Asia/Riyadh"), restricted_included: z.boolean(), max_rows: z.literal(5000),
  rows: z.array(z.record(z.string(), z.unknown())).max(5000),
});

function failure(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff" } });
}

export async function GET(request: NextRequest) {
  const duplicates = Array.from(new Set(request.nextUrl.searchParams.keys())).some((key) => request.nextUrl.searchParams.getAll(key).length !== 1);
  if (duplicates) return failure("معلمات التصدير مكررة أو غير صالحة.", 400);
  const parsed = exportRequestSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return failure("تعذر التصدير بسبب معلمات غير صالحة.", 400);
  const definition = reportDefinitions[parsed.data.report];
  if (parsed.data.status && !definition.statuses?.includes(parsed.data.status)) return failure("قيمة الحالة غير مسموحة.", 400);
  if (parsed.data.priority && !definition.priorities?.includes(parsed.data.priority)) return failure("قيمة الأولوية غير مسموحة.", 400);
  const start = Date.parse(`${parsed.data.period_start}T00:00:00Z`);
  const end = Date.parse(`${parsed.data.period_end}T00:00:00Z`);
  const days = (end - start) / 86_400_000;
  if (!Number.isInteger(days) || days < 1 || days > 731) return failure("الفترة المطلوبة غير مسموحة.", 400);
  const filters = Object.fromEntries(definition.filters.map((name) => [name, parsed.data[name as keyof typeof parsed.data]]).filter((entry) => entry[1] !== undefined));
  const supabase = await createClient();
  const user = await supabase.auth.getUser();
  if (user.error || !user.data.user) return failure("يلزم تسجيل الدخول للتصدير.", 401);
  const result = await supabase.rpc("export_operational_report", {
    report_key: parsed.data.report, period_start: parsed.data.period_start, period_end: parsed.data.period_end, filters,
  });
  if (result.error) return failure("لا تملك صلاحية هذا التصدير أو تعذر إنشاؤه.", 403);
  const exported = exportResultSchema.safeParse(result.data);
  if (!exported.success || exported.data.report !== parsed.data.report) return failure("تعذر التحقق من نتيجة التصدير.", 500);
  const csv = rowsToCsv(exported.data.rows, definition.columns, 5000);
  const filename = safeReportFilename(parsed.data.report, parsed.data.period_start, parsed.data.period_end);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0, must-revalidate",
      Pragma: "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
