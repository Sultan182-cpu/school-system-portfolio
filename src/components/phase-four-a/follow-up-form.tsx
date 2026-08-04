"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { LoaderCircle, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea, inputClassName } from "@/components/phase-two/form-controls";
import { initialActionState } from "@/features/phase-two/types";
import { createFollowUpAction } from "@/features/phase-four-a/actions";
import {
  createFollowUpSchema,
  type CreateFollowUpInput,
} from "@/features/phase-four-a/schemas";
import type {
  FollowUpCategoryOption,
  FollowUpOption,
} from "@/features/phase-four-a/types";
import { priorityLabels, visibilityLabels } from "@/features/phase-four-a/types";

type Props = {
  categories: FollowUpCategoryOption[];
  students: FollowUpOption[];
  staff: FollowUpOption[];
  members: FollowUpOption[];
  canCreateRestricted: boolean;
  initialTargetType?: "student" | "staff";
  initialTargetId?: string;
};

function toIso(value: string) {
  return value ? new Date(value).toISOString() : "";
}

export function FollowUpForm({
  categories,
  students,
  staff,
  members,
  canCreateRestricted,
  initialTargetType = "student",
  initialTargetId = "",
}: Props) {
  const [state, formAction] = useActionState(createFollowUpAction, initialActionState);
  const [pending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);
  const form = useForm<CreateFollowUpInput>({
    resolver: zodResolver(createFollowUpSchema),
    defaultValues: {
      target_type: initialTargetType,
      student_id: initialTargetType === "student" ? initialTargetId : "",
      staff_id: initialTargetType === "staff" ? initialTargetId : "",
      category_id: "",
      title: "",
      summary: "",
      priority: "medium",
      visibility: "standard",
      owner_member_id: "",
      collaborator_member_ids: [],
      due_at: "",
      next_action_at: "",
      initial_comment: "",
    },
  });
  const targetType = useWatch({ control: form.control, name: "target_type" });
  const isDirty = form.formState.isDirty && !submitted;
  const visibleCategories = useMemo(
    () => categories.filter((category) => category.scope === "both" || category.scope === targetType),
    [categories, targetType],
  );

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (isDirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  useEffect(() => {
    form.setValue(targetType === "student" ? "staff_id" : "student_id", "", {
      shouldDirty: false,
    });
    const selectedCategory = categories.find((item) => item.id === form.getValues("category_id"));
    if (selectedCategory && selectedCategory.scope !== "both" && selectedCategory.scope !== targetType) {
      form.setValue("category_id", "", { shouldValidate: true });
    }
  }, [categories, form, targetType]);

  const submit = form.handleSubmit((values) => {
    const payload = {
      ...values,
      student_id: values.target_type === "student" ? values.student_id : "",
      staff_id: values.target_type === "staff" ? values.staff_id : "",
      due_at: toIso(String(values.due_at ?? "")),
      next_action_at: toIso(String(values.next_action_at ?? "")),
    };
    const formData = new FormData();
    formData.set("payload", JSON.stringify(payload));
    setSubmitted(true);
    startTransition(() => formAction(formData));
  });

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نوع الهدف" error={form.formState.errors.target_type?.message}>
          <Select {...form.register("target_type")}>
            <option value="student">طالب</option>
            <option value="staff">معلم أو موظف</option>
          </Select>
        </Field>
        {targetType === "student" ? (
          <Field label="الطالب" error={form.formState.errors.student_id?.message}>
            <Select {...form.register("student_id")}>
              <option value="">اختر الطالب</option>
              {students.map((student) => <option key={student.id} value={student.id}>{student.label}</option>)}
            </Select>
          </Field>
        ) : (
          <Field label="المعلم أو الموظف" error={form.formState.errors.staff_id?.message}>
            <Select {...form.register("staff_id")}>
              <option value="">اختر الموظف</option>
              {staff.map((employee) => <option key={employee.id} value={employee.id}>{employee.label}</option>)}
            </Select>
          </Field>
        )}
        <Field label="التصنيف" error={form.formState.errors.category_id?.message}>
          <Select {...form.register("category_id")}>
            <option value="">اختر التصنيف الموافق للهدف</option>
            {visibleCategories.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
          </Select>
        </Field>
        <Field label="الأولوية" error={form.formState.errors.priority?.message}>
          <Select {...form.register("priority")}>
            {Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
      </div>

      <Field label="عنوان المتابعة" error={form.formState.errors.title?.message}>
        <input className={inputClassName} maxLength={160} autoComplete="off" {...form.register("title")} />
      </Field>
      <Field label="ملخص مختصر" error={form.formState.errors.summary?.message} hint="لا تدخل بيانات طبية أو كلمات مرور أو اتهامات غير موثقة.">
        <Textarea maxLength={1000} {...form.register("summary")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="مستوى الرؤية" error={form.formState.errors.visibility?.message}>
          <Select {...form.register("visibility")}>
            {Object.entries(visibilityLabels).map(([value, label]) => (
              <option key={value} value={value} disabled={value === "restricted" && !canCreateRestricted}>{label}</option>
            ))}
          </Select>
        </Field>
        <Field label="المسؤول الأساسي" error={form.formState.errors.owner_member_id?.message}>
          <Select {...form.register("owner_member_id")}>
            <option value="">اختر مسؤولًا فعالًا</option>
            {members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}
          </Select>
        </Field>
        <Field label="المتعاونون" error={form.formState.errors.collaborator_member_ids?.message} hint="يمكن اختيار أكثر من عضو؛ لا يتغير المسؤول الأساسي.">
          <select multiple className="min-h-32 w-full rounded-xl border border-[var(--outline-strong)] bg-white p-3 text-sm" {...form.register("collaborator_member_ids")}>
            {members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}
          </select>
        </Field>
        <div className="grid gap-4">
          <Field label="الموعد المستهدف" error={form.formState.errors.due_at?.message}>
            <input type="datetime-local" className={inputClassName} {...form.register("due_at")} />
          </Field>
          <Field label="موعد الخطوة القادمة" error={form.formState.errors.next_action_at?.message}>
            <input type="datetime-local" className={inputClassName} {...form.register("next_action_at")} />
          </Field>
        </div>
      </div>

      <Field label="أول تحديث — اختياري" error={form.formState.errors.initial_comment?.message} hint="نص عادي فقط؛ لا HTML ولا مرفقات في هذه المرحلة.">
        <Textarea maxLength={2000} {...form.register("initial_comment")} />
      </Field>

      <div className="flex items-start gap-3 rounded-xl bg-[var(--warning-soft)] p-4 text-sm text-[var(--warning)]">
        <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <p>المتابعة المقيدة لا تظهر إلا لمن يملك صلاحية مستقلة، ولا يجوز استخدامها لتخزين بيانات طبية أو قانونية.</p>
      </div>
      {state.status === "error" ? <div role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm font-semibold text-[var(--danger)]">{state.message}</div> : null}
      <Button type="submit" disabled={pending} className="w-full sm:w-fit">
        {pending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
        {pending ? "جارٍ إنشاء المتابعة..." : "إنشاء المتابعة"}
      </Button>
    </form>
  );
}
