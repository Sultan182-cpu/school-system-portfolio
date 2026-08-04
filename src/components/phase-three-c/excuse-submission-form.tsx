"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/phase-two/form-controls";
import { submitExcuseAction } from "@/features/phase-three-c/actions";
import { initialActionState } from "@/features/phase-two/types";

export function ExcuseSubmissionForm({
  candidates,
}: {
  candidates: Array<{ id: string; label: string }>;
}) {
  const [state, action, pending] = useActionState(
    submitExcuseAction,
    initialActionState,
  );
  const [entryId, setEntryId] = useState(candidates[0]?.id ?? "");
  const [reason, setReason] = useState("");
  return (
    <form action={action} className="surface-card grid gap-4 p-4 sm:p-5">
      <div>
        <h2 className="font-bold text-[var(--primary)]">إرسال عذر جديد</h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          الإدخالات المرسلة أو المعتمدة غير الحاضرة فقط.
        </p>
      </div>
      <Select value={entryId} onChange={(event) => setEntryId(event.target.value)} aria-label="إدخال الحضور">
        {candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}
      </Select>
      <Textarea
        value={reason}
        minLength={3}
        maxLength={500}
        onChange={(event) => setReason(event.target.value)}
        placeholder="سبب تشغيلي مختصر؛ تجنب البيانات الطبية الحساسة"
      />
      <input
        type="hidden"
        name="payload"
        value={JSON.stringify({ entry_id: entryId, reason })}
      />
      <Button type="submit" disabled={pending || reason.trim().length < 3} className="sm:w-fit">
        {pending ? "جارٍ الإرسال..." : "إرسال للمراجعة"}
      </Button>
      {state.status !== "idle" ? (
        <p role={state.status === "error" ? "alert" : "status"} className={state.status === "error" ? "text-sm font-semibold text-[var(--danger)]" : "text-sm font-semibold text-[var(--success)]"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
