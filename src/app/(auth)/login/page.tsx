import type { Metadata } from "next";
import { BarChart3, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { LoginForm } from "@/features/auth/login-form";
import { safeRedirectPath } from "@/lib/security/redirect";
import { releaseInfo } from "@/constants/release";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
};

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  const nextPath = next ? safeRedirectPath(next) : undefined;

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(440px,0.78fr)]">
      <section className="relative hidden overflow-hidden bg-[var(--primary)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute -start-32 -top-40 size-[34rem] rounded-full border border-white/10 bg-white/5"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-52 -end-24 size-[34rem] rounded-full border border-white/10 bg-[#168cc4]/20"
        />

        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm">
            <ShieldCheck aria-hidden="true" className="size-4" />
            بنية آمنة ومتعددة المدارس
          </span>
        </div>

        <div className="relative z-10 max-w-2xl">
          <div className="mb-8 grid size-16 place-items-center rounded-3xl bg-white/10">
            <BarChart3 aria-hidden="true" className="size-8 text-[#74c8ef]" />
          </div>
          <h2 className="text-balance text-4xl font-bold leading-[1.35] xl:text-5xl">
            إدارة مدرسية أوضح،
            <br />
            وقرارات أكثر ثقة.
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-9 text-white/75">
            مساحة إدارية عربية حديثة تنظّم الوصول والصلاحيات والمدارس من
            أساس تقني قابل للتوسع.
          </p>
          <div className="mt-10 flex items-center gap-3 text-sm text-white/70">
            <Sparkles aria-hidden="true" className="size-5 text-[#74c8ef]" />
            <span>Portfolio Demo ببيانات وهمية لأغراض العرض التقني</span>
          </div>
        </div>

        <p className="relative z-10 text-sm text-white/50">
          {releaseInfo.version} — Public Portfolio Demo
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-white px-5 py-10 sm:px-10">
        <div className="w-full max-w-[500px]">
          <BrandMark />
          <div className="mt-12">
            <p className="mb-2 text-sm font-semibold text-[var(--interactive)]">
              بوابة الإدارة المدرسية
            </p>
            <h1 className="text-3xl font-bold text-[var(--primary)] sm:text-4xl">
              مرحبًا بعودتك
            </h1>
            <p className="mt-3 leading-7 text-[var(--ink-muted)]">
              أدخل بيانات حسابك للوصول إلى مساحة مدرستك الآمنة.
            </p>
          </div>
          <LoginForm {...(nextPath ? { nextPath } : {})} />
          <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm leading-6 text-amber-950">
            هذا النظام مشروع Portfolio للعرض التقني، والبيانات الظاهرة فيه
            وهمية بالكامل. ليس نظامًا تشغيليًا لمدرسة حقيقية.
          </div>
          <p className="mt-8 border-t border-[var(--outline)] pt-6 text-center text-xs text-[var(--ink-muted)]">
            © 2026 نظام المتابعة المدرسية. جميع الحقوق محفوظة.
          </p>
        </div>
      </section>
    </div>
  );
}
