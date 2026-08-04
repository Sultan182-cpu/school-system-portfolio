"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea, inputClassName } from "@/components/phase-two/form-controls";
import { initialActionState } from "@/features/phase-two/types";
import { updateFollowUpAction } from "@/features/phase-four-a/actions";
import type { FollowUpCategoryOption } from "@/features/phase-four-a/types";
import { priorityLabels, visibilityLabels } from "@/features/phase-four-a/types";

type Props = {
  followUp: {
    id: string;
    version: number;
    category_id: string;
    title: string;
    summary: string;
    priority: string;
    visibility: string;
    due_at: string | null;
    next_action_at: string | null;
    target_type: "student" | "staff";
  };
  categories: FollowUpCategoryOption[];
  canManageRestricted: boolean;
};

function localRiyadh(value: string | null) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function toIso(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value) return "";
  return new Date(`${value}:00+03:00`).toISOString();
}

export function FollowUpUpdateForm({ followUp, categories, canManageRestricted }: Props) {
  const [state, formAction] = useActionState(updateFollowUpAction, initialActionState);
  const [pending, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty && state.status !== "success") event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, state.status]);
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const source = new FormData(event.currentTarget);
    const payload = {
      follow_up_id: followUp.id,
      expected_version: followUp.version,
      category_id: source.get("category_id"),
      title: source.get("title"),
      summary: source.get("summary"),
      priority: source.get("priority"),
      visibility: source.get("visibility"),
      due_at: toIso(source.get("due_at")),
      next_action_at: toIso(source.get("next_action_at")),
    };
    const formData = new FormData();
    formData.set("payload", JSON.stringify(payload));
    startTransition(() => formAction(formData));
  };
  const allowedCategories = categories.filter((item) => item.scope === "both" || item.scope === followUp.target_type);
  return (
    <form onSubmit={submit} onInput={() => setDirty(true)} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="التصنيف"><Select name="category_id" defaultValue={followUp.category_id}>{allowedCategories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</Select></Field>
        <Field label="الأولوية"><Select name="priority" defaultValue={followUp.priority}>{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label="مستوى الرؤية"><Select name="visibility" defaultValue={followUp.visibility}>{Object.entries(visibilityLabels).map(([value, label]) => <option key={value} value={value} disabled={value === "restricted" && !canManageRestricted}>{label}</option>)}</Select></Field>
        <Field label="الموعد المستهدف"><input name="due_at" type="datetime-local" className={inputClassName} defaultValue={localRiyadh(followUp.due_at)} /></Field>
        <Field label="الخطوة القادمة"><input name="next_action_at" type="datetime-local" className={inputClassName} defaultValue={localRiyadh(followUp.next_action_at)} /></Field>
      </div>
      <Field label="العنوان"><input name="title" className={inputClassName} defaultValue={followUp.title} maxLength={160} required /></Field>
      <Field label="الملخص"><Textarea name="summary" defaultValue={followUp.summary} maxLength={1000} required /></Field>
      {state.status !== "idle" ? <div role={state.status === "error" ? "alert" : "status"} className={state.status === "error" ? "rounded-xl bg-[var(--danger-soft)] p-3 text-sm font-semibold text-[var(--danger)]" : "rounded-xl bg-[var(--success-soft)] p-3 text-sm font-semibold text-[var(--success)]"}>{state.message}</div> : null}
      <Button type="submit" disabled={pending} className="w-full sm:w-fit">{pending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}{pending ? "جارٍ الحفظ..." : "حفظ التعديلات"}</Button>
    </form>
  );
}
