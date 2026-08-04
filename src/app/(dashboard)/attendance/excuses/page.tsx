import { FileCheck2, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { ExcuseReviewForm } from "@/components/phase-three-b/excuse-review-form";
import { ExcuseSubmissionForm } from "@/components/phase-three-b/excuse-submission-form";
import { archiveExcuseAction } from "@/features/phase-three-b/actions";
import { getExcuseCandidates, getExcuses } from "@/features/phase-three-b/data";
import { excuseQuerySchema } from "@/features/phase-three-b/schemas";
import {
  attendanceStatusLabels,
  excuseStatusLabels,
  type AttendanceStatus,
  type ExcuseStatus,
} from "@/features/phase-three-b/types";

type Row = Record<string, unknown>;

function rowOf(value: unknown): Row | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object" ? candidate as Row : null;
}

function badgeVariant(status: ExcuseStatus) {
  return {
    pending: "warning",
    approved: "success",
    rejected: "danger",
  }[status] as "warning" | "success" | "danger";
}

export default async function ExcusesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = excuseQuerySchema.parse(raw);
  const [result, candidates] = await Promise.all([
    getExcuses(query),
    getExcuseCandidates(),
  ]);
  const searchRecord = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) =>
      typeof value === "string" ? [[key, value]] : [],
    ),
  );
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="حضور الطلاب"
        title="الأعذار"
        description="العذر كيان مستقل عن حالة الحضور؛ قبوله لا يحوّل الغياب إلى حضور."
      />
      <form method="get" className="surface-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <span className="sr-only">بحث</span>
          <Input name="q" defaultValue={query.q} placeholder="سبب العذر أو المراجعة" className="ps-9" />
        </label>
        <Input name="date" type="date" defaultValue={query.date ?? ""} aria-label="تاريخ الحضور" />
        <Select name="status" defaultValue={query.status ?? ""} aria-label="حالة العذر">
          <option value="">كل الحالات</option>
          {Object.entries(excuseStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Button type="submit" variant="interactive">تطبيق</Button>
      </form>
      {candidates.length ? (
        <ExcuseSubmissionForm
          candidates={candidates.map((item) => {
            const student = rowOf(item.students);
            const register = rowOf(item.student_attendance_registers);
            const classroom = rowOf(register?.classrooms);
            return {
              id: item.id,
              label: `${String(student?.full_name ?? "—")} · ${String(register?.attendance_date ?? "—")} · فصل ${String(classroom?.name ?? "—")}`,
            };
          })}
        />
      ) : null}

      {result.items.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {result.items.map((item) => {
            const student = rowOf(item.students);
            const entry = rowOf(item.student_attendance_entries);
            const register = rowOf(entry?.student_attendance_registers);
            const classroom = rowOf(register?.classrooms);
            const status = item.status as ExcuseStatus;
            return (
              <Card key={item.id}>
                <CardContent className="grid gap-4 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <strong>{String(student?.full_name ?? "—")}</strong>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">
                        {String(student?.student_number ?? "—")} · {String(register?.attendance_date ?? "—")} · فصل {String(classroom?.name ?? "—")}
                      </p>
                    </div>
                    <Badge variant={badgeVariant(status)}>{excuseStatusLabels[status]}</Badge>
                  </div>
                  <dl className="grid gap-3 rounded-xl bg-[var(--surface-soft)] p-4 text-sm">
                    <div><dt className="text-[var(--ink-muted)]">حالة الحضور الأصلية</dt><dd className="font-semibold">{attendanceStatusLabels[String(entry?.status) as AttendanceStatus] ?? String(entry?.status ?? "—")}</dd></div>
                    <div><dt className="text-[var(--ink-muted)]">سبب العذر</dt><dd className="font-semibold">{item.reason}</dd></div>
                    {item.review_note ? <div><dt className="text-[var(--ink-muted)]">ملاحظة المراجعة</dt><dd className="font-semibold">{item.review_note}</dd></div> : null}
                  </dl>
                  {status === "pending" && result.canReview ? <ExcuseReviewForm excuseId={item.id} /> : null}
                  {result.canArchive ? (
                    <form action={archiveExcuseAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <Button type="submit" size="sm" variant="ghost">أرشفة العذر</Button>
                    </form>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <section className="surface-card grid min-h-64 place-items-center p-8 text-center">
          <div><FileCheck2 className="mx-auto size-10 text-[var(--ink-muted)]" /><h2 className="mt-3 font-bold">لا توجد أعذار بهذه المرشحات</h2><p className="mt-2 text-sm text-[var(--ink-muted)]">تظهر الأعذار غير المؤرشفة هنا للمراجعة.</p></div>
        </section>
      )}
      <Pagination
        page={query.page}
        pageCount={result.pageCount}
        total={result.total}
        pathname="/attendance/excuses"
        searchParams={searchRecord}
      />
    </div>
  );
}
