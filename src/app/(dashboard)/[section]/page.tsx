import { notFound, redirect } from "next/navigation";
import { Construction, LockKeyhole } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { navigationItems } from "@/constants/navigation";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

type PlaceholderPageProps = {
  params: Promise<{ section: string }>;
};

export async function generateMetadata({ params }: PlaceholderPageProps) {
  const { section } = await params;
  const item = navigationItems.find((entry) => entry.href === `/${section}`);
  return {
    title: item?.label ?? "قسم غير موجود",
  };
}

export default async function PlaceholderPage({
  params,
}: PlaceholderPageProps) {
  const { section } = await params;
  const item = navigationItems.find((entry) => entry.href === `/${section}`);
  if (!item || item.href === "/dashboard") {
    notFound();
  }

  const context = await getAppContext();
  if (item.permission && !hasPermission(context, item.permission)) {
    redirect("/unauthorized");
  }

  const Icon = item.icon;
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="قسم مهيأ للمرحلة القادمة"
        title={item.label}
        description={item.description}
      />
      <Card className="overflow-hidden">
        <CardContent className="grid min-h-[430px] place-items-center p-8 text-center">
          <div className="max-w-xl">
            <span className="mx-auto grid size-20 place-items-center rounded-3xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Icon aria-hidden="true" className="size-10" />
            </span>
            <Badge variant="warning" className="mt-6">
              <Construction aria-hidden="true" className="size-3.5" />
              غير تشغيلي في المرحلة الأولى
            </Badge>
            <h2 className="mt-5 text-2xl font-bold text-[var(--primary)]">
              البنية جاهزة، والوظائف مؤجلة عمدًا
            </h2>
            <p className="mt-3 leading-8 text-[var(--ink-muted)]">
              أُنشئت هذه الصفحة لتثبيت مسار التنقل والهوية وحماية الوصول.
              لن تظهر أزرار أو نماذج توحي بوظائف لم تُنفذ بعد.
            </p>
            <div className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-[var(--ink-muted)]">
              <LockKeyhole aria-hidden="true" className="size-4" />
              الوصول محكوم بعضوية المدرسة وصلاحيات الخادم.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
