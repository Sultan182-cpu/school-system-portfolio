import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { PriorityBadge, StatusBadge } from "./follow-up-badges";
import { statusLabels, type FollowUpPriority, type FollowUpStatus } from "@/features/phase-four-a/types";
import { formatDateTime, isOverdue } from "@/features/phase-four-a/utils";
import { Badge } from "@/components/ui/badge";

type Item = {
  id: string;
  reference_number: string;
  priority: string;
  status: string;
  due_at: string | null;
  archived_at: string | null;
  categoryName: string;
  ownerName: string;
};

export function ProfileFollowUps({
  data,
  targetType,
  targetId,
  pathname,
  page,
  selectedStatus,
  searchParams,
  canCreate,
}: {
  data: { items: Item[]; counts: { active: number; completed: number; overdue: number }; total: number; pageCount: number };
  targetType: "student" | "staff";
  targetId: string;
  pathname: string;
  page: number;
  selectedStatus?: string | undefined;
  searchParams: Record<string, string>;
  canCreate: boolean;
}) {
  return <Card><CardHeader className="flex flex-row items-start justify-between gap-3"><div><h2 className="flex items-center gap-2 text-xl font-bold text-[var(--primary)]"><ClipboardList aria-hidden="true" className="size-5" />المتابعات</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">ملخص محدود؛ التفاصيل المقيدة لا تظهر دون صلاحيتها.</p></div>{canCreate ? <Button asChild size="sm"><Link href={`/follow-ups/new?target=${targetType}&targetId=${targetId}`}><Plus aria-hidden="true" className="size-4" />متابعة</Link></Button> : null}</CardHeader><CardContent className="grid gap-4"><div className="grid grid-cols-3 gap-3">{[["النشطة", data.counts.active], ["المكتملة", data.counts.completed], ["المتأخرة", data.counts.overdue]].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[var(--surface-soft)] p-3 text-center"><strong className="block text-xl text-[var(--primary)]">{Number(value).toLocaleString("ar-SA")}</strong><span className="text-xs text-[var(--ink-muted)]">{label}</span></div>)}</div><form method="get" className="flex flex-wrap gap-2"><Select name="followUpStatus" defaultValue={selectedStatus ?? ""} className="min-w-48"><option value="">كل الحالات</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select><Button type="submit" variant="interactive">تطبيق</Button></form><div className="grid gap-3">{data.items.length ? data.items.map((item) => <article key={item.id} className="rounded-xl border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><span className="font-mono text-xs text-[var(--ink-muted)]">{item.reference_number}</span><p className="mt-1 font-semibold">{item.categoryName}</p><p className="mt-1 text-xs text-[var(--ink-muted)]">المسؤول: {item.ownerName} · الموعد: {formatDateTime(item.due_at)}</p></div><div className="flex flex-wrap gap-1"><PriorityBadge priority={item.priority as FollowUpPriority} /><StatusBadge status={item.status as FollowUpStatus} />{isOverdue(item.due_at, item.status as FollowUpStatus, item.archived_at) ? <Badge variant="danger">متأخرة</Badge> : null}</div></div><Button asChild variant="outline" size="sm" className="mt-3"><Link href={`/follow-ups/${item.id}`}>فتح التفاصيل</Link></Button></article>) : <div className="rounded-xl border border-dashed p-6 text-center text-sm text-[var(--ink-muted)]">لا توجد متابعات ظاهرة لهذا الملف.</div>}</div><Pagination page={page} pageCount={data.pageCount} total={data.total} pathname={pathname} searchParams={searchParams} pageKey="followUpPage" /></CardContent></Card>;
}
