import Link from "next/link";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { UserManagementNav } from "@/components/users/user-management-nav";
import { Select } from "@/components/phase-two/form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getAccessLogs } from "@/features/users/data";
import { accessEventLabels, formatDateTime } from "@/features/users/format";

export const dynamic = "force-dynamic";

export default async function AccessLogsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const raw = await searchParams;
  const data = await getAccessLogs(raw);
  return <div className="page-grid">
    <PageHeader eyebrow="إدارة الوصول" title="سجل الوصول" description="أحداث تطبيق محدودة تحفظ نوع الحدث والنتيجة والمعرّفات اللازمة فقط؛ لا تُخزّن IP أو رموز دخول أو Cookies." actions={<Button asChild variant="outline"><Link href="/users/access-logs/export"><Download className="size-4" />CSV آمن</Link></Button>} />
    <UserManagementNav />
    <Card><CardContent className="pt-6"><form className="grid gap-3 sm:grid-cols-[1fr_200px_auto]"><Select name="type" defaultValue={raw.type ?? ""}><option value="">كل الأحداث</option>{Object.entries(accessEventLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</Select><Select name="result" defaultValue={raw.result ?? ""}><option value="">كل النتائج</option><option value="success">ناجح</option><option value="failure">فشل</option></Select><Button variant="outline">تطبيق</Button></form></CardContent></Card>
    <Card><CardContent className="grid gap-2 pt-6">{data.items.length ? data.items.map((item)=><div key={item.id} className="grid gap-2 rounded-xl border border-[var(--outline)] p-4 md:grid-cols-[minmax(0,1fr)_180px_220px] md:items-center"><div><p className="font-bold">{accessEventLabels[item.event_type] ?? item.event_type}</p><p dir="ltr" className="mt-1 text-start text-xs text-[var(--ink-muted)]">actor: {item.actor_user_id ?? "system"}</p></div><Badge variant={item.result === "success" ? "success" : "danger"}>{item.result === "success" ? "ناجح" : "فشل"}</Badge><p className="text-sm text-[var(--ink-muted)]">{formatDateTime(item.created_at)}</p></div>) : <p className="text-center text-[var(--ink-muted)]">لا توجد أحداث مطابقة.</p>}
      {data.pageCount > 1 ? <div className="mt-4 flex justify-center gap-3"><Button asChild size="sm" variant="outline"><Link href={`?page=${Math.max(1,data.page-1)}`}>السابق</Link></Button><span className="py-2 text-sm">{data.page} / {data.pageCount}</span><Button asChild size="sm" variant="outline"><Link href={`?page=${Math.min(data.pageCount,data.page+1)}`}>التالي</Link></Button></div> : null}
    </CardContent></Card>
    <p className="text-xs text-[var(--ink-muted)]">سياسة الاحتفاظ: 180 يومًا لأحداث الإدارة و90 يومًا للأحداث التشغيلية العامة. التنظيف المجدول خارج نطاق هذه المرحلة، ولا يوجد Cron مخفي.</p>
  </div>;
}
