import type { Metadata } from "next";
import { StatePanel } from "@/components/feedback/states";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";

export const metadata: Metadata = {
  title: "غير مصرح",
};

export default function UnauthorizedPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-5 py-10">
      <StatePanel
        variant="unauthorized"
        className="w-full"
        title="لا تملك صلاحية الوصول"
        description="تعذر فتح هذا القسم. قد تكون العضوية غير فعالة أو لا يتضمن دورك الصلاحية المطلوبة. لم نتحقق أو نكشف ما إذا كانت الموارد الأخرى موجودة."
        action={{ href: "/dashboard", label: "العودة إلى لوحة التحكم" }}
      >
        <form action={logoutAction}>
          <Button type="submit" variant="ghost">
            تسجيل الخروج
          </Button>
        </form>
      </StatePanel>
    </main>
  );
}
