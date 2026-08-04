"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { initialActionState, type ActionState } from "@/features/phase-two/types";

export function ActionForm({
  action,
  children,
  submitLabel = "حفظ",
  className,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty && state.status !== "success") event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, state.status]);

  return (
    <form
      ref={formRef}
      action={formAction}
      onInput={() => setDirty(true)}
      className={className}
    >
      {children}
      {state.status !== "idle" ? (
        <div
          role={state.status === "error" ? "alert" : "status"}
          className={
            state.status === "error"
              ? "rounded-xl bg-[var(--danger-soft)] p-3 text-sm font-semibold text-[var(--danger)]"
              : "rounded-xl bg-[var(--success-soft)] p-3 text-sm font-semibold text-[var(--success)]"
          }
        >
          {state.message}
        </div>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : null}
        {pending ? "جارٍ الحفظ..." : submitLabel}
      </Button>
    </form>
  );
}
