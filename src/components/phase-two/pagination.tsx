import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pageCount,
  total,
  pathname,
  searchParams,
  pageKey = "page",
}: {
  page: number;
  pageCount: number;
  total: number;
  pathname: string;
  searchParams: Record<string, string>;
  pageKey?: string;
}) {
  if (pageCount <= 1) {
    return (
      <p className="text-sm text-[var(--ink-muted)]">
        إجمالي النتائج: {total.toLocaleString("ar-SA")}
      </p>
    );
  }
  const hrefFor = (target: number) => {
    const params = new URLSearchParams(searchParams);
    params.set(pageKey, String(target));
    return `${pathname}?${params.toString()}`;
  };
  const pages = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) => Math.max(1, Math.min(pageCount - 4, page - 2)) + index,
  ).filter((value) => value <= pageCount);

  return (
    <nav
      aria-label="ترقيم الصفحات"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-[var(--ink-muted)]">
        {total.toLocaleString("ar-SA")} نتيجة
      </p>
      <div className="flex items-center gap-1">
        <Link
          href={hrefFor(Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn(
            "grid size-10 place-items-center rounded-xl border bg-white",
            page <= 1 && "pointer-events-none opacity-40",
          )}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
          <span className="sr-only">الصفحة السابقة</span>
        </Link>
        {pages.map((value) => (
          <Link
            key={value}
            href={hrefFor(value)}
            aria-current={value === page ? "page" : undefined}
            className={cn(
              "grid size-10 place-items-center rounded-xl border bg-white text-sm font-semibold",
              value === page && "border-[var(--primary)] bg-[var(--primary)] text-white",
            )}
          >
            {value.toLocaleString("ar-SA")}
          </Link>
        ))}
        <Link
          href={hrefFor(Math.min(pageCount, page + 1))}
          aria-disabled={page >= pageCount}
          className={cn(
            "grid size-10 place-items-center rounded-xl border bg-white",
            page >= pageCount && "pointer-events-none opacity-40",
          )}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span className="sr-only">الصفحة التالية</span>
        </Link>
      </div>
    </nav>
  );
}
