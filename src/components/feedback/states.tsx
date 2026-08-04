import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, Inbox, LoaderCircle, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const stateIcons = {
  empty: Inbox,
  error: AlertTriangle,
  unauthorized: ShieldX,
};

export function StatePanel({
  variant = "empty",
  title,
  description,
  action,
  children,
  className,
}: {
  variant?: keyof typeof stateIcons;
  title: string;
  description: string;
  action?: { href: string; label: string };
  children?: ReactNode;
  className?: string;
}) {
  const Icon = stateIcons[variant];
  return (
    <section
      className={cn(
        "surface-card flex min-h-72 flex-col items-center justify-center p-8 text-center",
        className,
      )}
    >
      <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
        <Icon aria-hidden="true" className="size-8" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-[var(--primary)]">{title}</h1>
      <p className="mt-3 max-w-xl leading-8 text-[var(--ink-muted)]">
        {description}
      </p>
      {action || children ? (
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {action ? (
            <Button asChild variant="outline">
              <Link href={action.href}>{action.label}</Link>
            </Button>
          ) : null}
          {children}
        </div>
      ) : null}
    </section>
  );
}

export function LoadingPanel() {
  return (
    <div
      role="status"
      className="surface-card flex min-h-72 items-center justify-center gap-3 p-8 text-[var(--ink-muted)]"
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-6 animate-spin text-[var(--interactive)]"
      />
      <span>جارٍ تحميل المساحة الآمنة...</span>
    </div>
  );
}
