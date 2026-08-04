"use client";

import { Button } from "@/components/ui/button";
import { StatePanel } from "@/components/feedback/states";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-5 py-10">
      <StatePanel
        variant="error"
        className="w-full"
        title="حدث خطأ غير متوقع"
        description="تعذر إكمال الطلب بأمان. حاول مرة أخرى، وإن استمرت المشكلة فتواصل مع مسؤول النظام."
      />
      <Button type="button" className="-mt-20" onClick={reset}>
        المحاولة مرة أخرى
      </Button>
    </main>
  );
}
