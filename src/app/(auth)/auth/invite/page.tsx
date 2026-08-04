import Link from "next/link";
import { MailCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { acceptInvitationAction } from "@/features/users/actions";

export const dynamic = "force-dynamic";

export default async function AcceptInvitePage({ searchParams }: { searchParams: Promise<{ invitation?: string; error?: string }> }) {
  const { invitation, error } = await searchParams;
  const supabase = await createClient();
  const user = await supabase.auth.getUser();
  const next = invitation ? `/auth/invite?invitation=${encodeURIComponent(invitation)}` : "/auth/invite";
  return <div className="flex min-h-screen items-center justify-center px-5 py-10"><section className="surface-card w-full max-w-xl p-7 text-center sm:p-10"><BrandMark className="justify-center" /><div className="mx-auto mt-9 grid size-16 place-items-center rounded-2xl bg-[var(--success-soft)] text-[var(--success)]"><MailCheck className="size-8" /></div><h1 className="mt-5 text-2xl font-bold text-[var(--primary)]">مراجعة دعوة المدرسة</h1>
    {!user.data.user ? <><p className="mt-3 leading-7 text-[var(--ink-muted)]">سجّل الدخول بالبريد الذي استلم الدعوة، ثم ستعود إلى هذه الصفحة لإتمام القبول.</p><Button asChild className="mt-6"><Link href={`/login?next=${encodeURIComponent(next)}`}>تسجيل الدخول</Link></Button></> : !invitation ? <><p className="mt-3 text-[var(--danger)]">رابط الدعوة غير مكتمل.</p><Button asChild variant="outline" className="mt-6"><Link href="/dashboard">العودة</Link></Button></> : <><p className="mt-3 leading-7 text-[var(--ink-muted)]">أنت مسجل بالبريد <span dir="ltr" className="inline-block font-semibold">{user.data.user.email}</span>. القبول ينشئ أو يفعّل عضويتك ويسند الدور والموظف المحددين في الدعوة مرة واحدة.</p>{error ? <p role="alert" className="mt-4 rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">تعذر قبول الدعوة. تحقق من البريد والحالة والصلاحية.</p> : null}<form action={acceptInvitationAction} className="mt-6"><input type="hidden" name="invitation_id" value={invitation} /><Button type="submit">قبول الدعوة والانضمام</Button></form></>}
  </section></div>;
}
