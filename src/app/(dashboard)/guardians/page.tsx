import { Phone, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatePanel } from "@/components/feedback/states";
import { ActionForm } from "@/components/phase-two/action-form";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { ListFilters } from "@/components/phase-two/list-filters";
import { Pagination } from "@/components/phase-two/pagination";
import { Field, Select, inputClassName } from "@/components/phase-two/form-controls";
import { getGuardians } from "@/features/phase-two/data";
import { parseListQuery } from "@/features/phase-two/schemas";
import {
  archiveGuardianAction,
  saveGuardianAction,
} from "@/features/phase-two/actions";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

export const metadata = { title: "أولياء الأمور" };

export default async function GuardiansPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = parseListQuery(raw);
  const [result, context] = await Promise.all([
    getGuardians(query),
    getAppContext(),
  ]);
  const canCreate = hasPermission(context, "guardians.create");
  const canUpdate = hasPermission(context, "guardians.update");
  const canArchive = hasPermission(context, "guardians.archive");
  const preserved = Object.fromEntries(
    Object.entries(raw)
      .filter(([, item]) => typeof item === "string")
      .map(([key, item]) => [key, String(item)]),
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow={`${result.total.toLocaleString("ar-SA")} سجل`}
        title="أولياء الأمور"
        description="بيانات اتصال محدودة، بلا حسابات دخول أو هويات وطنية أو بيانات مالية."
      />
      {canCreate ? (
        <Card>
          <CardHeader>
            <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--primary)]">
              <Plus aria-hidden="true" className="size-5" />
              إضافة ولي أمر
            </h2>
          </CardHeader>
          <CardContent>
            <ActionForm
              action={saveGuardianAction.bind(null, null)}
              className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
            >
              <Field label="الاسم الكامل"><input className={inputClassName} name="full_name" required /></Field>
              <Field label="رقم الجوال"><input className={inputClassName} name="phone" dir="ltr" placeholder="+9665…" required /></Field>
              <Field label="رقم بديل"><input className={inputClassName} name="alternate_phone" dir="ltr" /></Field>
              <Field label="البريد الإلكتروني"><input className={inputClassName} name="email" type="email" dir="ltr" /></Field>
              <Field label="المهنة"><input className={inputClassName} name="occupation" /></Field>
              <input type="hidden" name="status" value="active" />
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
      <ListFilters kind="guardians" defaults={query} />
      {result.items.length === 0 ? (
        <StatePanel title="لا توجد نتائج" description="لا يوجد ولي أمر مطابق للبحث والفلاتر الحالية." />
      ) : (
        <section className="grid gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {result.items.map((guardian) => (
              <Card key={guardian.id}>
                <CardContent className="pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"><Users aria-hidden="true" className="size-6" /></span>
                      <div><h2 className="font-bold">{guardian.full_name}</h2><p className="mt-1 flex items-center gap-1 text-sm text-[var(--ink-muted)]"><Phone aria-hidden="true" className="size-3.5" /><span dir="ltr">{guardian.phone}</span></p></div>
                    </div>
                    <Badge variant={guardian.status === "active" ? "success" : "warning"}>{guardian.status === "active" ? "نشط" : guardian.status === "inactive" ? "غير نشط" : "مؤرشف"}</Badge>
                  </div>
                  <dl className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-sm">
                    <div><dt className="text-[var(--ink-muted)]">البريد</dt><dd className="mt-1 truncate" dir="ltr">{guardian.email ?? "—"}</dd></div>
                    <div><dt className="text-[var(--ink-muted)]">المهنة</dt><dd className="mt-1">{guardian.occupation ?? "—"}</dd></div>
                    <div className="col-span-2"><dt className="text-[var(--ink-muted)]">الطلاب المرتبطون</dt><dd className="mt-1 font-semibold">{guardian.students.length ? guardian.students.join("، ") : "لا يوجد"}</dd></div>
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                    {canUpdate ? (
                      <details className="w-full">
                        <summary className="cursor-pointer text-sm font-semibold text-[var(--interactive)]">تعديل البيانات</summary>
                        <ActionForm action={saveGuardianAction.bind(null, guardian.id)} className="mt-4 grid gap-3 sm:grid-cols-2">
                          <Field label="الاسم"><input className={inputClassName} name="full_name" defaultValue={guardian.full_name} required /></Field>
                          <Field label="الجوال"><input className={inputClassName} name="phone" defaultValue={guardian.phone} dir="ltr" required /></Field>
                          <Field label="رقم بديل"><input className={inputClassName} name="alternate_phone" dir="ltr" /></Field>
                          <Field label="البريد"><input className={inputClassName} name="email" defaultValue={guardian.email ?? ""} dir="ltr" /></Field>
                          <Field label="المهنة"><input className={inputClassName} name="occupation" defaultValue={guardian.occupation ?? ""} /></Field>
                          <Field label="الحالة"><Select name="status" defaultValue={guardian.status}><option value="active">نشط</option><option value="inactive">غير نشط</option></Select></Field>
                        </ActionForm>
                      </details>
                    ) : null}
                    {canArchive && guardian.status !== "archived" ? <ConfirmArchive id={guardian.id} action={archiveGuardianAction} /> : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Pagination page={query.page} pageCount={result.pageCount} total={result.total} pathname="/guardians" searchParams={preserved} />
        </section>
      )}
    </div>
  );
}
