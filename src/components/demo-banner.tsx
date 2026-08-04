import { isDemoDeployment } from "@/constants/deployment";

export function DemoBanner() {
  if (!isDemoDeployment(process.env.NEXT_PUBLIC_DEPLOYMENT_ENV)) return null;

  return (
    <aside
      aria-label="تنبيه نسخة العرض"
      className="border-b border-amber-300 bg-amber-50 px-5 py-2 text-center text-xs font-bold text-amber-950 sm:text-sm"
    >
      نسخة تجريبية للعرض — لا تدخل بيانات حقيقية
    </aside>
  );
}
