import { ArrowUpLeft, BarChart3, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { getAvailableReports } from "@/features/reports/data";
import { formatReportValue } from "@/features/reports/format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ReportsPage() {
  const { context, reports, period, overview } = await getAvailableReports();
  return <div className="page-grid"><PageHeader eyebrow={context.activeSchool.name} title="التقارير التشغيلية ولوحة المؤشرات" description="قراءات آمنة قابلة للمقارنة والتصدير، لا تتجاوز صلاحيات الوحدات الأصلية."/>
    <p className="text-sm text-[var(--ink-muted)]">ملخص تنفيذي لآخر 30 يومًا: {period.start} — {period.displayEnd}. القيم غير المتاحة لا تُحوّل إلى صفر.</p>
    <section aria-label="التقارير المتاحة" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{reports.map((report)=>{const metric=report.metrics[0];const value=metric ? overview[report.key]?.metrics[metric.key] : null;return <Card key={report.key}><CardContent className="p-5"><div className="flex items-start justify-between gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]"><BarChart3 aria-hidden="true" className="size-5"/></span>{metric?<div className="text-end"><strong className="block text-2xl text-[var(--primary)]">{formatReportValue(value)}</strong><span className="text-xs text-[var(--ink-muted)]">{metric.label}</span></div>:null}</div><h2 className="mt-4 text-lg font-bold text-[var(--primary)]">{report.title}</h2><p className="mt-2 min-h-14 text-sm leading-7 text-[var(--ink-muted)]">{report.description}</p><Button asChild className="mt-5 w-full"><Link href={report.href}>فتح التقرير<ArrowUpLeft aria-hidden="true" className="size-4"/></Link></Button></CardContent></Card>})}</section>
    <div className="flex gap-3 rounded-xl border border-[var(--outline)] bg-white p-4 text-sm text-[var(--ink-muted)]"><LockKeyhole aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--primary)]"/><p>تُشتق المدرسة من العضوية النشطة على الخادم. لا تقبل الروابط معرّف مدرسة، ولا تظهر المجاميع المقيدة إلا باجتماع صلاحيات الأصل والتقرير.</p></div>
  </div>;
}
