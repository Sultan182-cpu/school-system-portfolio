import { ArrowDownLeft, ArrowUpLeft, Download, Info, Minus, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/layout/page-header";
import { compareMetric } from "@/features/reports/comparison";
import { formatReportValue } from "@/features/reports/format";
import type { getOperationalReport } from "@/features/reports/data";

type ReportData = Awaited<ReturnType<typeof getOperationalReport>>;

const presets = [
  ["today", "اليوم"], ["yesterday", "أمس"], ["last_7_days", "آخر 7 أيام"], ["last_30_days", "آخر 30 يومًا"],
  ["last_90_days", "آخر 90 يومًا"], ["current_week", "الأسبوع الحالي"], ["previous_week", "الأسبوع السابق"],
  ["current_month", "الشهر الحالي"], ["previous_month", "الشهر السابق"], ["current_term", "الفصل الدراسي الحالي"],
  ["current_year", "العام الدراسي الحالي"], ["custom", "فترة مخصصة"],
] as const;

function exportHref(data: ReportData) {
  const parameters = new URLSearchParams({ report: data.definition.key, period_start: data.period.start, period_end: data.period.end });
  for (const filter of data.definition.filters) {
    const value = data.query[filter as keyof typeof data.query];
    if (typeof value === "string" && value) parameters.set(filter, value);
  }
  return `/reports/export?${parameters.toString()}`;
}

function chartMagnitude(row: Record<string, unknown>) {
  for (const key of ["total", "enrolled", "utilization_percent", "capacity"]) {
    if (typeof row[key] === "number") return row[key];
  }
  return 0;
}

function chartLabel(row: Record<string, unknown>) {
  for (const key of ["classroom_name", "status", "operational_status", "stage_name", "attendance_date"]) {
    if (row[key] !== undefined) return formatReportValue(row[key]);
  }
  return formatReportValue(Object.values(row)[0]);
}

export function ReportView({ data }: { data: ReportData }) {
  const maxRowTotal = Math.max(1, ...data.report.rows.map(chartMagnitude));
  return (
    <div className="page-grid min-w-0">
      <PageHeader eyebrow="التقارير التشغيلية" title={data.definition.title} description={data.definition.description}
        actions={<><Button asChild variant="outline"><Link href="/reports">كل التقارير</Link></Button>{data.canExport ? <Button asChild><a href={exportHref(data)}><Download aria-hidden="true" className="size-4"/>تصدير CSV آمن</a></Button> : null}</>} />

      <Card className="min-w-0">
        <CardHeader><h2 className="font-bold text-[var(--primary)]">الفترة والمرشحات</h2></CardHeader>
        <CardContent className="min-w-0">
          <form method="get" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="grid gap-2"><Label htmlFor="preset">الفترة</Label><select id="preset" name="preset" defaultValue={data.query.preset} className="h-11 rounded-xl border border-[var(--outline)] bg-white px-3 text-sm">{presets.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div>
            <div className="grid gap-2"><Label htmlFor="start">من (للفترة المخصصة)</Label><Input id="start" name="start" type="date" defaultValue={data.query.start ?? data.period.start}/></div>
            <div className="grid gap-2"><Label htmlFor="end">إلى (شامل)</Label><Input id="end" name="end" type="date" defaultValue={data.query.end ?? data.period.displayEnd}/></div>
            {data.definition.statuses ? <div className="grid gap-2"><Label htmlFor="status">الحالة</Label><select id="status" name="status" defaultValue={data.query.status ?? ""} className="h-11 rounded-xl border border-[var(--outline)] bg-white px-3 text-sm"><option value="">كل الحالات</option>{data.definition.statuses.map((value)=><option key={value} value={value}>{formatReportValue(value)}</option>)}</select></div> : null}
            {data.definition.priorities ? <div className="grid gap-2"><Label htmlFor="priority">الأولوية</Label><select id="priority" name="priority" defaultValue={data.query.priority ?? ""} className="h-11 rounded-xl border border-[var(--outline)] bg-white px-3 text-sm"><option value="">كل الأولويات</option>{data.definition.priorities.map((value)=><option key={value} value={value}>{formatReportValue(value)}</option>)}</select></div> : null}
            {data.definition.filters.filter((filter)=>filter.endsWith("_id")).map((filter)=><div key={filter} className="grid gap-2"><Label htmlFor={filter}>{data.definition.columns[filter] ?? (filter === "location_id" ? "معرّف الموقع" : filter === "category_id" ? "معرّف التصنيف" : filter === "classroom_id" ? "معرّف الفصل" : "معرّف الصف")}</Label><Input id={filter} name={filter} defaultValue={String(data.query[filter as keyof typeof data.query] ?? "")} placeholder="UUID اختياري" dir="ltr"/></div>)}
            <div className="flex items-end"><Button type="submit" className="w-full">تطبيق المرشحات</Button></div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--ink-muted)]">
        <Badge variant="info">{data.period.start} — {data.period.displayEnd}</Badge>
        <span>المقارنة: {data.period.comparisonStart} — {data.period.comparisonDisplayEnd}</span>
        <span>· توقيت Asia/Riyadh · التوليد {data.report.generated_at}</span>
        {data.report.restricted_included ? <Badge variant="warning"><ShieldCheck aria-hidden="true" className="size-3.5"/>تتضمن مجاميع مقيدة مخوّلة</Badge> : null}
      </div>

      <section aria-label="مؤشرات التقرير" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.definition.metrics.map((metric) => {
          const current = data.report.metrics[metric.key] ?? null;
          const previous = data.report.comparison_metrics[metric.key] ?? null;
          const comparison = compareMetric(current, previous, metric.direction);
          const Icon = comparison.delta === null || comparison.delta === 0 ? Minus : comparison.delta > 0 ? ArrowUpLeft : ArrowDownLeft;
          return <Card key={metric.key}><CardContent className="p-5"><p className="text-sm text-[var(--ink-muted)]">{metric.label}</p><p className="mt-2 text-3xl font-bold text-[var(--primary)]">{current === null ? "—" : current.toLocaleString("ar-SA")}{metric.suffix}</p><p className={`mt-3 flex items-center gap-1 text-xs ${comparison.tone === "positive" ? "text-[var(--success)]" : comparison.tone === "negative" ? "text-[var(--danger)]" : "text-[var(--ink-muted)]"}`}><Icon aria-hidden="true" className="size-3.5"/>{comparison.label}</p></CardContent></Card>;
        })}
      </section>

      <Card className="min-w-0">
        <CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-[var(--primary)]">التوزيع التشغيلي</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">رسم مختصر؛ الجدول التالي هو البديل النصي الكامل.</p></div><Badge variant="neutral">{data.report.rows.length.toLocaleString("ar-SA")} صف تجميعي</Badge></div></CardHeader>
        <CardContent className="min-w-0">
          {data.report.rows.length ? <>
            <div role="img" aria-label="رسم أعمدة للتوزيع؛ تتوفر القيم نفسها في الجدول التالي" className="grid gap-3 rounded-xl bg-[var(--surface)] p-4">
              {data.report.rows.slice(0, 8).map((row,index)=>{const total=chartMagnitude(row); return <div key={index} className="grid grid-cols-[minmax(90px,0.45fr)_minmax(0,1fr)_auto] items-center gap-3 text-xs"><span className="truncate">{chartLabel(row)}</span><span className="h-3 overflow-hidden rounded-full bg-white"><span className="block h-full rounded-full bg-[var(--interactive)]" style={{width:`${Math.max(2,(total/maxRowTotal)*100)}%`}}/></span><strong>{total.toLocaleString("ar-SA")}</strong></div>})}
            </div>
            <div className="mt-5 w-full max-w-full overflow-x-auto"><table className="w-full min-w-[680px] border-collapse text-sm"><caption className="sr-only">التوزيع النصي الكامل لنتائج التقرير</caption><thead><tr className="border-b border-[var(--outline)] text-start">{Object.keys(data.definition.columns).map((key)=><th key={key} scope="col" className="p-3 text-start font-bold">{data.definition.columns[key]}</th>)}</tr></thead><tbody>{data.report.rows.map((row,index)=><tr key={index} className="border-b border-[var(--outline)]/70">{Object.keys(data.definition.columns).map((key)=><td key={key} className="p-3">{formatReportValue(row[key])}</td>)}</tr>)}</tbody></table></div>
          </> : <div className="grid min-h-52 place-items-center text-center"><div><Info aria-hidden="true" className="mx-auto size-8 text-[var(--ink-muted)]"/><h3 className="mt-3 font-bold">لا توجد بيانات ضمن الفترة</h3><p className="mt-2 text-sm text-[var(--ink-muted)]">لا تُحوّل الفجوات إلى أصفار؛ عدّل الفترة أو المرشحات للتحقق.</p></div></div>}
        </CardContent>
      </Card>
    </div>
  );
}
