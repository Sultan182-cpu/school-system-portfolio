import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { UserManagementNav } from "@/components/users/user-management-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/phase-two/form-controls";
import { getUsers } from "@/features/users/data";
import { formatDateTime, memberStatusLabels } from "@/features/users/format";

export const dynamic = "force-dynamic";

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const raw = await searchParams;
  const data = await getUsers(raw);
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="إدارة الوصول"
        title="المستخدمون والعضويات"
        description="دليل مدرسي معزول يعرض العضوية والأدوار وربط الموظف وآخر نشاط مسجل دون بيانات جلسات أو عناوين شبكة."
        actions={<Button asChild><Link href="/users/invite"><Plus className="size-4" />دعوة مستخدم</Link></Button>}
      />
      <UserManagementNav />
      <Card>
        <CardHeader><h2 className="text-lg font-bold">البحث والتصفية</h2></CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_220px_auto]">
            <label className="relative"><span className="sr-only">البحث</span><Search className="absolute end-4 top-4 size-4 text-[var(--ink-muted)]" /><Input name="q" defaultValue={data.query.q} placeholder="الاسم أو البريد" className="pe-11" /></label>
            <Select name="status" defaultValue={data.query.status}><option value="">كل الحالات</option>{Object.entries(memberStatusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</Select>
            <Select name="role" defaultValue={data.query.role}><option value="">كل الأدوار</option>{data.roles.map((role)=><option key={role.id} value={role.id}>{role.name}</option>)}</Select>
            <Button type="submit" variant="outline">تطبيق</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-row items-center justify-between"><h2 className="text-lg font-bold">العضويات</h2><Badge>{data.total} عضو</Badge></CardHeader>
        <CardContent>
          {data.items.length ? <div className="grid gap-3">
            {data.items.map((item) => {
              const roles = Array.isArray(item.roles) ? item.roles as Array<{name?:string}> : [];
              const status = String(item.member_status);
              return <Link key={String(item.member_id)} href={`/users/${String(item.member_id)}`} className="grid gap-3 rounded-xl border border-[var(--outline)] p-4 transition hover:border-[var(--interactive)] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_180px_160px] md:items-center">
                <div><p className="font-bold text-[var(--primary)]">{String(item.full_name)}</p><p dir="ltr" className="mt-1 text-start text-sm text-[var(--ink-muted)]">{String(item.email)}</p></div>
                <div className="flex flex-wrap gap-1">{roles.length ? roles.map((role,index)=><Badge key={`${role.name}-${index}`} variant="info">{role.name ?? "—"}</Badge>) : <span className="text-sm text-[var(--ink-muted)]">بلا دور</span>}</div>
                <div><Badge variant={status === "active" ? "success" : status === "disabled" ? "danger" : "warning"}>{memberStatusLabels[status] ?? status}</Badge><p className="mt-1 text-xs text-[var(--ink-muted)]">{item.staff_name ? String(item.staff_name) : "غير مرتبط بموظف"}</p></div>
                <p className="text-xs text-[var(--ink-muted)]">آخر نشاط<br />{formatDateTime(item.last_access_at)}</p>
              </Link>;
            })}
          </div> : <p className="rounded-xl bg-[var(--surface-muted)] p-6 text-center text-[var(--ink-muted)]">لا توجد نتائج مطابقة.</p>}
          {data.pageCount > 1 ? <div className="mt-5 flex items-center justify-center gap-3"><Button asChild variant="outline" size="sm"><Link href={`?${new URLSearchParams({...raw,page:String(Math.max(1,data.query.page-1))} as Record<string,string>)}`}>السابق</Link></Button><span className="text-sm">{data.query.page} / {data.pageCount}</span><Button asChild variant="outline" size="sm"><Link href={`?${new URLSearchParams({...raw,page:String(Math.min(data.pageCount,data.query.page+1))} as Record<string,string>)}`}>التالي</Link></Button></div> : null}
        </CardContent>
      </Card>
    </div>
  );
}
