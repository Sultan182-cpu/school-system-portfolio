"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Archive, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ConfirmArchive({
  id,
  kind,
  action,
  requireReason = false,
  label = "أرشفة",
  hiddenFields,
}: {
  id: string;
  kind?: string;
  action: (formData: FormData) => void | Promise<void>;
  requireReason?: boolean;
  label?: string;
  hiddenFields?: Record<string, string>;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button type="button" variant="ghost" size="sm">
          <Archive aria-hidden="true" className="size-4" />
          {label}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[var(--z-drawer)] bg-[#111827]/45" />
        <Dialog.Content
          dir="rtl"
          className="fixed left-1/2 top-1/2 z-[var(--z-overlay)] w-[min(92vw,460px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-white p-6 shadow-[var(--shadow-floating)]"
        >
          <Dialog.Close
            className="absolute end-4 top-4 grid size-9 place-items-center rounded-lg hover:bg-[var(--surface-soft)]"
            aria-label="إغلاق"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
          <Dialog.Title className="text-xl font-bold text-[var(--primary)]">
            تأكيد الأرشفة
          </Dialog.Title>
          <Dialog.Description className="mt-3 leading-7 text-[var(--ink-muted)]">
            سيُخفى السجل من القوائم الافتراضية مع الاحتفاظ بجميع العلاقات
            والتاريخ. لا يمكن التراجع تلقائيًا عن هذا الإجراء.
          </Dialog.Description>
          <form action={action} className="mt-5 grid gap-4">
            <input type="hidden" name="id" value={id} />
            {kind ? <input type="hidden" name="kind" value={kind} /> : null}
            {Object.entries(hiddenFields ?? {}).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            {requireReason ? (
              <label className="grid gap-2 text-sm font-semibold">
                سبب الأرشفة
                <textarea
                  name="reason"
                  required
                  minLength={3}
                  maxLength={80}
                  className="min-h-24 rounded-xl border px-3 py-2"
                />
              </label>
            ) : null}
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  إلغاء
                </Button>
              </Dialog.Close>
              <Button type="submit" variant="danger">
                تأكيد الأرشفة
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
