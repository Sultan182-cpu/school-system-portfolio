import type { Metadata } from "next";
import Link from "next/link";
import { MailQuestion } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field } from "@/components/phase-two/form-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgotPasswordAction } from "@/features/users/actions";

export const metadata: Metadata = { title: "استعادة كلمة المرور" };

export default function ForgotPasswordPage() {
  return <div className="flex min-h-screen items-center justify-center px-5 py-10"><section className="surface-card w-full max-w-xl p-7 sm:p-10"><BrandMark className="justify-center" /><div className="mx-auto mt-9 grid size-16 place-items-center rounded-2xl bg-[var(--info-soft)] text-[var(--interactive)]"><MailQuestion className="size-8" /></div><h1 className="mt-5 text-center text-2xl font-bold text-[var(--primary)]">استعادة كلمة المرور</h1><p className="mt-3 text-center leading-7 text-[var(--ink-muted)]">أدخل بريد الحساب. ستظهر النتيجة نفسها دائمًا لحماية خصوصية الحسابات.</p><ActionForm action={forgotPasswordAction} submitLabel="إرسال تعليمات الاستعادة" className="mt-7 grid gap-4"><Field label="البريد الإلكتروني"><Input name="email" type="email" dir="ltr" required autoComplete="email" /></Field></ActionForm><Button asChild variant="ghost" className="mt-4 w-full"><Link href="/login">العودة إلى تسجيل الدخول</Link></Button></section></div>;
}
