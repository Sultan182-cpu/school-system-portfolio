import Link from "next/link";
import { CalendarCheck2, ChevronLeft, Search, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field, Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { saveAttendanceSettingsAction } from "@/features/phase-three-c/actions";
import { getAttendanceOptions, getAttendanceRegisters } from "@/features/phase-three-c/data";
import { attendanceQuerySchema } from "@/features/phase-three-c/schemas";
import { attendanceStatusLabels, registerStatusLabels, type RegisterStatus } from "@/features/phase-three-c/types";

const badgeVariants: Record<RegisterStatus, "neutral" | "warning" | "success" | "primary"> = {
  draft: "neutral",
  submitted: "warning",
  approved: "success",
  locked: "primary",
};

export default async function StaffAttendancePage({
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
    Object.entries(raw).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []),
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="المرحلة 3C"
        title="حضور المعلمين والموظفين"
        description={`سجل يومي واحد للمدرسة وفق توقيت ${options.settings.timezone}. فتح الصفحة لا ينشئ سجلًا.`}
        actions={<Button asChild variant="outline"><Link href="/attendance/staff/excuses">أعذار الموظفين</Link></Button>}
      />

      <form method="get" className="surface-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="relative sm:col-span-2">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <span className="sr-only">بحث</span>
          <Input name="q" defaultValue={query.q} placeholder="بحث بالتاريخ" className="ps-9" />
        </label>
        <Input type="date" name="date" defaultValue={date} max={options.today} aria-label="تاريخ الحضور" />
        <Select name="staffType" defaultValue={query.staffType ?? ""} aria-label="نوع الموظف">
          <option value="">كل الأنواع</option>
          <option value="teacher">معلم</option>
          <option value="administrator">إداري</option>
          <option value="counselor">مرشد</option>
          <option value="safety_officer">مسؤول سلامة</option>
          <option value="assets_officer">مسؤول عهد</option>
          <option value="support">مساند</option>
          <option value="other">أخرى</option>
        </Select>
        <Select name="entryStatus" defaultValue={query.entryStatus ?? ""} aria-label="حالة الحضور">
          <option value="">كل حالات الحضور</option>
          {Object.entries(attendanceStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select name="status" defaultValue={query.status ?? ""} aria-label="حالة السجل">
          <option value="">كل حالات السجل</option>
          {Object.entries(registerStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Button type="submit" variant="interactive">تطبيق</Button>
      </form>

      <section className="surface-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div>
          <h2 className="font-bold text-[var(--primary)]">سجل يوم {date}</h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">سيُحسب الموظفون المتوقعون خادميًا عند الحفظ.</p>
        </div>
        {options.canCreate ? (
          <Button asChild><Link href={`/attendance/staff/${date}`}><UserCheck className="size-4" />إنشاء أو فتح السجل</Link></Button>
        ) : null}
      </section>

      {options.canManageSettings ? (
        <details className="surface-card p-4 sm:p-5">
          <summary className="cursor-pointer font-bold text-[var(--primary)]">إعدادات حضور الموظفين</summary>
          <ActionForm action={saveAttendanceSettingsAction} submitLabel="حفظ الإعدادات" className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="المنطقة الزمنية"><Input name="timezone" defaultValue={String(options.settings.timezone)} required /></Field>
            <Field label="بداية الدوام"><Input type="time" name="workday_start_time" defaultValue={String(options.settings.workday_start_time).slice(0, 5)} required /></Field>
            <Field label="يُعد متأخرًا بعد"><Input type="time" name="late_after_time" defaultValue={String(options.settings.late_after_time).slice(0, 5)} required /></Field>
            <Field label="نهاية الإدخال"><Input type="time" name="entry_end_time" defaultValue={String(options.settings.entry_end_time).slice(0, 5)} required /></Field>
            <Field label="حد الرجوع بالأيام"><Input type="number" name="admin_backdate_limit_days" min={0} max={365} defaultValue={Number(options.settings.admin_backdate_limit_days)} required /></Field>
            <Field label="القفل المقترح بعد أيام" hint="إعداد فقط؛ القفل يدوي في هذه المرحلة."><Input type="number" name="auto_lock_after_days" min={0} max={365} defaultValue={Number(options.settings.auto_lock_after_days)} required /></Field>
            <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-semibold">نهاية الأسبوع</legend><div className="flex flex-wrap gap-3">
              {[["5", "الجمعة"], ["6", "السبت"], ["0", "الأحد"]].map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 text-sm"><input type="checkbox" name="weekend_days" value={value} defaultChecked={(options.settings.weekend_days as number[]).includes(Number(value))} />{label}</label>
              ))}
            </div></fieldset>
          </ActionForm>
        </details>
      ) : null}

      {result.items.length ? (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border bg-white lg:block">
            <table className="w-full min-w-[860px] text-sm"><thead className="bg-[var(--surface-soft)] text-[var(--ink-muted)]"><tr>
              {["التاريخ", "الحالة", "الإجمالي", "حاضر", "غائب", "متأخر", "انصراف", "الإجراء"].map((label) => <th key={label} className="px-4 py-3 text-start font-semibold">{label}</th>)}
            </tr></thead><tbody className="divide-y">
              {result.items.map((item) => <tr key={item.id}>
                <td className="px-4 py-4"><strong>{item.attendance_date}</strong><small className="block text-[var(--ink-muted)]">الإصدار {item.version}</small></td>
                <td className="px-4 py-4"><Badge variant={badgeVariants[item.status as RegisterStatus]}>{registerStatusLabels[item.status as RegisterStatus]}</Badge></td>
                <td className="px-4 py-4">{item.total}</td><td className="px-4 py-4">{item.counts.present}</td><td className="px-4 py-4">{item.counts.absent}</td><td className="px-4 py-4">{item.counts.late}</td><td className="px-4 py-4">{item.counts.early_leave}</td>
                <td className="px-4 py-4"><Button asChild size="sm" variant="outline"><Link href={`/attendance/staff/${item.attendance_date}`}>فتح <ChevronLeft className="size-4" /></Link></Button></td>
              </tr>)}
            </tbody></table>
          </div>
          <div className="grid gap-3 lg:hidden">{result.items.map((item) => <Card key={item.id}><CardContent className="grid gap-4 pt-5">
            <div className="flex items-start justify-between gap-3"><div><strong>{item.attendance_date}</strong><p className="mt-1 text-sm text-[var(--ink-muted)]">{item.total} موظفًا</p></div><Badge variant={badgeVariants[item.status as RegisterStatus]}>{registerStatusLabels[item.status as RegisterStatus]}</Badge></div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs"><span>حاضر<br /><b>{item.counts.present}</b></span><span>غائب<br /><b>{item.counts.absent}</b></span><span>متأخر<br /><b>{item.counts.late}</b></span><span>انصراف<br /><b>{item.counts.early_leave}</b></span></div>
            <Button asChild variant="outline"><Link href={`/attendance/staff/${item.attendance_date}`}>فتح السجل</Link></Button>
          </CardContent></Card>)}</div>
          <Pagination page={query.page} pageCount={result.pageCount} total={result.total} pathname="/attendance/staff" searchParams={searchRecord} />
        </>
      ) : (
        <section className="surface-card grid min-h-56 place-items-center p-8 text-center"><div><CalendarCheck2 className="mx-auto size-10 text-[var(--ink-muted)]" /><h2 className="mt-3 font-bold">لا توجد سجلات مطابقة</h2><p className="mt-2 text-sm text-[var(--ink-muted)]">عدم وجود سجل لا يعني أن الموظفين حاضرون.</p></div></section>
      )}
    </div>
  );
}
