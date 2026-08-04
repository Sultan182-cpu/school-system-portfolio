"use client";

import { Button } from "@/components/ui/button";
import { StatePanel } from "@/components/feedback/states";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div>
      <StatePanel
        variant="error"
        title="تعذر عرض الصفحة"
        description="حدث خطأ غير متوقع. لم تُعرض أي تفاصيل تقنية حفاظًا على أمان النظام."
      />
      <div className="-mt-20 flex justify-center">
        <Button type="button" onClick={reset}>
          المحاولة مرة أخرى
        </Button>
      </div>
    </div>
  );
}
