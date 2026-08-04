"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/phase-two/form-controls";
import { reviewExcuseAction } from "@/features/phase-three-b/actions";
import { initialActionState } from "@/features/phase-two/types";

export function ExcuseReviewForm({ excuseId }: { excuseId: string }) {
  const [state, action, pending] = useActionState(
    reviewExcuseAction,
    initialActionState,
  );
  const [note, setNote] = useState("");
  return (
    <form action={action} className="mt-4 grid gap-3 border-t pt-4">
      <Textarea
        aria-label="ملاحظة المراجعة"
        value={note}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
        placeholder="ملاحظة المراجعة؛ مطلوبة عند الرفض"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          name="payload"
          value={JSON.stringify({
            excuse_id: excuseId,
            decision: "approved",
            review_note: note || null,
          })}
          size="sm"
          disabled={pending}
        >
          قبول العذر
        </Button>
        <Button
          name="payload"
          value={JSON.stringify({
            excuse_id: excuseId,
            decision: "rejected",
            review_note: note || null,
          })}
          size="sm"
          variant="danger"
          disabled={pending || note.trim().length < 3}
        >
          رفض مع السبب
        </Button>
      </div>
      {state.status !== "idle" ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={state.status === "error"
            ? "text-sm font-semibold text-[var(--danger)]"
            : "text-sm font-semibold text-[var(--success)]"}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
