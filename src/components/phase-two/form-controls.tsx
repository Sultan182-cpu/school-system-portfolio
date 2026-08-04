import * as React from "react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | undefined;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-[var(--ink)]">
      <span>{label}</span>
      {children}
      {error ? (
        <span className="text-xs font-medium text-[var(--danger)]">{error}</span>
      ) : hint ? (
        <span className="text-xs font-normal text-[var(--ink-muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

export function Select({
  className,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-12 w-full rounded-xl border border-[var(--outline-strong)] bg-white px-4 text-sm shadow-sm focus:border-[var(--interactive)] focus:outline-none focus:ring-4 focus:ring-[rgb(8_120_179_/_0.12)] disabled:bg-[var(--surface-muted)]",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-28 w-full resize-y rounded-xl border border-[var(--outline-strong)] bg-white px-4 py-3 text-sm shadow-sm focus:border-[var(--interactive)] focus:outline-none focus:ring-4 focus:ring-[rgb(8_120_179_/_0.12)]",
        className,
      )}
      {...props}
    />
  );
}

export const inputClassName =
  "h-12 w-full rounded-xl border border-[var(--outline-strong)] bg-white px-4 text-sm shadow-sm focus:border-[var(--interactive)] focus:outline-none focus:ring-4 focus:ring-[rgb(8_120_179_/_0.12)]";
