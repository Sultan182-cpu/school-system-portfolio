"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { School } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { navigationItems } from "@/constants/navigation";
import { hasPermission } from "@/lib/permissions/permissions";
import { cn } from "@/lib/utils";
import type { AppContext } from "@/types/auth";
import { releaseInfo } from "@/constants/release";

export function SidebarContent({
  context,
  onNavigate,
}: {
  context: AppContext;
  onNavigate?: (() => void) | undefined;
}) {
  const pathname = usePathname();
  const items = navigationItems.filter(
    (item) => !item.permission || hasPermission(context, item.permission),
  );

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-[var(--outline)] px-5 py-5">
        <BrandMark />
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-[var(--surface-soft)] p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[var(--primary)] shadow-sm">
            <School aria-hidden="true" className="size-5" />
          </span>
          <span className="min-w-0">
            <small className="block text-[11px] font-semibold text-[var(--ink-muted)]">
              المدرسة النشطة
            </small>
            <strong className="block truncate text-sm text-[var(--primary)]">
              {context.activeSchool.name}
            </strong>
          </span>
        </div>
      </div>

      <nav aria-label="التنقل الرئيسي" className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {items.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  {...(onNavigate ? { onClick: onNavigate } : {})}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--primary)]",
                    active &&
                      "bg-[var(--primary-soft)] font-semibold text-[var(--primary)]",
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 start-0 w-1 rounded-full bg-[var(--primary)]"
                    />
                  ) : null}
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-[var(--outline)] px-5 py-4 text-xs leading-6 text-[var(--ink-muted)]">
        <p>الإصدار المرشح {releaseInfo.version}</p>
        <p>{releaseInfo.milestone}</p>
      </div>
    </div>
  );
}
