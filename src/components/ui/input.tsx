import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "h-12 w-full rounded-xl border border-[var(--outline-strong)] bg-white px-4 text-base text-[var(--ink)] shadow-sm transition placeholder:text-[#8a8f9e] hover:border-[#9299aa] focus:border-[var(--interactive)] focus:outline-none focus:ring-4 focus:ring-[rgb(8_120_179_/_0.12)] disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-70",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
