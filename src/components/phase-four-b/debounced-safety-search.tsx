"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";

export function DebouncedSafetySearch({
  initialValue,
  label,
  placeholder = "البحث بالاسم أو الرقم",
}: {
  initialValue: string;
  label: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialValue);
  const currentQuery = searchParams.get("q") ?? "";

  useEffect(() => {
    if (value === currentQuery) return;
    const timeout = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      const normalized = value.trim();
      if (normalized) next.set("q", normalized);
      else next.delete("q");
      next.delete("page");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [currentQuery, pathname, router, searchParams, value]);

  return (
    <Input
      name="q"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      placeholder={placeholder}
      aria-label={label}
      maxLength={80}
    />
  );
}
