import Link from "next/link";
import {
  CalendarCheck2,
  ChevronLeft,
  ClipboardPlus,
  Search,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field } from "@/components/phase-two/form-controls";
import {
  getAttendanceOptions,
  getAttendanceRegisters,
} from "@/features/phase-three-b/data";
import { attendanceQuerySchema } from "@/features/phase-three-b/schemas";
import {
  registerStatusLabels,
  type RegisterStatus,
} from "@/features/phase-three-b/types";
import { saveAttendanceSettingsAction } from "@/features/phase-three-b/actions";

function badgeVariant(status: RegisterStatus) {
  return {
    draft: "neutral",
    submitted: "warning",
    approved: "success",
    locked: "primary",
  }[status] as "neutral" | "warning" | "success" | "primary";
}

export default async function StudentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = attendanceQuerySchema.parse(raw);
  const [options, result] = await Promise.all([
    getAttendanceOptions(),
    getAttendanceRegisters(query),
  ]);
  const date = query.date ?? options.today;
  const searchRecord = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) =>
      typeof value === "string" ? [[key, value]] : [],
    ),
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="المرحلة 3B"
        title="حضور الطلاب"
        description={`دفاتر الفصول ودورة الاعتماد حسب توقيت ${options.settings.timezone}. لا يُنشأ سجل بمجرد فتح الصفحة.`}
        actions={
          <Button asChild variant="outline">
            <Link href="/attendance/excuses">إدارة الأعذار</Link>
          </Button>
        }
      />

      <form method="get" className="surface-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <label className="relative sm:col-span-2">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <span className="sr-only">بحث الفصل</span>
          <Input name="q" defaultValue={query.q} placeholder="اسم الفصل أو رمزه" className="ps-9" />
        </label>
        <Input type="date" name="date" defaultValue={date} max={options.today} aria-label="تاريخ الحضور" />
        <Select name="year" defaultValue={query.year ?? ""} aria-label="السنة">
          <option value="">كل السنوات</option>
          {options.years.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </Select>
        <Select name="stage" defaultValue={query.stage ?? ""} aria-label="المرحلة">
          <option value="">كل المراحل</option>
          {options.stages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </Select>
        <Select name="grade" defaultValue={query.grade ?? ""} aria-label="الصف">
          <option value="">كل الصفوف</option>
          {options.grades.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </Select>
        <Select name="classroom" defaultValue={query.classroom ?? ""} aria-label="الفصل">
          <option value="">كل الفصول</option>
          {options.classrooms.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.code}</option>)}
        </Select>
        <Select name="status" defaultValue={query.status ?? ""} aria-label="الحالة">
          <option value="">كل الحالات</option>
          {Object.entries(registerStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Button type="submit" variant="interactive">تطبيق</Button>
      </form>

      <section className="surface-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-[var(--primary)]">فتح دفتر فصل</h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              اختيار الفصل يفتح الدفتر؛ الإنشاء لا يحدث إلا عند حفظ المسودة.
            </p>
          </div>
          <Badge variant="info">{date}</Badge>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {options.classrooms.map((classroom) => (
            <Button key={classroom.id} asChild variant="outline" className="justify-between">
              <Link href={`/attendance/students/${date}/${classroom.id}`}>
                <span>{classroom.name} — {classroom.code}</span>
                <ClipboardPlus className="size-4" />
              </Link>
            </Button>
          ))}
        </div>
      </section>

      {options.canManageSettings ? (
        <details className="surface-card p-4 sm:p-5">
          <summary className="cursor-pointer font-bold text-[var(--primary)]">
            إعدادات حضور الطلاب
          </summary>
          <ActionForm
            action={saveAttendanceSettingsAction}
            submitLabel="حفظ الإعدادات"
            className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <Field label="المنطقة الزمنية">
              <Input name="timezone" defaultValue={String(options.settings.timezone)} required />
            </Field>
            <Field label="بداية الإدخال">
              <Input type="time" name="entry_starts_at" defaultValue={String(options.settings.entry_starts_at ?? "06:30").slice(0, 5)} required />
            </Field>
            <Field label="نهاية الإدخال">
              <Input type="time" name="entry_ends_at" defaultValue={String(options.settings.entry_ends_at ?? "09:00").slice(0, 5)} required />
            </Field>
            <Field label="حد رجوع الإداري بالأيام">
              <Input type="number" name="admin_backdate_limit_days" min={0} max={365} defaultValue={Number(options.settings.admin_backdate_limit_days)} required />
            </Field>
            <Field label="القفل المقترح بعد أيام" hint="إعداد فقط؛ القفل يدوي ولا توجد مهمة آلية.">
              <Input type="number" name="auto_lock_after_days" min={0} max={365} defaultValue={Number(options.settings.auto_lock_after_days)} required />
            </Field>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" name="teacher_same_day_only" value="true" defaultChecked={Boolean(options.settings.teacher_same_day_only)} />
              تسجيل المعلم في اليوم نفسه فقط
            </label>
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-semibold">أيام نهاية الأسبوع</legend>
              <div className="flex flex-wrap gap-3">
                {[["5", "الجمعة"], ["6", "السبت"], ["0", "الأحد"]].map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="weekend_days" value={value} defaultChecked={(options.settings.weekend_days as number[]).includes(Number(value))} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </ActionForm>
        </details>
      ) : null}

      {result.items.length ? (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border bg-white lg:block">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-[var(--surface-soft)] text-[var(--ink-muted)]">
                <tr>
                  {["التاريخ والفصل", "المرحلة والصف", "الحالة", "حاضر", "غائب", "متأخر", "انصراف", "الإجراء"].map((label) => (
                    <th key={label} className="px-4 py-3 text-start font-semibold">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-4"><strong>{item.attendance_date}</strong><small className="mt-1 block text-[var(--ink-muted)]">{item.classroomName} — {item.classroomCode}</small></td>
                    <td className="px-4 py-4">{item.stageName}<small className="mt-1 block text-[var(--ink-muted)]">{item.gradeName}</small></td>
                    <td className="px-4 py-4"><Badge variant={badgeVariant(item.status as RegisterStatus)}>{registerStatusLabels[item.status as RegisterStatus]}</Badge></td>
                    <td className="px-4 py-4">{item.counts.present}</td>
                    <td className="px-4 py-4">{item.counts.absent}</td>
                    <td className="px-4 py-4">{item.counts.late}</td>
                    <td className="px-4 py-4">{item.counts.early_leave}</td>
                    <td className="px-4 py-4"><Button asChild size="sm" variant="outline"><Link href={`/attendance/students/${item.attendance_date}/${item.classroom_id}`}>فتح <ChevronLeft className="size-4" /></Link></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 lg:hidden">
            {result.items.map((item) => (
              <Card key={item.id}>
                <CardContent className="grid gap-4 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div><strong>{item.classroomName} — {item.classroomCode}</strong><p className="mt-1 text-sm text-[var(--ink-muted)]">{item.attendance_date} · {item.gradeName}</p></div>
                    <Badge variant={badgeVariant(item.status as RegisterStatus)}>{registerStatusLabels[item.status as RegisterStatus]}</Badge>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <span>حاضر<br /><b>{item.counts.present}</b></span>
                    <span>غائب<br /><b>{item.counts.absent}</b></span>
                    <span>متأخر<br /><b>{item.counts.late}</b></span>
                    <span>انصراف<br /><b>{item.counts.early_leave}</b></span>
                  </div>
                  <Button asChild variant="outline"><Link href={`/attendance/students/${item.attendance_date}/${item.classroom_id}`}>فتح الدفتر</Link></Button>
                </CardContent>
              </Card>
            ))}
          </div>
          <Pagination
            page={query.page}
            pageCount={result.pageCount}
            total={result.total}
            pathname="/attendance/students"
            searchParams={searchRecord}
          />
        </>
      ) : (
        <section className="surface-card grid min-h-56 place-items-center p-8 text-center">
          <div><CalendarCheck2 className="mx-auto size-10 text-[var(--ink-muted)]" /><h2 className="mt-3 font-bold">لا توجد دفاتر بهذه المرشحات</h2><p className="mt-2 text-sm text-[var(--ink-muted)]">افتح فصلًا أعلاه، ثم احفظ المسودة عند اكتمال الحالات.</p></div>
        </section>
      )}
    </div>
  );
}
