import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FollowUpForm } from "@/components/phase-four-a/follow-up-form";
import { getFollowUpOptions } from "@/features/phase-four-a/data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = { searchParams: Promise<{ target?: string; targetId?: string }> };

export default async function NewFollowUpPage({ searchParams }: Props) {
  const [raw, options] = await Promise.all([searchParams, getFollowUpOptions()]);
  if (!options.permissions.create || !options.permissions.assign) redirect("/unauthorized");
  const initialTargetType = raw.target === "staff" ? "staff" : "student";
  const source = initialTargetType === "staff" ? options.staff : options.students;
  const initialTargetId = typeof raw.targetId === "string" && source.some((item) => item.id === raw.targetId) ? raw.targetId : "";
  return <div className="page-grid"><PageHeader eyebrow="المتابعات" title="إنشاء متابعة" description="ينشأ الهدف والمسؤول الأساسي وسجل الحالة في معاملة واحدة." /><Card><CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">بيانات المتابعة</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">كل الحقول تتحقق خادميًا ولا يرسل النموذج معرف المدرسة أو حقول التدقيق.</p></CardHeader><CardContent><FollowUpForm {...options} canCreateRestricted={options.permissions.restrictedManage} initialTargetType={initialTargetType} initialTargetId={initialTargetId} /></CardContent></Card></div>;
}
