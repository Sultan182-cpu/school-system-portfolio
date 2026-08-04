import { Archive, BookOpen, CalendarDays, Layers3, School } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/phase-two/action-form";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { Field, Select, inputClassName } from "@/components/phase-two/form-controls";
import { getAcademicData } from "@/features/phase-two/data";
import {
  archiveAcademicAction,
  saveAcademicAction,
} from "@/features/phase-two/actions";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import type { LucideIcon } from "lucide-react";

export const metadata = { title: "الهيكل الأكاديمي" };

type Row = Record<string, unknown>;

function value(row: Row, key: string) {
  return String(row[key] ?? "");
}

function EmptyMini({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed p-5 text-center text-sm text-[var(--ink-muted)]">
      {text}
    </div>
  );
}

function EditPanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm font-semibold text-[var(--interactive)]">
        {title}
      </summary>
      <div className="mt-4 border-t pt-4">{children}</div>
    </details>
  );
}

function Actions({
  id,
  kind,
  canArchive,
}: {
  id: string;
  kind: string;
  canArchive: boolean;
}) {
  return canArchive ? (
    <ConfirmArchive
      id={id}
      kind={kind}
      action={archiveAcademicAction}
      label="أرشفة"
    />
  ) : null;
}

export default async function AcademicPage() {
  const [data, context] = await Promise.all([
    getAcademicData(),
    getAppContext(),
  ]);
  const canCreate = hasPermission(context, "academic_structure.create");
  const canUpdate = hasPermission(context, "academic_structure.update");
  const canArchive = hasPermission(context, "academic_structure.archive");

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="المرحلة الثانية"
        title="الهيكل الأكاديمي"
        description="أكمل الإعداد بالتسلسل: السنة، الفصول الدراسية، المرحلة، الصف، ثم الفصل المدرسي."
      />

      <ol className="grid gap-3 sm:grid-cols-5" aria-label="تسلسل الإعداد">
        {([
          ["١", "السنة", CalendarDays],
          ["٢", "الفصول الدراسية", BookOpen],
          ["٣", "المرحلة", Layers3],
          ["٤", "الصف", School],
          ["٥", "الفصل المدرسي", Archive],
        ] as Array<[string, string, LucideIcon]>).map(([number, label, Icon]) => (
          <li key={String(label)} className="surface-card flex items-center gap-3 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-sm font-bold text-white">
              {String(number)}
            </span>
            <Icon aria-hidden="true" className="size-5 text-[var(--interactive)]" />
            <span className="text-sm font-semibold">{String(label)}</span>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[var(--primary)]">السنوات الدراسية</h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">سنة حالية واحدة فقط لكل مدرسة.</p>
            </div>
            <Badge variant="info">{data.years.length.toLocaleString("ar-SA")}</Badge>
          </CardHeader>
          <CardContent className="grid gap-4">
            {canCreate ? (
              <EditPanel title="إضافة سنة دراسية">
                <ActionForm action={saveAcademicAction} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="kind" value="year" />
                  <Field label="اسم السنة"><input className={inputClassName} name="name" required /></Field>
                  <Field label="الحالة"><Select name="status" defaultValue="planned"><option value="planned">مخططة</option><option value="active">نشطة</option><option value="completed">مكتملة</option></Select></Field>
                  <Field label="تاريخ البداية"><input className={inputClassName} type="date" name="start_date" required /></Field>
                  <Field label="تاريخ النهاية"><input className={inputClassName} type="date" name="end_date" required /></Field>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="is_current" value="true" /> السنة الحالية</label>
                </ActionForm>
              </EditPanel>
            ) : null}
            {data.years.length === 0 ? <EmptyMini text="ابدأ بإنشاء السنة الدراسية." /> : data.years.map((row) => (
              <article key={value(row, "id")} className="rounded-xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{value(row, "name")}</h3>
                    <p className="mt-1 text-sm text-[var(--ink-muted)]">{value(row, "start_date")} — {value(row, "end_date")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {row.is_current ? <Badge variant="success">الحالية</Badge> : null}
                    <Actions id={value(row, "id")} kind="year" canArchive={canArchive} />
                  </div>
                </div>
                {canUpdate ? (
                  <EditPanel title="تعديل السنة">
                    <ActionForm action={saveAcademicAction} className="grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="kind" value="year" />
                      <input type="hidden" name="id" value={value(row, "id")} />
                      <Field label="الاسم"><input className={inputClassName} name="name" defaultValue={value(row, "name")} required /></Field>
                      <Field label="الحالة"><Select name="status" defaultValue={value(row, "status")}><option value="planned">مخططة</option><option value="active">نشطة</option><option value="completed">مكتملة</option></Select></Field>
                      <Field label="البداية"><input className={inputClassName} type="date" name="start_date" defaultValue={value(row, "start_date")} required /></Field>
                      <Field label="النهاية"><input className={inputClassName} type="date" name="end_date" defaultValue={value(row, "end_date")} required /></Field>
                      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="is_current" value="true" defaultChecked={Boolean(row.is_current)} /> الحالية</label>
                    </ActionForm>
                  </EditPanel>
                ) : null}
              </article>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-xl font-bold text-[var(--primary)]">الفصول الدراسية</h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">يجب أن تقع التواريخ داخل السنة دون تداخل.</p>
          </CardHeader>
          <CardContent className="grid gap-4">
            {data.years.length === 0 ? <EmptyMini text="أنشئ سنة دراسية قبل إضافة فصل دراسي." /> : canCreate ? (
              <EditPanel title="إضافة فصل دراسي">
                <ActionForm action={saveAcademicAction} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="kind" value="term" />
                  <Field label="السنة"><Select name="academic_year_id" required>{data.years.map((row) => <option key={value(row, "id")} value={value(row, "id")}>{value(row, "name")}</option>)}</Select></Field>
                  <Field label="الاسم"><input className={inputClassName} name="name" required /></Field>
                  <Field label="الترتيب"><input className={inputClassName} type="number" name="sequence" min={1} max={12} defaultValue={1} required /></Field>
                  <Field label="الحالة"><Select name="status" defaultValue="planned"><option value="planned">مخطط</option><option value="active">نشط</option><option value="completed">مكتمل</option></Select></Field>
                  <Field label="البداية"><input className={inputClassName} type="date" name="start_date" required /></Field>
                  <Field label="النهاية"><input className={inputClassName} type="date" name="end_date" required /></Field>
                </ActionForm>
              </EditPanel>
            ) : null}
            {data.terms.length === 0 ? <EmptyMini text="لا توجد فصول دراسية بعد." /> : data.terms.map((row) => (
              <article key={value(row, "id")} className="rounded-xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><h3 className="font-bold">{value(row, "name")}</h3><p className="mt-1 text-sm text-[var(--ink-muted)]">{value(row, "start_date")} — {value(row, "end_date")}</p></div>
                  <Actions id={value(row, "id")} kind="term" canArchive={canArchive} />
                </div>
                {canUpdate ? <EditPanel title="تعديل الفصل"><ActionForm action={saveAcademicAction} className="grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="kind" value="term" /><input type="hidden" name="id" value={value(row, "id")} />
                  <Field label="السنة"><Select name="academic_year_id" defaultValue={value(row, "academic_year_id")}>{data.years.map((item) => <option key={value(item, "id")} value={value(item, "id")}>{value(item, "name")}</option>)}</Select></Field>
                  <Field label="الاسم"><input className={inputClassName} name="name" defaultValue={value(row, "name")} required /></Field>
                  <Field label="الترتيب"><input className={inputClassName} type="number" name="sequence" defaultValue={value(row, "sequence")} min={1} max={12} required /></Field>
                  <Field label="الحالة"><Select name="status" defaultValue={value(row, "status")}><option value="planned">مخطط</option><option value="active">نشط</option><option value="completed">مكتمل</option></Select></Field>
                  <Field label="البداية"><input className={inputClassName} type="date" name="start_date" defaultValue={value(row, "start_date")} required /></Field>
                  <Field label="النهاية"><input className={inputClassName} type="date" name="end_date" defaultValue={value(row, "end_date")} required /></Field>
                </ActionForm></EditPanel> : null}
              </article>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">المراحل الدراسية</h2></CardHeader>
          <CardContent className="grid gap-4">
            {canCreate ? <EditPanel title="إضافة مرحلة"><ActionForm action={saveAcademicAction} className="grid gap-3 sm:grid-cols-3">
              <input type="hidden" name="kind" value="stage" /><input type="hidden" name="is_active" value="true" />
              <Field label="الاسم"><input className={inputClassName} name="name" required /></Field>
              <Field label="الرمز"><input className={inputClassName} name="code" dir="ltr" required /></Field>
              <Field label="الترتيب"><input className={inputClassName} type="number" name="sequence" min={1} max={20} required /></Field>
            </ActionForm></EditPanel> : null}
            {data.stages.length === 0 ? <EmptyMini text="أنشئ المرحلة قبل الصفوف." /> : data.stages.map((row) => (
              <article key={value(row, "id")} className="rounded-xl border p-4">
                <div className="flex items-center justify-between gap-3"><div><h3 className="font-bold">{value(row, "name")}</h3><p className="text-sm text-[var(--ink-muted)]">{value(row, "code")}</p></div><Actions id={value(row, "id")} kind="stage" canArchive={canArchive} /></div>
                {canUpdate ? <EditPanel title="تعديل المرحلة"><ActionForm action={saveAcademicAction} className="grid gap-3 sm:grid-cols-3">
                  <input type="hidden" name="kind" value="stage" /><input type="hidden" name="id" value={value(row, "id")} /><input type="hidden" name="is_active" value="true" />
                  <Field label="الاسم"><input className={inputClassName} name="name" defaultValue={value(row, "name")} required /></Field>
                  <Field label="الرمز"><input className={inputClassName} name="code" defaultValue={value(row, "code")} dir="ltr" required /></Field>
                  <Field label="الترتيب"><input className={inputClassName} type="number" name="sequence" defaultValue={value(row, "sequence")} required /></Field>
                </ActionForm></EditPanel> : null}
              </article>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">الصفوف</h2></CardHeader>
          <CardContent className="grid gap-4">
            {data.stages.length === 0 ? <EmptyMini text="أنشئ مرحلة دراسية قبل إضافة الصف." /> : canCreate ? <EditPanel title="إضافة صف"><ActionForm action={saveAcademicAction} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="kind" value="grade" /><input type="hidden" name="is_active" value="true" />
              <Field label="المرحلة"><Select name="education_stage_id">{data.stages.map((row) => <option key={value(row, "id")} value={value(row, "id")}>{value(row, "name")}</option>)}</Select></Field>
              <Field label="الاسم"><input className={inputClassName} name="name" required /></Field>
              <Field label="الرمز"><input className={inputClassName} name="code" dir="ltr" required /></Field>
              <Field label="الترتيب"><input className={inputClassName} type="number" name="sequence" min={1} max={20} required /></Field>
            </ActionForm></EditPanel> : null}
            {data.grades.length === 0 ? <EmptyMini text="لا توجد صفوف بعد." /> : data.grades.map((row) => {
              const stage = data.stages.find((item) => value(item, "id") === value(row, "education_stage_id"));
              return <article key={value(row, "id")} className="rounded-xl border p-4">
                <div className="flex items-center justify-between gap-3"><div><h3 className="font-bold">{value(row, "name")}</h3><p className="text-sm text-[var(--ink-muted)]">{stage ? value(stage, "name") : "—"} · {value(row, "code")}</p></div><Actions id={value(row, "id")} kind="grade" canArchive={canArchive} /></div>
                {canUpdate ? <EditPanel title="تعديل الصف"><ActionForm action={saveAcademicAction} className="grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="kind" value="grade" /><input type="hidden" name="id" value={value(row, "id")} /><input type="hidden" name="is_active" value="true" />
                  <Field label="المرحلة"><Select name="education_stage_id" defaultValue={value(row, "education_stage_id")}>{data.stages.map((item) => <option key={value(item, "id")} value={value(item, "id")}>{value(item, "name")}</option>)}</Select></Field>
                  <Field label="الاسم"><input className={inputClassName} name="name" defaultValue={value(row, "name")} required /></Field>
                  <Field label="الرمز"><input className={inputClassName} name="code" defaultValue={value(row, "code")} dir="ltr" required /></Field>
                  <Field label="الترتيب"><input className={inputClassName} type="number" name="sequence" defaultValue={value(row, "sequence")} required /></Field>
                </ActionForm></EditPanel> : null}
              </article>;
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">الفصول المدرسية</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">السعة تطبق داخل العملية الذرية لتسجيل الطالب.</p></CardHeader>
        <CardContent className="grid gap-4">
          {data.years.length === 0 || data.grades.length === 0 ? <EmptyMini text="أكمل السنة والمرحلة والصف قبل إنشاء الفصل المدرسي." /> : canCreate ? <EditPanel title="إضافة فصل مدرسي"><ActionForm action={saveAcademicAction} className="grid gap-3 md:grid-cols-3">
            <input type="hidden" name="kind" value="classroom" />
            <Field label="السنة"><Select name="academic_year_id">{data.years.map((row) => <option key={value(row, "id")} value={value(row, "id")}>{value(row, "name")}</option>)}</Select></Field>
            <Field label="الصف"><Select name="grade_level_id">{data.grades.map((row) => <option key={value(row, "id")} value={value(row, "id")}>{value(row, "name")}</option>)}</Select></Field>
            <Field label="الاسم"><input className={inputClassName} name="name" required /></Field>
            <Field label="الرمز"><input className={inputClassName} name="code" dir="ltr" required /></Field>
            <Field label="السعة"><input className={inputClassName} type="number" name="capacity" min={1} max={80} defaultValue={25} required /></Field>
            <Field label="الحالة"><Select name="status"><option value="active">نشط</option><option value="inactive">غير نشط</option></Select></Field>
          </ActionForm></EditPanel> : null}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.classrooms.map((row) => {
              const grade = data.grades.find((item) => value(item, "id") === value(row, "grade_level_id"));
              return <article key={value(row, "id")} className="rounded-xl border p-4">
                <div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">فصل {value(row, "name")}</h3><p className="mt-1 text-sm text-[var(--ink-muted)]">{grade ? value(grade, "name") : "—"} · {value(row, "code")} · السعة {Number(row.capacity).toLocaleString("ar-SA")}</p></div><Actions id={value(row, "id")} kind="classroom" canArchive={canArchive} /></div>
                {canUpdate ? <EditPanel title="تعديل الفصل"><ActionForm action={saveAcademicAction} className="grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="kind" value="classroom" /><input type="hidden" name="id" value={value(row, "id")} />
                  <Field label="السنة"><Select name="academic_year_id" defaultValue={value(row, "academic_year_id")}>{data.years.map((item) => <option key={value(item, "id")} value={value(item, "id")}>{value(item, "name")}</option>)}</Select></Field>
                  <Field label="الصف"><Select name="grade_level_id" defaultValue={value(row, "grade_level_id")}>{data.grades.map((item) => <option key={value(item, "id")} value={value(item, "id")}>{value(item, "name")}</option>)}</Select></Field>
                  <Field label="الاسم"><input className={inputClassName} name="name" defaultValue={value(row, "name")} required /></Field>
                  <Field label="الرمز"><input className={inputClassName} name="code" defaultValue={value(row, "code")} required /></Field>
                  <Field label="السعة"><input className={inputClassName} type="number" name="capacity" defaultValue={value(row, "capacity")} required /></Field>
                  <Field label="الحالة"><Select name="status" defaultValue={value(row, "status")}><option value="active">نشط</option><option value="inactive">غير نشط</option></Select></Field>
                </ActionForm></EditPanel> : null}
              </article>;
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
