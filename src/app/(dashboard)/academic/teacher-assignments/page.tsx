import Link from "next/link";
import { Search, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { AssignmentForm } from "@/components/phase-three-a/assignment-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { archiveTeacherAssignmentAction } from "@/features/phase-three-a/actions";
import {
  getAssignmentOptions,
  getTeacherAssignments,
} from "@/features/phase-three-a/data";
import {
  assignmentQuerySchema,
  parseQuery,
} from "@/features/phase-three-a/schemas";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

export const metadata = { title: "تكليفات المعلمين" };

const typeLabels: Record<string, string> = {
  subject_teacher: "معلم مادة",
  homeroom_teacher: "رائد فصل",
  attendance_recorder: "مسجل حضور",
  assistant_teacher: "معلم مساعد",
};
const relationName = (value: unknown, fallback = "—") =>
  value && typeof value === "object" && "name" in value
    ? String(value.name ?? fallback)
    : fallback;

export default async function TeacherAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = parseQuery(assignmentQuerySchema, raw);
  const [result, options, context] = await Promise.all([
    getTeacherAssignments(query),
    getAssignmentOptions(),
    getAppContext(),
  ]);
  const canCreate = hasPermission(context, "teacher_assignments.create");
  const canUpdate = hasPermission(context, "teacher_assignments.update");
  const canArchive = hasPermission(context, "teacher_assignments.archive");
  const searchRecord = Object.fromEntries(
    Object.entries(raw)
      .filter(([, value]) => typeof value === "string")
      .map(([key, value]) => [key, String(value)]),
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="المرحلة 3A"
        title="تكليفات المعلمين"
        description="علاقات زمنية محكومة بين الموظف والسنة والصف والفصل والمادة، دون منح صلاحيات حضور."
      />
      <form method="get" className="surface-card grid gap-3 p-4 md:grid-cols-3 xl:grid-cols-6">
        <label className="relative md:col-span-2">
          <Search aria-hidden="true" className="absolute start-3 top-1/2 size-5 -translate-y-1/2 text-[var(--ink-muted)]" />
          <span className="sr-only">البحث في الملاحظات</span>
          <Input name="q" type="search" defaultValue={query.q} placeholder="البحث في الملاحظات" className="ps-10" />
        </label>
        <Select name="type" defaultValue={query.type}><option value="">كل الأنواع</option>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
        <Select name="status" defaultValue={query.status}><option value="">كل الحالات</option><option value="active">نشط</option><option value="inactive">غير نشط</option><option value="completed">مكتمل</option><option value="archived">مؤرشف</option></Select>
        <Select name="year" defaultValue={query.year}><option value="">كل السنوات</option>{options.years.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
        <Select name="classroom" defaultValue={query.classroom}><option value="">كل الفصول</option>{options.classrooms.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.code}</option>)}</Select>
        <Select name="staff" defaultValue={query.staff}><option value="">كل الموظفين</option>{options.staff.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}</Select>
        <Select name="subject" defaultValue={query.subject}><option value="">كل المواد</option>{options.subjects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
        <Button type="submit" variant="interactive">تطبيق الفلاتر</Button>
      </form>

      {canCreate ? (
        <Card>
          <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">إضافة تكليف</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">يتحقق الخادم من نوع الموظف وتطابق الفصل والفترة ومنع تداخل رواد الفصل.</p></CardHeader>
          <CardContent><AssignmentForm options={{
            years: options.years.map((item) => ({ ...item, name: item.name })),
            terms: options.terms.map((item) => ({ ...item, name: item.name })),
            grades: options.grades,
            classrooms: options.classrooms,
            staff: options.staff.map((item) => ({ id: item.id, name: item.full_name, staff_type: item.staff_type })),
            subjects: options.subjects,
          }} /></CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        {result.items.map((assignment) => (
          <Card key={assignment.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]"><UsersRound aria-hidden="true" className="size-5" /></span><div><h2 className="font-bold">{typeLabels[assignment.assignment_type] ?? assignment.assignment_type}</h2><p className="text-sm text-[var(--ink-muted)]">{relationName(assignment.staff)}</p></div></div>
              <Badge variant={assignment.status === "active" ? "success" : assignment.status === "archived" ? "danger" : "warning"}>{assignment.status === "active" ? "نشط" : assignment.status === "completed" ? "مكتمل" : assignment.status === "archived" ? "مؤرشف" : "غير نشط"}</Badge>
            </CardHeader>
            <CardContent className="grid gap-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-[var(--ink-muted)]">المادة</dt><dd className="font-semibold">{relationName(assignment.subjects, "بدون مادة")}</dd></div>
                <div><dt className="text-[var(--ink-muted)]">الصف</dt><dd className="font-semibold">{relationName(assignment.grade_levels)}</dd></div>
                <div><dt className="text-[var(--ink-muted)]">الفصل</dt><dd className="font-semibold"><Link className="text-[var(--interactive)] hover:underline" href={`/academic/classrooms/${assignment.classroom_id}`}>{relationName(assignment.classrooms)}</Link></dd></div>
                <div><dt className="text-[var(--ink-muted)]">الفترة</dt><dd className="font-semibold">{assignment.starts_on} — {assignment.ends_on ?? "نهاية السنة"}</dd></div>
              </dl>
              {assignment.notes ? <p className="rounded-xl bg-[var(--surface-soft)] p-3 text-sm">{assignment.notes}</p> : null}
              {canUpdate && assignment.status !== "archived" ? (
                <details><summary className="cursor-pointer text-sm font-semibold text-[var(--interactive)]">تعديل التكليف</summary><div className="mt-4 border-t pt-4"><AssignmentForm options={{
                  years: options.years.map((item) => ({ ...item, name: item.name })),
                  terms: options.terms.map((item) => ({ ...item, name: item.name })),
                  grades: options.grades,
                  classrooms: options.classrooms,
                  staff: options.staff.map((item) => ({ id: item.id, name: item.full_name, staff_type: item.staff_type })),
                  subjects: options.subjects,
                }} defaults={assignment} /></div></details>
              ) : null}
              {canArchive && assignment.status !== "archived" ? <ConfirmArchive id={assignment.id} action={archiveTeacherAssignmentAction} label="أرشفة التكليف" /> : null}
            </CardContent>
          </Card>
        ))}
      </div>
      {result.items.length === 0 ? <div className="surface-card p-10 text-center text-[var(--ink-muted)]">لا توجد تكليفات مطابقة.</div> : null}
      <Pagination page={query.page} pageCount={result.pageCount} total={result.total} pathname="/academic/teacher-assignments" searchParams={searchRecord} />
    </div>
  );
}
