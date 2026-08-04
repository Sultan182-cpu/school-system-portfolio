import Link from "next/link";
import { KeyRound } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field } from "@/components/phase-two/form-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resetPasswordAction } from "@/features/users/actions";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const user = await supabase.auth.getUser();
  return <div className="flex min-h-screen items-center justify-center px-5 py-10"><section className="surface-card w-full max-w-xl p-7 sm:p-10"><BrandMark className="justify-center" /><div className="mx-auto mt-9 grid size-16 place-items-center rounded-2xl bg-[var(--info-soft)] text-[var(--interactive)]"><KeyRound className="size-8" /></div><h1 className="mt-5 text-center text-2xl font-bold text-[var(--primary)]">تعيين كلمة مرور جديدة</h1>{user.data.user ? <><p className="mt-3 text-center text-[var(--ink-muted)]">استخدم 12 حرفًا على الأقل، ولا تعِد استخدام كلمة مرور سابقة.</p><ActionForm action={resetPasswordAction} submitLabel="تحديث كلمة المرور" className="mt-7 grid gap-4"><Field label="كلمة المرور الجديدة"><Input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /></Field><Field label="تأكيد كلمة المرور"><Input name="password_confirmation" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /></Field></ActionForm><Button asChild variant="ghost" className="mt-4 w-full"><Link href="/dashboard">العودة إلى النظام</Link></Button></> : <><p className="mt-3 text-center text-[var(--danger)]">رابط الاستعادة غير صالح أو انتهت صلاحيته.</p><Button asChild className="mt-6 w-full"><Link href="/forgot-password">طلب رابط جديد</Link></Button></>}</section></div>;
}
