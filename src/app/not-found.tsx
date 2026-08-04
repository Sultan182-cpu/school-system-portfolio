import { StatePanel } from "@/components/feedback/states";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-5 py-10">
      <StatePanel
        title="الصفحة غير موجودة"
        description="قد يكون الرابط غير صحيح أو أن الصفحة لم تُضمّن في هذه المرحلة."
        action={{ href: "/dashboard", label: "العودة إلى لوحة التحكم" }}
      />
    </main>
  );
}
