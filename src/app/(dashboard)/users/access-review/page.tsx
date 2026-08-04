import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { UserManagementNav } from "@/components/users/user-management-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getAccessReview } from "@/features/users/data";
import { memberStatusLabels } from "@/features/users/format";

export const dynamic = "force-dynamic";

export default async function AccessReviewPage() {
  const data = await getAccessReview();
  const pending = data.invitations.filter((item)=>item.status === "pending").length;
  const failed = data.invitations.filter((item)=>item.status === "failed").length;
  return <div className="page-grid">
    <PageHeader eyebrow="إدارة الوصول" title="مراجعة الوصول" description="ملخص يساعد على اكتشاف العضويات غير الفعالة والدعوات العالقة دون الادعاء بعرض جلسات لا يوفرها Auth بشكل مدرسي آمن." />
    <UserManagementNav />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(data.byStatus).map(([status,count])=><Card key={status}><CardContent className="pt-6"><p className="text-sm text-[var(--ink-muted)]">{memberStatusLabels[status] ?? status}</p><p className="mt-2 text-3xl font-bold text-[var(--primary)]">{count}</p></CardContent></Card>)}<Card><CardContent className="pt-6"><p className="text-sm text-[var(--ink-muted)]">أحداث 30 يومًا</p><p className="mt-2 text-3xl font-bold text-[var(--primary)]">{data.events30d}</p></CardContent></Card></div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><CardHeader><h2 className="flex items-center gap-2 text-lg font-bold"><AlertTriangle className="size-5 text-[var(--warning)]" />ملاحظات تحتاج مراجعة</h2></CardHeader><CardContent className="grid gap-3 text-sm"><p>دعوات معلقة: <strong>{pending}</strong></p><p>دعوات تعذر إرسالها: <strong>{failed}</strong></p><Button asChild variant="outline"><Link href="/users/invitations">فتح الدعوات</Link></Button></CardContent></Card>
      <Card><CardHeader><h2 className="flex items-center gap-2 text-lg font-bold"><Info className="size-5 text-[var(--interactive)]" />حدود إدارة الجلسات</h2></CardHeader><CardContent className="grid gap-3 text-sm leading-7 text-[var(--ink-muted)]"><p>تعطيل العضوية يمنع طلبات المدرسة فورًا عبر فحص العضوية وRLS حتى لو بقي JWT صالحًا حتى انتهاء مدته.</p><p>لا يعرض Supabase Auth واجهة مدرسية آمنة لإبطال جلسات مستخدم آخر؛ الإبطال العام قد يقطع وصوله إلى مدارس أخرى، لذلك لم يُنفذ زر مضلل.</p><p className="flex items-center gap-2 text-[var(--success)]"><CheckCircle2 className="size-4" />الوصول الفعلي مرتبط بالعضوية الفعالة في كل طلب.</p></CardContent></Card>
    </div>
  </div>;
}
