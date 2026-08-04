"use client";
import { useActionState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { inspectionSchema } from "@/features/phase-four-b/schemas";
import { createInspectionAction } from "@/features/phase-four-b/actions";
import { initialActionState } from "@/features/phase-two/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import type { z } from "zod";

type Values = z.infer<typeof inspectionSchema>;
export function NewInspectionForm({
  templates,
  locations,
  members,
}: {
  templates: { id: string; name: string; version: number }[];
  locations: { id: string; name: string }[];
  members: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(
    createInspectionAction,
    initialActionState,
  );
  const ref = useRef<HTMLFormElement>(null);
  const {
    register,
    formState: { errors, isDirty },
    handleSubmit,
  } = useForm<Values>({
    resolver: zodResolver(inspectionSchema),
    defaultValues: {
      inspection_type: "scheduled",
      priority: "medium",
      notes: "",
      scheduled_for: null,
    },
  });
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (isDirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);
  return (
    <form
      ref={ref}
      action={action}
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit(() => {
          if (ref.current) action(new FormData(ref.current));
        })(event);
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <Field label="عنوان الجولة" error={errors.title?.message}>
        <Input {...register("title")} maxLength={160} />
      </Field>
      <Field label="القالب" error={errors.template_id?.message}>
        <Select {...register("template_id")}>
          <option value="">اختر قالبًا نشطًا</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} — نسخة {t.version}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="الموقع" error={errors.location_id?.message}>
        <Select {...register("location_id")}>
          <option value="">اختر موقعًا نشطًا</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="المسؤول" error={errors.assigned_to?.message}>
        <Select {...register("assigned_to")}>
          <option value="">اختر عضوًا فعالًا</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="النوع">
        <Select {...register("inspection_type")}>
          <option value="scheduled">مجدولة</option>
          <option value="ad_hoc">طارئة</option>
          <option value="follow_up">متابعة</option>
        </Select>
      </Field>
      <Field label="الأولوية">
        <Select {...register("priority")}>
          <option value="low">منخفضة</option>
          <option value="medium">متوسطة</option>
          <option value="high">عالية</option>
          <option value="urgent">عاجلة</option>
        </Select>
      </Field>
      <Field label="الموعد">
        <Input type="datetime-local" name="scheduled_for" />
      </Field>
      <Field label="ملاحظة إدارية">
        <Textarea {...register("notes")} maxLength={1000} />
      </Field>
      {state.status !== "idle" ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={
            state.status === "error"
              ? "text-sm font-semibold text-[var(--danger)]"
              : "text-sm font-semibold text-[var(--success)]"
          }
        >
          {state.message}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <Button disabled={pending} type="submit">
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {pending ? "جارٍ الجدولة..." : "إنشاء الجولة ونسخ العناصر"}
        </Button>
      </div>
    </form>
  );
}
