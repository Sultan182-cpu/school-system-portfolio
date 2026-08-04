import { Badge } from "@/components/ui/badge";

export function PageHeader({
  eyebrow,
  title,
  description,
  preview = false,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  preview?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 text-sm font-semibold text-[var(--interactive)]">
            {eyebrow}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-[var(--primary)] sm:text-3xl">
            {title}
          </h1>
          {preview ? <Badge variant="info">بيانات تجريبية</Badge> : null}
        </div>
        <p className="mt-2 max-w-3xl leading-7 text-[var(--ink-muted)]">
          {description}
        </p>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
      ) : null}
    </header>
  );
}
