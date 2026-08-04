"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  X,
} from "lucide-react";
import { SidebarContent } from "./sidebar-content";
import { navigationByPath } from "@/constants/navigation";
import { logoutAction } from "@/features/auth/actions";
import { setActiveSchoolAction } from "@/features/schools/actions";
import type { AppContext } from "@/types/auth";

function initials(name: string) {
  return name
    .split(/\s+/u)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

function pageTitle(pathname: string) {
  const exact = navigationByPath[pathname];
  if (exact) {
    return exact.label;
  }
  return "نظام المتابعة المدرسية";
}

function AccountMenu({ context }: { context: AppContext }) {
  return (
    <DropdownMenu.Root dir="rtl">
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 text-start hover:bg-[var(--surface-soft)]"
          aria-label="فتح قائمة الحساب"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-xs font-bold text-white">
            {initials(context.user.fullName)}
          </span>
          <span className="hidden min-w-0 md:block">
            <strong className="block max-w-36 truncate text-sm">
              {context.user.fullName}
            </strong>
            <small className="block max-w-36 truncate text-[11px] text-[var(--ink-muted)]">
              {context.roleNames[0] ?? "عضو مدرسة"}
            </small>
          </span>
          <ChevronDown
            aria-hidden="true"
            className="hidden size-4 text-[var(--ink-muted)] md:block"
          />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-[var(--z-overlay)] w-64 rounded-2xl border border-[var(--outline)] bg-white p-2 shadow-[var(--shadow-floating)]"
        >
          <div className="px-3 py-3">
            <p className="truncate text-sm font-semibold">
              {context.user.fullName}
            </p>
            <p className="mt-1 truncate text-xs text-[var(--ink-muted)]">
              {context.user.email}
            </p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-[var(--outline)]" />
          <DropdownMenu.Item asChild>
            <Link
              href="/settings"
              className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm outline-none hover:bg-[var(--surface-soft)] focus:bg-[var(--surface-soft)]"
            >
              <Settings aria-hidden="true" className="size-4" />
              إعدادات الحساب
            </Link>
          </DropdownMenu.Item>
          <form action={logoutAction}>
            <DropdownMenu.Item asChild>
              <button
                type="submit"
                className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-xl px-3 text-sm text-[var(--danger)] outline-none hover:bg-[var(--danger-soft)] focus:bg-[var(--danger-soft)]"
              >
                <LogOut aria-hidden="true" className="size-4" />
                تسجيل الخروج
              </button>
            </DropdownMenu.Item>
          </form>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function SchoolMenu({ context }: { context: AppContext }) {
  if (context.schools.length < 2) {
    return (
      <div className="hidden max-w-56 min-w-0 items-center gap-2 rounded-xl border border-[var(--outline)] bg-white px-3 py-2 text-sm lg:flex">
        <span className="truncate">{context.activeSchool.name}</span>
      </div>
    );
  }

  return (
    <DropdownMenu.Root dir="rtl">
      <DropdownMenu.Trigger className="hidden min-h-10 max-w-56 items-center gap-2 rounded-xl border border-[var(--outline)] bg-white px-3 text-sm lg:flex">
        <span className="truncate">{context.activeSchool.name}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={8}
          className="z-[var(--z-overlay)] w-72 rounded-2xl border border-[var(--outline)] bg-white p-2 shadow-[var(--shadow-floating)]"
        >
          <DropdownMenu.Label className="px-3 py-2 text-xs font-semibold text-[var(--ink-muted)]">
            تغيير المدرسة النشطة
          </DropdownMenu.Label>
          {context.schools.map((school) => (
            <form action={setActiveSchoolAction} key={school.id}>
              <input type="hidden" name="schoolId" value={school.id} />
              <DropdownMenu.Item asChild>
                <button
                  type="submit"
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl px-3 text-start text-sm outline-none hover:bg-[var(--surface-soft)] focus:bg-[var(--surface-soft)]"
                >
                  <span>{school.name}</span>
                  {school.id === context.activeSchool.id ? (
                    <span className="text-xs font-semibold text-[var(--success)]">
                      نشطة
                    </span>
                  ) : null}
                </button>
              </DropdownMenu.Item>
            </form>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function AppShell({
  context,
  children,
}: {
  context: AppContext;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const title = pageTitle(pathname);
  const isStaging = process.env.NEXT_PUBLIC_DEPLOYMENT_ENV === "staging";

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 start-0 z-[var(--z-sticky)] hidden w-[var(--sidebar-width)] border-e border-[var(--outline)] lg:block">
        <SidebarContent context={context} />
      </aside>

      <div className="dashboard-main">
        <header className="sticky top-0 z-[var(--z-sticky)] flex h-[var(--header-height)] items-center justify-between gap-4 border-b border-[var(--outline)] bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  className="grid size-11 shrink-0 place-items-center rounded-xl text-[var(--primary)] hover:bg-[var(--primary-soft)] lg:hidden"
                  aria-label="فتح القائمة الرئيسية"
                >
                  <Menu aria-hidden="true" className="size-6" />
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[var(--z-drawer)] bg-[#111827]/45 backdrop-blur-[2px]" />
                <Dialog.Content
                  dir="rtl"
                  aria-describedby={undefined}
                  className="fixed inset-y-0 start-0 z-[var(--z-overlay)] w-[min(88vw,320px)] border-e border-[var(--outline)] bg-white shadow-[var(--shadow-floating)] outline-none"
                >
                  <Dialog.Title className="sr-only">
                    القائمة الرئيسية
                  </Dialog.Title>
                  <Dialog.Close
                    className="absolute end-3 top-3 z-10 grid size-10 place-items-center rounded-xl bg-white text-[var(--ink-muted)] shadow-sm hover:bg-[var(--surface-soft)]"
                    aria-label="إغلاق القائمة"
                  >
                    <X aria-hidden="true" className="size-5" />
                  </Dialog.Close>
                  <SidebarContent
                    context={context}
                    onNavigate={() => setDrawerOpen(false)}
                  />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>

            <div className="min-w-0">
              <p className="truncate text-base font-bold text-[var(--primary)] sm:text-lg">
                {title}
              </p>
              <nav
                aria-label="مسار الصفحة"
                className="hidden text-xs text-[var(--ink-muted)] sm:block"
              >
                <Link href="/dashboard" className="hover:underline">
                  الرئيسية
                </Link>
                {pathname !== "/dashboard" ? <span> / {title}</span> : null}
              </nav>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <SchoolMenu context={context} />
            <div className="relative hidden xl:block">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-[var(--ink-muted)]"
              />
              <input
                type="search"
                placeholder="البحث — قريبًا"
                readOnly
                aria-label="البحث غير متاح في المرحلة الحالية"
                className="h-10 w-52 rounded-xl border border-[var(--outline)] bg-[var(--surface-soft)] pe-10 ps-3 text-sm placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <button
              type="button"
              disabled
              title="الإشعارات ستتاح في مرحلة لاحقة"
              aria-label="الإشعارات غير متاحة حاليًا"
              className="relative grid size-11 place-items-center rounded-xl text-[var(--ink-muted)] disabled:opacity-60"
            >
              <Bell aria-hidden="true" className="size-5" />
            </button>
            <AccountMenu context={context} />
          </div>
        </header>

        {isStaging ? (
          <div className="border-b border-amber-300 bg-amber-50 px-5 py-2 text-center text-xs font-bold text-amber-950">
            بيئة تجريبية — لا تدخل بيانات حقيقية
          </div>
        ) : null}

        {context.preview ? (
          <div className="border-b border-[#b9dcef] bg-[var(--info-soft)] px-5 py-2 text-center text-xs font-semibold text-[var(--interactive)]">
            وضع معاينة محلي — البيانات الظاهرة تجريبية ولا تمثل سجلات حقيقية.
          </div>
        ) : null}

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
