import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpLeft,
  CalendarClock,
  ClipboardList,
  Plus,
  UserCheck,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import { ActionForm } from "@/components/phase-two/action-form";
import { Pagination } from "@/components/phase-two/pagination";
import {
  PriorityBadge,
  StatusBadge,
  VisibilityBadge,
} from "@/components/phase-four-a/follow-up-badges";
import { DebouncedFollowUpSearch } from "@/components/phase-four-a/debounced-follow-up-search";
import { saveFollowUpCategoryAction } from "@/features/phase-four-a/actions";
import {
  getFollowUpMetrics,
  getFollowUpOptions,
  getFollowUps,
} from "@/features/phase-four-a/data";
import { followUpQuerySchema } from "@/features/phase-four-a/schemas";
import {
  priorityLabels,
  statusLabels,
  visibilityLabels,
  type FollowUpPriority,
  type FollowUpStatus,
  type VisibilityLevel,
} from "@/features/phase-four-a/types";
import { formatDateTime, isOverdue } from "@/features/phase-four-a/utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function FollowUpsPage({ searchParams }: Props) {
  const raw = await searchParams;
  const flat = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []),
  );
  const query = followUpQuerySchema.parse(flat);
  const [list, metrics, options] = await Promise.all([
    getFollowUps(query),
    getFollowUpMetrics(),
    getFollowUpOptions(),
  ]);
  const metricCards = [
    ["المتابعات المفتوحة", metrics.open, ClipboardList],
    ["المتأخرة", metrics.overdue, AlertTriangle],
    ["عالية الأولوية", metrics.high, CalendarClock],
    ["المسندة إليّ", metrics.assigned, UserCheck],
  ] as const;

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="المتابعات الطلابية والإدارية"
        title="لوحة المتابعات"
        description="متابعات آمنة مرتبطة بطالب أو موظف، مع مسؤول واضح وسجل زمني كامل."
        actions={list.permissions.create ? (
          <Button asChild>
            <Link href="/follow-ups/new"><Plus aria-hidden="true" className="size-4" />متابعة جديدة</Link>
          </Button>
        ) : null}
      />

      <section aria-label="مؤشرات المتابعات" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map(([label, value, Icon]) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between gap-3 p-5">
              <div><p className="text-sm text-[var(--ink-muted)]">{label}</p><strong className="mt-2 block text-3xl text-[var(--primary)]">{value.toLocaleString("ar-SA")}</strong></div>
              <span className="grid size-11 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]"><Icon aria-hidden="true" className="size-5" /></span>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader><h2 className="text-lg font-bold text-[var(--primary)]">البحث والفلاتر</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">الفلاتر محفوظة في الرابط، ولا تظهر المتابعات المقيدة لغير المخولين.</p></CardHeader>
        <CardContent>
          <form method="get" className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <DebouncedFollowUpSearch key={query.q ?? ""} initialValue={query.q ?? ""} />
            <Select name="target" defaultValue={query.target ?? ""}><option value="">كل الأهداف</option><option value="student">طلاب</option><option value="staff">موظفون</option></Select>
            <Select name="targetId" defaultValue={query.targetId ?? ""}><option value="">كل الطلاب والموظفين</option><optgroup label="الطلاب">{options.students.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup><optgroup label="الموظفون">{options.staff.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup></Select>
            <Select name="category" defaultValue={query.category ?? ""}><option value="">كل التصنيفات</option>{options.categories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</Select>
            <Select name="assignee" defaultValue={query.assignee ?? ""}><option value="">كل المسؤولين</option>{options.members.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</Select>
            <Select name="priority" defaultValue={query.priority ?? ""}><option value="">كل الأولويات</option>{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
            <Select name="status" defaultValue={query.status ?? ""}><option value="">كل الحالات</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
            <Select name="visibility" defaultValue={query.visibility ?? ""}><option value="">كل مستويات الرؤية</option>{Object.entries(visibilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
            <Input type="date" name="from" defaultValue={query.from ?? ""} aria-label="الموعد من" />
            <Input type="date" name="to" defaultValue={query.to ?? ""} aria-label="الموعد إلى" />
            <Select name="sort" defaultValue={query.sort}><option value="updated_desc">الأحدث تحديثًا</option><option value="due_asc">الأقرب موعدًا</option><option value="priority_desc">الأعلى أولوية</option></Select>
            <label className="flex h-12 items-center gap-2 rounded-xl border px-4 text-sm font-semibold"><input type="checkbox" name="overdue" value="1" defaultChecked={query.overdue === "1"} />المتأخرة فقط</label>
            <div className="flex gap-2 md:col-span-2 xl:col-span-4"><Button type="submit" variant="interactive">تطبيق الفلاتر</Button><Button asChild type="button" variant="outline"><Link href="/follow-ups">مسح</Link></Button></div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-[var(--primary)]">قائمة المتابعات</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">{list.total.toLocaleString("ar-SA")} متابعة مطابقة</p></div><Badge variant="info">{metrics.waiting.toLocaleString("ar-SA")} بانتظار إجراء</Badge></CardHeader>
        <CardContent>
          {list.items.length ? (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] text-start text-sm"><thead><tr className="border-b text-[var(--ink-muted)]"><th className="p-3">الرقم</th><th className="p-3">العنوان والهدف</th><th className="p-3">التصنيف</th><th className="p-3">المسؤول</th><th className="p-3">الأولوية</th><th className="p-3">الحالة</th><th className="p-3">الموعد</th><th className="p-3">آخر تحديث</th><th className="p-3">الإجراء</th></tr></thead><tbody>{list.items.map((item) => {
                  const overdue = isOverdue(item.due_at, item.status as FollowUpStatus, item.archived_at);
                  return <tr key={item.id} className="border-b last:border-0"><td className="p-3 font-mono text-xs">{item.reference_number}</td><td className="p-3"><strong className="block max-w-64 truncate">{item.title}</strong><span className="mt-1 block text-xs text-[var(--ink-muted)]">{item.targetName} · {item.targetNumber}</span></td><td className="p-3">{item.categoryName}</td><td className="p-3">{item.ownerName}</td><td className="p-3"><PriorityBadge priority={item.priority as FollowUpPriority} /></td><td className="p-3"><div className="flex flex-wrap gap-1"><StatusBadge status={item.status as FollowUpStatus} /><VisibilityBadge visibility={item.visibility as VisibilityLevel} />{overdue ? <Badge variant="danger">متأخرة</Badge> : null}</div></td><td className="p-3">{formatDateTime(item.due_at)}</td><td className="p-3">{formatDateTime(item.updated_at)}</td><td className="p-3"><Button asChild size="sm" variant="outline"><Link href={`/follow-ups/${item.id}`}>فتح<ArrowUpLeft aria-hidden="true" className="size-4" /></Link></Button></td></tr>;
                })}</tbody></table>
              </div>
              <div className="grid gap-3 lg:hidden">{list.items.map((item) => {
                const overdue = isOverdue(item.due_at, item.status as FollowUpStatus, item.archived_at);
                return <article key={item.id} className="rounded-xl border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><span className="font-mono text-xs text-[var(--ink-muted)]">{item.reference_number}</span><h3 className="mt-1 font-bold">{item.title}</h3><p className="mt-1 text-sm text-[var(--ink-muted)]">{item.targetName} · {item.categoryName}</p></div><PriorityBadge priority={item.priority as FollowUpPriority} /></div><div className="mt-3 flex flex-wrap gap-2"><StatusBadge status={item.status as FollowUpStatus} /><VisibilityBadge visibility={item.visibility as VisibilityLevel} />{overdue ? <Badge variant="danger">متأخرة</Badge> : null}</div><dl className="mt-4 grid grid-cols-2 gap-3 text-xs"><div><dt className="text-[var(--ink-muted)]">المسؤول</dt><dd className="mt-1 font-semibold">{item.ownerName}</dd></div><div><dt className="text-[var(--ink-muted)]">الموعد</dt><dd className="mt-1 font-semibold">{formatDateTime(item.due_at)}</dd></div></dl><Button asChild className="mt-4 w-full" variant="outline"><Link href={`/follow-ups/${item.id}`}>فتح التفاصيل</Link></Button></article>;
              })}</div>
            </>
          ) : <div className="rounded-xl border border-dashed p-10 text-center"><ClipboardList aria-hidden="true" className="mx-auto size-8 text-[var(--ink-muted)]" /><h3 className="mt-3 font-bold">لا توجد متابعات مطابقة</h3><p className="mt-1 text-sm text-[var(--ink-muted)]">غيّر الفلاتر أو أنشئ متابعة جديدة حسب صلاحيتك.</p></div>}
          <Pagination page={query.page} pageCount={list.pageCount} total={list.total} pathname="/follow-ups" searchParams={flat} />
        </CardContent>
      </Card>

      {options.permissions.manageCategories ? (
        <Card><CardHeader><h2 className="text-lg font-bold text-[var(--primary)]">إضافة تصنيف متابعة</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">التصنيفات ليست عقوبات ولا تستخدم لبيانات طبية.</p></CardHeader><CardContent><ActionForm action={saveFollowUpCategoryAction} submitLabel="حفظ التصنيف" className="grid gap-4 sm:grid-cols-2"><Field label="الاسم"><Input name="name" required maxLength={80} /></Field><Field label="الرمز"><Input name="code" required maxLength={24} dir="ltr" /></Field><Field label="النطاق"><Select name="target_scope" defaultValue="student"><option value="student">طلاب</option><option value="staff">موظفون</option><option value="both">الاثنان</option></Select></Field><Field label="الحالة"><Select name="status" defaultValue="active"><option value="active">نشط</option><option value="inactive">غير نشط</option></Select></Field><Field label="الوصف"><Textarea name="description" maxLength={500} /></Field></ActionForm></CardContent></Card>
      ) : null}
    </div>
  );
}
