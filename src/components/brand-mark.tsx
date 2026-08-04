import { BookOpenCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--primary)] text-white shadow-sm">
        <BookOpenCheck aria-hidden="true" className="size-6" />
      </span>
      {!compact && (
        <span>
          <strong className="block text-lg font-bold text-[var(--primary)]">
            نظام المتابعة المدرسية
          </strong>
          <small className="block text-xs text-[var(--ink-muted)]">
            إدارة تعليمية أكثر وضوحًا
          </small>
        </span>
      )}
    </div>
  );
}
