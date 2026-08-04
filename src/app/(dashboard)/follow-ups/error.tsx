"use client";

import { Button } from "@/components/ui/button";

export default function FollowUpsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="surface-card mx-auto max-w-xl p-8 text-center"><h2 className="text-xl font-bold text-[var(--danger)]">تعذر تحميل المتابعات</h2><p className="mt-2 text-sm text-[var(--ink-muted)]">لم تُعرض تفاصيل تقنية. أعد المحاولة أو ارجع لاحقًا.</p><Button className="mt-5" onClick={reset}>إعادة المحاولة</Button></div>;
}
