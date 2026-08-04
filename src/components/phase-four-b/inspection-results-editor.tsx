"use client";
import { useActionState, useMemo, useState } from "react";
import { ActionForm } from "@/components/phase-two/action-form";
import { Select, Textarea, Field } from "@/components/phase-two/form-controls";
import { Button } from "@/components/ui/button";
import { initialActionState } from "@/features/phase-two/types";
import {
  saveInspectionResultsAction,
  submitInspectionAction,
} from "@/features/phase-four-b/actions";
type Item = {
  id: string;
  title: string;
  description: string | null;
  guidance: string | null;
  required: boolean;
  sequence: number;
  default_severity: string;
  result: string | null;
  finding_summary: string | null;
  not_applicable_reason: string | null;
};
const emptyValue = {
  result: "",
  finding_summary: "",
  not_applicable_reason: "",
};
export function InspectionResultsEditor({
  inspectionId,
  version,
  items,
}: {
  inspectionId: string;
  version: number;
  items: Item[];
}) {
  const [values, setValues] = useState<Record<string, typeof emptyValue>>(() =>
    Object.fromEntries(
      items.map((i) => [
        i.id,
        {
          result: i.result ?? "",
          finding_summary: i.finding_summary ?? "",
          not_applicable_reason: i.not_applicable_reason ?? "",
        },
      ]),
    ),
  );
  const [state, action, pending] = useActionState(
    saveInspectionResultsAction,
    initialActionState,
  );
  const payload = useMemo(
    () =>
      items
        .map((i) => ({ id: i.id, ...(values[i.id] ?? emptyValue) }))
        .filter((i) => i.result),
    [items, values],
  );
  const change = (id: string, key: keyof typeof emptyValue, value: string) =>
    setValues((v) => ({
      ...v,
      [id]: { ...(v[id] ?? emptyValue), [key]: value },
    }));
  return (
    <div className="grid gap-4">
      <form action={action} className="grid gap-4">
        <input type="hidden" name="id" value={inspectionId} />
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="results" value={JSON.stringify(payload)} />
        {items.map((item) => {
          const value = values[item.id] ?? emptyValue;
          return (
            <article key={item.id} className="rounded-xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    البند {item.sequence} · الشدة المقترحة{" "}
                    {item.default_severity}
                  </span>
                  <h3 className="mt-1 font-bold">
                    {item.title}
                    {item.required ? " *" : ""}
                  </h3>
                  {item.description ? (
                    <p className="mt-1 text-sm text-[var(--ink-muted)]">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <Field label="النتيجة">
                  <Select
                    value={value.result}
                    onChange={(e) => change(item.id, "result", e.target.value)}
                  >
                    <option value="">اختر النتيجة</option>
                    <option value="compliant">سليم</option>
                    <option value="needs_attention">يحتاج متابعة</option>
                    <option value="hazard">خطر</option>
                    <option value="not_applicable">لا ينطبق</option>
                  </Select>
                </Field>
                {["needs_attention", "hazard"].includes(value.result) ? (
                  <Field label="ملخص الملاحظة">
                    <Textarea
                      value={value.finding_summary}
                      onChange={(e) =>
                        change(item.id, "finding_summary", e.target.value)
                      }
                      maxLength={800}
                    />
                  </Field>
                ) : null}
                {value.result === "not_applicable" ? (
                  <Field label="سبب عدم الانطباق">
                    <Textarea
                      value={value.not_applicable_reason}
                      onChange={(e) =>
                        change(item.id, "not_applicable_reason", e.target.value)
                      }
                      maxLength={300}
                    />
                  </Field>
                ) : null}
              </div>
            </article>
          );
        })}
        {state.status !== "idle" ? (
          <p role={state.status === "error" ? "alert" : "status"}>
            {state.message}
          </p>
        ) : null}
        <Button disabled={pending}>حفظ المسودة دفعة واحدة</Button>
      </form>
      <ActionForm action={submitInspectionAction} submitLabel="إرسال للمراجعة">
        <input type="hidden" name="id" value={inspectionId} />
        <input type="hidden" name="version" value={version} />
        <p className="text-sm text-[var(--ink-muted)]">
          تأكد من حفظ آخر التغييرات أولًا؛ الإرسال يقفل النتائج.
        </p>
      </ActionForm>
    </div>
  );
}
