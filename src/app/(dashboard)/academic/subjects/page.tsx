import { BookOpenCheck, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ActionForm } from "@/components/phase-two/action-form";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { Field, Select, Textarea, inputClassName } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  archiveSubjectAction,
  saveSubjectAction,
} from "@/features/phase-three-a/actions";
import { getSubjects } from "@/features/phase-three-a/data";
import {
  parseQuery,
  subjectQuerySchema,
} from "@/features/phase-three-a/schemas";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

export const metadata = { title: "المواد الدراسية" };

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = parseQuery(subjectQuerySchema, raw);
  const [result, context] = await Promise.all([
    getSubjects(query),
    getAppContext(),
  ]);
  const canCreate = hasPermission(context, "subjects.create");
  const canUpdate = hasPermission(context, "subjects.update");
  const canArchive = hasPermission(context, "subjects.archive");
  const searchRecord = Object.fromEntries(
    Object.entries(raw)
      .filter(([, value]) => typeof value === "string")
      .map(([key, value]) => [key, String(value)]),
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="المرحلة 3A"
        title="المواد الدراسية"
        description="كتالوج مستقل لكل مدرسة، برموز فريدة وأرشفة تحفظ تاريخ التكليفات."
      />
      <form method="get" className="surface-card grid gap-4 p-4 sm:grid-cols-[1fr_180px_auto]">
        <label className="relative">
          <Search aria-hidden="true" className="absolute start-3 top-1/2 size-5 -translate-y-1/2 text-[var(--ink-muted)]" />
          <span className="sr-only">البحث في المواد</span>
          <Input name="q" type="search" maxLength={80} defaultValue={query.q} placeholder="اسم المادة أو الرمز" className="ps-10" />
        </label>
        <Select name="status" defaultValue={query.status}>
          <option value="">كل الحالات</option>
          <option value="active">نشطة</option>
          <option value="inactive">غير نشطة</option>
          <option value="archived">مؤرشفة</option>
        </Select>
        <Button type="submit" variant="interactive">تطبيق</Button>
      </form>

      {canCreate ? (
        <Card>
          <CardHeader>
            <h2 className="text-xl font-bold text-[var(--primary)]">إضافة مادة</h2>
          </CardHeader>
          <CardContent>
            <ActionForm action={saveSubjectAction} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Field label="اسم المادة"><input className={inputClassName} name="name" required maxLength={100} /></Field>
              <Field label="الرمز"><input className={inputClassName} name="code" required maxLength={24} dir="ltr" /></Field>
              <Field label="الحالة"><Select name="status" defaultValue="active"><option value="active">نشطة</option><option value="inactive">غير نشطة</option></Select></Field>
              <Field label="الوصف"><Textarea name="description" maxLength={500} /></Field>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {result.items.map((subject) => (
          <Card key={subject.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]"><BookOpenCheck aria-hidden="true" className="size-5" /></span>
                <div><h2 className="font-bold">{subject.name}</h2><p className="text-sm text-[var(--ink-muted)]" dir="ltr">{subject.code}</p></div>
              </div>
              <Badge variant={subject.status === "active" ? "success" : subject.status === "archived" ? "danger" : "warning"}>{subject.status === "active" ? "نشطة" : subject.status === "archived" ? "مؤرشفة" : "غير نشطة"}</Badge>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="min-h-12 text-sm leading-6 text-[var(--ink-muted)]">{subject.description || "لا يوجد وصف."}</p>
              {canUpdate && subject.status !== "archived" ? (
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-[var(--interactive)]">تعديل المادة</summary>
                  <div className="mt-4 border-t pt-4">
                    <ActionForm action={saveSubjectAction} className="grid gap-3">
                      <input type="hidden" name="id" value={subject.id} />
                      <Field label="الاسم"><input className={inputClassName} name="name" defaultValue={subject.name} required /></Field>
                      <Field label="الرمز"><input className={inputClassName} name="code" defaultValue={subject.code} required dir="ltr" /></Field>
                      <Field label="الحالة"><Select name="status" defaultValue={subject.status}><option value="active">نشطة</option><option value="inactive">غير نشطة</option></Select></Field>
                      <Field label="الوصف"><Textarea name="description" defaultValue={subject.description ?? ""} /></Field>
                    </ActionForm>
                  </div>
                </details>
              ) : null}
              {canArchive && subject.status !== "archived" ? <ConfirmArchive id={subject.id} action={archiveSubjectAction} /> : null}
            </CardContent>
          </Card>
        ))}
      </div>
      {result.items.length === 0 ? <div className="surface-card p-10 text-center text-[var(--ink-muted)]">لا توجد مواد مطابقة.</div> : null}
      <Pagination page={query.page} pageCount={result.pageCount} total={result.total} pathname="/academic/subjects" searchParams={searchRecord} />
    </div>
  );
}
