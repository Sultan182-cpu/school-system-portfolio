"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <main className="grid min-h-screen place-items-center p-6">
          <section className="max-w-xl text-center">
            <h1>تعذر تشغيل الواجهة</h1>
            <p>حدث خطأ عام. لم تُعرض التفاصيل التقنية حفاظًا على الأمان.</p>
            <button type="button" onClick={reset}>
              المحاولة مرة أخرى
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
