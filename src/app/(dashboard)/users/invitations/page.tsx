import { PageHeader } from "@/components/layout/page-header";
import { UserManagementNav } from "@/components/users/user-management-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cancelInvitationAction, resendInvitationAction } from "@/features/users/actions";
import { getInvitations } from "@/features/users/data";
import { formatDateTime, invitationStatusLabels } from "@/features/users/format";

export const dynamic = "force-dynamic";

export default async function InvitationsPage() {
  const invitations = await getInvitations();
  return <div className="page-grid">
    <PageHeader eyebrow="إدارة الوصول" title="الدعوات" description="سجل دورة حياة لا يُحذف: معلّقة، مقبولة، منتهية، ملغاة، أو تعذر إرسالها." />
    <UserManagementNav />
    <div className="grid gap-3">{invitations.length ? invitations.map((item) => {
      const role = item.roles as {name?:string} | null;
      const staff = item.staff as {full_name?:string} | null;
      const canAct = item.status === "pending" || item.status === "failed";
      return <Card key={item.id}><CardContent className="grid gap-4 pt-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_200px_auto] md:items-center">
        <div><p className="font-bold">{item.full_name}</p><p dir="ltr" className="text-start text-sm text-[var(--ink-muted)]">{item.email}</p></div>
        <div className="text-sm"><p>{role?.name ?? "—"}</p><p className="text-[var(--ink-muted)]">{staff?.full_name ?? "دون ربط موظف"}</p></div>
        <div><Badge variant={item.status === "accepted" ? "success" : item.status === "failed" || item.status === "cancelled" ? "danger" : "warning"}>{invitationStatusLabels[item.status] ?? item.status}</Badge><p className="mt-1 text-xs text-[var(--ink-muted)]">تنتهي: {formatDateTime(item.expires_at)}</p><p className="text-xs text-[var(--ink-muted)]">الإرسال: {item.send_count}</p></div>
        {canAct ? <div className="flex flex-wrap gap-2"><form action={resendInvitationAction}><input type="hidden" name="invitation_id" value={item.id} /><Button size="sm" variant="outline">إعادة الإرسال</Button></form><form action={cancelInvitationAction}><input type="hidden" name="invitation_id" value={item.id} /><Button size="sm" variant="danger">إلغاء</Button></form></div> : null}
      </CardContent></Card>;
    }) : <Card><CardContent className="pt-6 text-center text-[var(--ink-muted)]">لا توجد دعوات بعد.</CardContent></Card>}</div>
  </div>;
}
