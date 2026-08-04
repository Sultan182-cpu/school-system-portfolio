import { PageHeader } from "@/components/layout/page-header";
import { UserManagementNav } from "@/components/users/user-management-nav";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field, Select } from "@/components/phase-two/form-controls";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createInvitationAction } from "@/features/users/actions";
import { getInvitationOptions } from "@/features/users/data";

export const dynamic = "force-dynamic";

export default async function InviteUserPage() {
  const options = await getInvitationOptions();
  return <div className="page-grid">
    <PageHeader eyebrow="إدارة الوصول" title="دعوة مستخدم" description="تُحفظ الدعوة أولًا ثم يرسل Supabase Auth رابطًا محدود الصلاحية. لا تُنشأ عضوية فعالة قبل القبول بالبريد نفسه." />
    <UserManagementNav />
    <Card className="max-w-3xl"><CardContent className="pt-6">
      <ActionForm action={createInvitationAction} submitLabel="حفظ الدعوة وإرسالها" className="grid gap-5 sm:grid-cols-2">
        <Field label="الاسم الكامل"><Input name="full_name" required minLength={2} maxLength={120} autoComplete="name" /></Field>
        <Field label="البريد الإلكتروني" hint="تظهر النتيجة الموحدة سواء كان الحساب موجودًا أم لا."><Input name="email" type="email" dir="ltr" required maxLength={254} autoComplete="email" /></Field>
        <Field label="الدور"><Select name="role_id" required><option value="">اختر دورًا</option>{options.roles.map((role)=><option key={role.id} value={role.id}>{role.name}</option>)}</Select></Field>
        <Field label="ربط موظف (اختياري)" hint="لا تظهر إلا سجلات الموظفين غير المرتبطة."><Select name="staff_id"><option value="">دون ربط</option>{options.staff.map((staff)=><option key={staff.id} value={staff.id}>{staff.full_name} — {staff.employee_number}</option>)}</Select></Field>
        <Field label="مدة الصلاحية"><Select name="validity_days" defaultValue="7"><option value="1">يوم واحد</option><option value="3">3 أيام</option><option value="7">7 أيام</option><option value="14">14 يومًا</option></Select></Field>
      </ActionForm>
    </CardContent></Card>
  </div>;
}
