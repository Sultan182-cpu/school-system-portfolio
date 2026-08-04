import Link from "next/link";
import { Plus, UserRound } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatePanel } from "@/components/feedback/states";
import { ListFilters } from "@/components/phase-two/list-filters";
import { Pagination } from "@/components/phase-two/pagination";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { getFormOptions, getStudents } from "@/features/phase-two/data";
import { parseListQuery } from "@/features/phase-two/schemas";
import { archiveStudentAction } from "@/features/phase-two/actions";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

export const metadata = { title: "الطلاب" };

const statusLabel: Record<string, string> = {
  active: "نشط",
  transferred: "منقول",
  withdrawn: "منسحب",
  graduated: "خريج",
  suspended: "موقوف",
  archived: "مؤرشف",
};

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = parseListQuery(raw);
  const [result, options, context] = await Promise.all([
    getStudents(query),
    getFormOptions(),
    getAppContext(),
  ]);
  const canCreate = hasPermission(context, "students.create");
  const canArchive = hasPermission(context, "students.archive");
  const preserved = Object.fromEntries(
    Object.entries(raw)
      .filter(([, item]) => typeof item === "string")
      .map(([key, item]) => [key, String(item)]),
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow={`${result.total.toLocaleString("ar-SA")} طالب`}
        title="إدارة الطلاب"
        description="قائمة آمنة ببيانات التسجيل الحالية وولي الاتصال الأساسي."
        actions={canCreate ? <Button asChild><Link href="/students/new"><Plus aria-hidden="true" className="size-4" />إضافة طالب</Link></Button> : null}
      />
      <ListFilters
        kind="students"
        defaults={query}
        options={{
          years: options.years,
          stages: options.stages,
          grades: options.grades,
          classrooms: options.classrooms,
        }}
      />
      {result.items.length === 0 ? (
        <StatePanel
          title="لا توجد نتائج مطابقة"
          description="غيّر البحث أو الفلاتر، أو أضف أول طالب إذا كان الهيكل الأكاديمي جاهزًا."
          {...(canCreate
            ? { action: { href: "/students/new", label: "إضافة طالب" } }
            : {})}
        />
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-[var(--surface-muted)] text-[var(--ink-muted)]">
                <tr>{["الطالب", "الرقم", "المرحلة", "الصف", "الفصل", "الحالة", "ولي الأمر", "التواصل", "الإجراءات"].map((head) => <th key={head} className="px-4 py-3 text-start font-semibold">{head}</th>)}</tr>
              </thead>
              <tbody className="divide-y">
                {result.items.map((student) => (
                  <tr key={student.id} className="hover:bg-[var(--surface-soft)]">
                    <td className="px-4 py-4"><Link className="font-bold text-[var(--primary)] hover:underline" href={`/students/${student.id}`}>{student.fullName}</Link></td>
                    <td className="px-4 py-4 font-mono text-xs">{student.studentNumber}</td>
                    <td className="px-4 py-4">{student.stage}</td>
                    <td className="px-4 py-4">{student.grade}</td>
                    <td className="px-4 py-4">{student.classroom}</td>
                    <td className="px-4 py-4"><Badge variant={student.status === "active" ? "success" : "warning"}>{statusLabel[student.status] ?? student.status}</Badge></td>
                    <td className="px-4 py-4">{student.guardian}</td>
                    <td className="px-4 py-4" dir="ltr">{student.phone ?? "محجوب"}</td>
                    <td className="px-4 py-4">{canArchive && student.status !== "archived" ? <ConfirmArchive id={student.id} action={archiveStudentAction} requireReason /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 p-4 md:hidden">
            {result.items.map((student) => (
              <article key={student.id} className="rounded-xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/students/${student.id}`} className="flex min-w-0 items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"><UserRound aria-hidden="true" className="size-5" /></span>
                    <span><strong className="block truncate">{student.fullName}</strong><small className="text-[var(--ink-muted)]">{student.studentNumber}</small></span>
                  </Link>
                  <Badge variant={student.status === "active" ? "success" : "warning"}>{statusLabel[student.status] ?? student.status}</Badge>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[var(--ink-muted)]">الفصل</dt><dd className="font-semibold">{student.grade} — {student.classroom}</dd></div><div><dt className="text-[var(--ink-muted)]">ولي الأمر</dt><dd className="font-semibold">{student.guardian}</dd></div></dl>
              </article>
            ))}
          </div>
          <div className="border-t p-4"><Pagination page={query.page} pageCount={result.pageCount} total={result.total} pathname="/students" searchParams={preserved} /></div>
        </section>
      )}
    </div>
  );
}
