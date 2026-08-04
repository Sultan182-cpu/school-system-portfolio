import { PageHeader } from "@/components/layout/page-header";
import { UserManagementNav } from "@/components/users/user-management-nav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getRolesReview } from "@/features/users/data";
import { formatDateTime } from "@/features/users/format";

export const dynamic = "force-dynamic";

export default async function RolesPage() {
  const data = await getRolesReview();
  return <div className="page-grid">
    <PageHeader eyebrow="إدارة الوصول" title="الأدوار والصلاحيات" description="مراجعة للأدوار الثابتة الحالية؛ لا تتضمن هذه المرحلة منشئ أدوار ديناميكيًا." />
    <UserManagementNav />
    <div className="grid gap-4 lg:grid-cols-2">{data.roles.map((role)=>{
      const links = Array.isArray(role.role_permissions) ? role.role_permissions as Array<{permissions:{key?:string;description?:string}|null}> : [];
      return <Card key={role.id}><CardHeader><div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">{role.name}</h2><code dir="ltr" className="text-xs text-[var(--ink-muted)]">{role.key}</code></div><Badge variant="info">{data.counts.get(role.id) ?? 0} عضو</Badge></div></CardHeader><CardContent className="flex flex-wrap gap-2">{links.map((link)=><Badge key={link.permissions?.key} title={link.permissions?.description}>{link.permissions?.key}</Badge>)}</CardContent></Card>;
    })}</div>
    <Card><CardHeader><h2 className="text-lg font-bold">آخر تغييرات الإسناد</h2></CardHeader><CardContent className="grid gap-2">{data.history.length ? data.history.map((row)=>{const role=row.roles as {name?:string}|null;return <div key={row.id} className="flex flex-wrap justify-between gap-2 border-b border-[var(--outline)] py-2 text-sm"><span>{row.action === "assigned" ? "إسناد" : "إزالة"} — {role?.name ?? "—"}</span><span className="text-[var(--ink-muted)]">{formatDateTime(row.created_at)}</span></div>}) : <p className="text-[var(--ink-muted)]">لا توجد تغييرات مسجلة.</p>}</CardContent></Card>
  </div>;
}
