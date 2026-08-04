import Link from "next/link";
import { Plus, UserRoundCog } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatePanel } from "@/components/feedback/states";
import { ListFilters } from "@/components/phase-two/list-filters";
import { Pagination } from "@/components/phase-two/pagination";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { getStaff } from "@/features/phase-two/data";
import { parseListQuery } from "@/features/phase-two/schemas";
import { archiveStaffAction } from "@/features/phase-two/actions";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

export const metadata = { title: "المعلمون والموظفون" };

const typeLabels: Record<string, string> = {
  teacher: "معلم/ـة",
  administrator: "إداري/ـة",
  counselor: "مرشد/ـة",
  safety_officer: "مسؤول سلامة",
  assets_officer: "مسؤول عهد",
  support: "دعم",
  other: "أخرى",
};
const statusLabels: Record<string, string> = {
  active: "نشط",
  on_leave: "في إجازة",
  inactive: "غير نشط",
  terminated: "منتهية خدمته",
  archived: "مؤرشف",
};

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = parseListQuery(raw);
  const [result, context] = await Promise.all([getStaff(query), getAppContext()]);
  const canCreate = hasPermission(context, "staff.create");
  const canArchive = hasPermission(context, "staff.archive");
  const preserved = Object.fromEntries(
    Object.entries(raw)
      .filter(([, item]) => typeof item === "string")
      .map(([key, item]) => [key, String(item)]),
  );
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow={`${result.total.toLocaleString("ar-SA")} موظف`}
        title="المعلمون والموظفون"
        description="سجل موحد للكادر التعليمي والإداري دون إنشاء حسابات دخول تلقائية."
        actions={canCreate ? <Button asChild><Link href="/staff/new"><Plus aria-hidden="true" className="size-4" />إضافة موظف</Link></Button> : null}
      />
      <ListFilters kind="staff" defaults={query} />
      {result.items.length === 0 ? (
        <StatePanel
          title="لا توجد نتائج"
          description="لا يوجد موظف مطابق للبحث والفلاتر الحالية."
          {...(canCreate
            ? { action: { href: "/staff/new", label: "إضافة موظف" } }
            : {})}
        />
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-[var(--surface-muted)] text-[var(--ink-muted)]"><tr>{["الاسم", "الرقم", "النوع", "المسمى", "التخصص", "التواصل", "الحالة", "الحساب", "الإجراءات"].map((head) => <th key={head} className="px-4 py-3 text-start">{head}</th>)}</tr></thead>
              <tbody className="divide-y">{result.items.map((item) => <tr key={item.id} className="hover:bg-[var(--surface-soft)]">
                <td className="px-4 py-4"><Link className="font-bold text-[var(--primary)] hover:underline" href={`/staff/${item.id}`}>{item.full_name}</Link></td>
                <td className="px-4 py-4 font-mono text-xs">{item.employee_number}</td>
                <td className="px-4 py-4">{typeLabels[item.staff_type] ?? item.staff_type}</td>
                <td className="px-4 py-4">{item.job_title}</td>
                <td className="px-4 py-4">{item.specialization ?? "—"}</td>
                <td className="px-4 py-4"><span dir="ltr">{item.phone ?? "—"}</span></td>
                <td className="px-4 py-4"><Badge variant={item.status === "active" ? "success" : "warning"}>{statusLabels[item.status] ?? item.status}</Badge></td>
                <td className="px-4 py-4">{item.profile_id ? <Badge variant="info">مرتبط</Badge> : <Badge>غير مرتبط</Badge>}</td>
                <td className="px-4 py-4">{canArchive && item.status !== "archived" ? <ConfirmArchive id={item.id} action={archiveStaffAction} /> : null}</td>
              </tr>)}</tbody>
            </table>
          </div>
          <div className="grid gap-3 p-4 md:hidden">{result.items.map((item) => <article key={item.id} className="rounded-xl border p-4">
            <div className="flex items-start justify-between gap-3"><Link href={`/staff/${item.id}`} className="flex min-w-0 items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"><UserRoundCog aria-hidden="true" className="size-5" /></span><span><strong className="block truncate">{item.full_name}</strong><small className="text-[var(--ink-muted)]">{item.employee_number}</small></span></Link><Badge variant={item.status === "active" ? "success" : "warning"}>{statusLabels[item.status] ?? item.status}</Badge></div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[var(--ink-muted)]">النوع</dt><dd className="font-semibold">{typeLabels[item.staff_type]}</dd></div><div><dt className="text-[var(--ink-muted)]">المسمى</dt><dd className="font-semibold">{item.job_title}</dd></div></dl>
          </article>)}</div>
          <div className="border-t p-4"><Pagination page={query.page} pageCount={result.pageCount} total={result.total} pathname="/staff" searchParams={preserved} /></div>
        </section>
      )}
    </div>
  );
}
