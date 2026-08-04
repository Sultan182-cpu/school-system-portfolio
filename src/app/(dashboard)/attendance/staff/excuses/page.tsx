import { Archive, FileCheck2, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { ExcuseSubmissionForm } from "@/components/phase-three-c/excuse-submission-form";
import { ExcuseReviewForm } from "@/components/phase-three-c/excuse-review-form";
import { archiveExcuseAction } from "@/features/phase-three-c/actions";
import { getExcuseCandidates, getExcuses, relationRow } from "@/features/phase-three-c/data";
import { excuseQuerySchema } from "@/features/phase-three-c/schemas";
import { attendanceStatusLabels, excuseStatusLabels, type AttendanceStatus, type ExcuseStatus } from "@/features/phase-three-c/types";

const excuseBadgeVariants: Record<ExcuseStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
};

export default async function StaffExcusesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = excuseQuerySchema.parse(raw);
  const [result, candidates] = await Promise.all([getExcuses(query), getExcuseCandidates()]);
  const candidateOptions = candidates.map((item) => {
    const employee = relationRow(item.staff);
    const register = relationRow(item.staff_attendance_registers);
    return {
      id: item.id,
      label: `${String(employee?.full_name ?? "—")} — ${String(register?.attendance_date ?? "—")} — ${attendanceStatusLabels[item.status as AttendanceStatus]}`,
    };
  });
  const searchRecord = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []),
  );

  return (
    <div className="page-grid">
      <PageHeader eyebrow="المرحلة 3C" title="أعذار حضور الموظفين" description="العذر مستقل عن حالة الحضور الأصلية، ولا تُجمع مرفقات أو تفاصيل طبية." />
      {candidateOptions.length ? <ExcuseSubmissionForm candidates={candidateOptions} /> : null}
      <form method="get" className="surface-card grid gap-3 p-4 sm:grid-cols-4">
        <label className="relative sm:col-span-2"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]" /><span className="sr-only">بحث</span><Input name="q" defaultValue={query.q} placeholder="اسم الموظف أو الرقم الوظيفي" className="ps-9" /></label>
        <Input type="date" name="date" defaultValue={query.date ?? ""} aria-label="التاريخ" />
        <Select name="status" defaultValue={query.status ?? ""} aria-label="حالة العذر"><option value="">كل الحالات</option>{Object.entries(excuseStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
        <Button type="submit" variant="interactive">تطبيق</Button>
      </form>
      {result.items.length ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">{result.items.map((item) => {
            const employee = relationRow(item.staff);
            const entry = relationRow(item.staff_attendance_entries);
            const register = relationRow(entry?.staff_attendance_registers);
            return <Card key={item.id}><CardContent className="pt-5">
              <div className="flex items-start justify-between gap-3"><div><strong>{String(employee?.full_name ?? "—")}</strong><p className="mt-1 text-sm text-[var(--ink-muted)]">{String(employee?.employee_number ?? "—")} · {String(register?.attendance_date ?? "—")}</p></div><Badge variant={excuseBadgeVariants[item.status as ExcuseStatus]}>{excuseStatusLabels[item.status as ExcuseStatus]}</Badge></div>
              <dl className="mt-4 grid gap-2 text-sm"><div><dt className="text-[var(--ink-muted)]">حالة الحضور</dt><dd className="font-semibold">{attendanceStatusLabels[entry?.status as AttendanceStatus] ?? "—"}</dd></div><div><dt className="text-[var(--ink-muted)]">سبب مختصر</dt><dd>{item.reason}</dd></div><div><dt className="text-[var(--ink-muted)]">تاريخ التقديم</dt><dd>{new Date(item.submitted_at).toLocaleString("ar-SA")}</dd></div>{item.reviewed_at ? <div><dt className="text-[var(--ink-muted)]">تاريخ المراجعة</dt><dd>{new Date(item.reviewed_at).toLocaleString("ar-SA")}</dd></div> : null}</dl>
              {item.status === "pending" && result.canReview ? <ExcuseReviewForm excuseId={item.id} /> : null}
              {result.canArchive ? <form action={archiveExcuseAction} className="mt-4"><input type="hidden" name="id" value={item.id} /><Button type="submit" size="sm" variant="outline"><Archive className="size-4" />أرشفة</Button></form> : null}
            </CardContent></Card>;
          })}</div>
          <Pagination page={query.page} pageCount={result.pageCount} total={result.total} pathname="/attendance/staff/excuses" searchParams={searchRecord} />
        </>
      ) : <section className="surface-card grid min-h-56 place-items-center p-8 text-center"><div><FileCheck2 className="mx-auto size-10 text-[var(--ink-muted)]" /><h2 className="mt-3 font-bold">لا توجد أعذار مطابقة</h2></div></section>}
    </div>
  );
}
