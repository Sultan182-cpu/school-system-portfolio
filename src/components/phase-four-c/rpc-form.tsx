"use client";

import { useActionState } from "react";
import { Select, Textarea } from "@/components/phase-two/form-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { rpcAction } from "@/features/phase-four-c/actions";
import type { ActionState } from "@/features/phase-two/types";

const initial: ActionState = { status: "idle", message: "" };

type RpcField = {
  name: string;
  label: string;
  type?: string;
  options?: [string, string][];
  required?: boolean;
};

export function RpcForm({
  id,
  version,
  rpc,
  action,
  label,
  summary = true,
  fields = [],
}: {
  id: string;
  version: number;
  rpc: string;
  action?: string;
  label: string;
  summary?: boolean;
  fields?: RpcField[];
}) {
  const [state, run, pending] = useActionState(rpcAction, initial);
  return (
    <form action={run} className="grid gap-3 rounded-xl border p-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="rpc" value={rpc} />
      <input type="hidden" name="action" value={action} />
      {fields.map((field) => (
        <Label key={field.name}>
          {field.label}
          {field.options ? (
            <Select name={field.name} required={field.required}>
              {field.options.map(([value, optionLabel]) => (
                <option key={value} value={value}>{optionLabel}</option>
              ))}
            </Select>
          ) : (
            <Input name={field.name} type={field.type ?? "text"} required={field.required} />
          )}
        </Label>
      ))}
      {summary ? (
        <Label>
          ملاحظة أو مبرر
          <Textarea name="summary" rows={2} required />
        </Label>
      ) : null}
      <Button size="sm" disabled={pending}>{pending ? "جارٍ التنفيذ…" : label}</Button>
      {state.message ? (
        <p role="status" className={`text-xs ${state.status === "error" ? "text-red-700" : "text-emerald-700"}`}>{state.message}</p>
      ) : null}
    </form>
  );
}
