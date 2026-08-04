import { PageHeader } from "@/components/layout/page-header";
import { UserManagementNav } from "@/components/users/user-management-nav";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field, Select } from "@/components/phase-two/form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { hasPermission } from "@/lib/permissions/permissions";
import {
  assignRoleAction,
  removeRoleAction,
  setStaffLinkAction,
  updateMemberProfileAction,
  updateMemberStatusAction,
} from "@/features/users/actions";
import { getUserDetail } from "@/features/users/data";
import { formatDateTime, memberStatusLabels } from "@/features/users/format";

export const dynamic = "force-dynamic";

export default async function UserDetailPage({ params }: { params: Promise<{ memberId: string }> }) {
  const { memberId } = await params;
  const data = await getUserDetail(memberId);
  const detail = data.detail;
  const roles = Array.isArray(detail.roles) ? detail.roles as Array<{id:string;key:string;name:string}> : [];
  const currentRoleIds = new Set(roles.map((role) => role.id));
  const staff = detail.staff as {id?:string;name?:string;employee_number?:string} | null;
  const status = String(detail.status);
  const isSelf = detail.user_id === data.context.user.id;
  return <div className="page-grid">
    <PageHeader eyebrow="إدارة الوصول" title={String(detail.full_name)} description="تفاصيل العضوية الحالية والسجل التاريخي للإسنادات والربط، ضمن المدرسة النشطة فقط." />
    <UserManagementNav />
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(340px,.8fr)]">
      <div className="grid gap-4">
        <Card><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">ملف العضوية</h2><Badge variant={status === "active" ? "success" : "danger"}>{memberStatusLabels[status] ?? status}</Badge></div></CardHeader><CardContent className="grid gap-4">
          <dl className="grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-[var(--ink-muted)]">البريد</dt><dd dir="ltr" className="text-start">{String(detail.email)}</dd></div><div><dt className="text-xs text-[var(--ink-muted)]">تاريخ الانضمام</dt><dd>{formatDateTime(detail.created_at)}</dd></div><div><dt className="text-xs text-[var(--ink-muted)]">الموظف المرتبط</dt><dd>{staff?.name ? `${staff.name} — ${staff.employee_number}` : "غير مرتبط"}</dd></div><div><dt className="text-xs text-[var(--ink-muted)]">الأدوار</dt><dd className="flex flex-wrap gap-1">{roles.map((role)=><Badge key={role.id} variant="info">{role.name}</Badge>)}</dd></div></dl>
          {hasPermission(data.context, "users.update") ? <ActionForm action={updateMemberProfileAction} submitLabel="تحديث الاسم" className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"><input type="hidden" name="member_id" value={memberId} /><Field label="الاسم المعروض"><Input name="full_name" defaultValue={String(detail.full_name)} required minLength={2} maxLength={120} /></Field></ActionForm> : null}
        </CardContent></Card>
        {(hasPermission(data.context, "roles.assign") || hasPermission(data.context, "roles.remove")) ? <Card><CardHeader><h2 className="text-lg font-bold">إدارة الأدوار</h2><p className="text-sm text-[var(--ink-muted)]">لا يسمح بتعديل أدوارك بنفسك، وتخضع الأدوار الإدارية لقائمة أهداف مقيدة.</p></CardHeader><CardContent className="grid gap-3">
          {hasPermission(data.context, "roles.assign") && !isSelf ? <form action={assignRoleAction} className="flex flex-col gap-2 sm:flex-row"><input type="hidden" name="member_id" value={memberId} /><Select name="role_id" required><option value="">اختر دورًا لإسناده</option>{data.roles.filter((role)=>!currentRoleIds.has(role.id)).map((role)=><option key={role.id} value={role.id}>{role.name}</option>)}</Select><Button>إسناد</Button></form> : isSelf ? <p className="rounded-xl bg-[var(--warning-soft)] p-3 text-sm text-[var(--warning)]">لا يمكنك تعديل أدوارك بنفسك.</p> : null}
          {hasPermission(data.context, "roles.remove") ? <div className="flex flex-wrap gap-2">{roles.map((role)=><form key={role.id} action={removeRoleAction}><input type="hidden" name="member_id" value={memberId} /><input type="hidden" name="role_id" value={role.id} /><Button size="sm" variant="outline" disabled={isSelf}>إزالة {role.name}</Button></form>)}</div> : null}
        </CardContent></Card> : null}
        {hasPermission(data.context, "user_staff_links.manage") ? <Card><CardHeader><h2 className="text-lg font-bold">ربط سجل الموظف</h2><p className="text-sm text-[var(--ink-muted)]">لا يتم الربط إلا داخل المدرسة ومع تطابق البريد عند وجوده.</p></CardHeader><CardContent><form action={setStaffLinkAction} className="flex flex-col gap-2 sm:flex-row"><input type="hidden" name="member_id" value={memberId} /><Select name="staff_id" defaultValue={staff?.id ?? ""}><option value="">دون ربط</option>{data.staff.filter((item)=>!item.profile_id || item.profile_id === detail.user_id).map((item)=><option key={item.id} value={item.id}>{item.full_name} — {item.employee_number}</option>)}</Select><Button>حفظ الربط</Button></form></CardContent></Card> : null}
      </div>
      <div className="grid content-start gap-4">
        {(hasPermission(data.context, "users.disable") || hasPermission(data.context, "users.reactivate")) ? <Card><CardHeader><h2 className="text-lg font-bold">حالة الوصول</h2></CardHeader><CardContent><form action={updateMemberStatusAction} className="grid gap-3"><input type="hidden" name="member_id" value={memberId} /><Select name="target_status" defaultValue={status === "active" ? "disabled" : "active"}>{hasPermission(data.context, "users.reactivate") ? <option value="active">إعادة تفعيل</option> : null}{hasPermission(data.context, "users.disable") ? <><option value="disabled">تعطيل</option><option value="left">غادر المدرسة</option><option value="archived">أرشفة العضوية</option></> : null}</Select><Input name="reason" maxLength={300} placeholder="سبب إداري مختصر" /><Button variant={status === "active" ? "danger" : "primary"} disabled={isSelf}>تغيير الحالة</Button>{isSelf ? <p className="text-xs text-[var(--warning)]">تغيير عضويتك بنفسك محظور.</p> : null}</form></CardContent></Card> : null}
        <Card><CardHeader><h2 className="text-lg font-bold">السجل التاريخي</h2></CardHeader><CardContent className="grid gap-4 text-sm">
          <section><h3 className="font-bold">الحالات</h3>{data.statusHistory.length ? data.statusHistory.map((row)=><p key={row.id} className="mt-2 border-s-2 border-[var(--outline)] ps-3">{memberStatusLabels[String(row.from_status)] ?? "دعوة"} ← {memberStatusLabels[String(row.to_status)] ?? String(row.to_status)}<br/><span className="text-xs text-[var(--ink-muted)]">{formatDateTime(row.created_at)}</span></p>) : <p className="mt-2 text-[var(--ink-muted)]">لا يوجد سجل.</p>}</section>
          <section><h3 className="font-bold">الأدوار</h3>{data.roleHistory.map((row)=>{const role=row.roles as {name?:string}|null;return <p key={row.id} className="mt-2">{row.action === "assigned" ? "إسناد" : "إزالة"} — {role?.name ?? "—"} <span className="text-xs text-[var(--ink-muted)]">{formatDateTime(row.created_at)}</span></p>})}</section>
          <section><h3 className="font-bold">ربط الموظف</h3>{data.linkHistory.map((row)=>{const linked=row.staff as {full_name?:string}|null;return <p key={row.id} className="mt-2">{row.action === "linked" ? "ربط" : "فك ربط"} — {linked?.full_name ?? "—"} <span className="text-xs text-[var(--ink-muted)]">{formatDateTime(row.created_at)}</span></p>})}</section>
        </CardContent></Card>
      </div>
    </div>
  </div>;
}
