import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { StaffForm } from "@/components/phase-two/staff-form";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

export const metadata = { title: "إضافة موظف" };

export default async function NewStaffPage() {
  const context = await getAppContext();
  if (!hasPermission(context, "staff.create")) redirect("/unauthorized");
  return (
    <div className="page-grid">
      <PageHeader eyebrow="سجل وظيفي" title="إضافة معلم أو موظف" description="يُنشأ سجل الموظف فقط؛ لا حساب Auth ولا دعوة في هذه المرحلة." />
      <Card><CardContent className="pt-6"><StaffForm /></CardContent></Card>
    </div>
  );
}
