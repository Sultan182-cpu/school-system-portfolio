"use client";

import { useActionState, useEffect, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Field, Select, Textarea, inputClassName } from "./form-controls";
import { createStudentAction } from "@/features/phase-two/actions";
import { createStudentSchema } from "@/features/phase-two/schemas";
import { initialActionState } from "@/features/phase-two/types";

type Values = {
  student_number: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string;
  nationality: string;
  status: string;
  notes: string;
  academic_year_id: string;
  education_stage_id: string;
  grade_level_id: string;
  classroom_id: string;
  enrolled_at: string;
  effective_from: string;
  guardian_mode: string;
  guardian_id: string;
  guardian_full_name: string;
  guardian_phone: string;
  guardian_email: string;
  relationship: string;
  can_receive_notifications: boolean;
  can_pick_up_student: boolean;
};

type Options = {
  years: Array<{ id: string; name: string; start_date: string; end_date: string }>;
  stages: Array<{ id: string; name: string }>;
  grades: Array<{ id: string; name: string; education_stage_id: string }>;
  classrooms: Array<{
    id: string;
    name: string;
    code: string;
    academic_year_id: string;
    grade_level_id: string;
  }>;
  guardians: Array<{ id: string; full_name: string; phone: string }>;
};

export function StudentForm({ options }: { options: Options }) {
  const router = useRouter();
  const [state, action, actionPending] = useActionState(
    createStudentAction,
    initialActionState,
  );
  const [transitionPending, startTransition] = useTransition();
  const today = new Date().toISOString().slice(0, 10);
  const defaultEnrollmentDate = options.years[0]?.start_date ?? today;
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isDirty },
  } = useForm<Values>({
    defaultValues: {
      status: "active",
      gender: "male",
      guardian_mode: "new",
      relationship: "father",
      enrolled_at: defaultEnrollmentDate,
      effective_from: defaultEnrollmentDate,
      can_receive_notifications: true,
      can_pick_up_student: false,
    },
  });
  const selectedYear = useWatch({ control, name: "academic_year_id" });
  const selectedStage = useWatch({ control, name: "education_stage_id" });
  const selectedGrade = useWatch({ control, name: "grade_level_id" });
  const guardianMode = useWatch({ control, name: "guardian_mode" });
  const availableClassrooms = useMemo(
    () =>
      options.classrooms.filter(
        (item) =>
          (!selectedYear || item.academic_year_id === selectedYear) &&
          (!selectedGrade || item.grade_level_id === selectedGrade),
      ),
    [options.classrooms, selectedGrade, selectedYear],
  );
  const availableGrades = useMemo(
    () =>
      options.grades.filter(
        (item) =>
          !selectedStage || item.education_stage_id === selectedStage,
      ),
    [options.grades, selectedStage],
  );

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (isDirty && state.status !== "success") event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, state.status]);

  useEffect(() => {
    if (state.status === "success" && state.redirectTo) {
      router.push(state.redirectTo);
    }
  }, [router, state]);

  const submit = (values: Values) => {
    const checked = createStudentSchema.safeParse(values);
    if (!checked.success) {
      for (const issue of checked.error.issues) {
        const field = String(issue.path[0]) as keyof Values;
        setError(field, { message: issue.message });
      }
      return;
    }
    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) {
      formData.set(key, typeof value === "boolean" ? String(value) : value);
    }
    startTransition(() => action(formData));
  };
  const pending = actionPending || transitionPending;
  const errorFor = (name: keyof Values) =>
    errors[name]?.message ?? state.fieldErrors?.[name]?.[0];

  return (
    <form onSubmit={handleSubmit(submit)} className="grid gap-6">
      <Card>
        <CardHeader>
          <h2 className="text-xl font-bold text-[var(--primary)]">البيانات الأساسية</h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            لا تُجمع الهوية الوطنية أو الصور أو البيانات الطبية في هذه المرحلة.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="الرقم الطلابي" error={errorFor("student_number")}><input className={inputClassName} {...register("student_number")} /></Field>
          <Field label="الاسم الأول" error={errorFor("first_name")}><input className={inputClassName} {...register("first_name")} /></Field>
          <Field label="الاسم الأوسط" error={errorFor("middle_name")}><input className={inputClassName} {...register("middle_name")} /></Field>
          <Field label="اسم العائلة" error={errorFor("last_name")}><input className={inputClassName} {...register("last_name")} /></Field>
          <Field label="الجنس" error={errorFor("gender")}><Select {...register("gender")}><option value="male">ذكر</option><option value="female">أنثى</option></Select></Field>
          <Field label="تاريخ الميلاد" error={errorFor("date_of_birth")}><input className={inputClassName} type="date" {...register("date_of_birth")} /></Field>
          <Field label="الجنسية" error={errorFor("nationality")}><input className={inputClassName} {...register("nationality")} /></Field>
          <Field label="الحالة" error={errorFor("status")}><Select {...register("status")}><option value="active">نشط</option><option value="transferred">منقول</option><option value="withdrawn">منسحب</option><option value="graduated">خريج</option><option value="suspended">موقوف</option></Select></Field>
          <Field label="ملاحظات داخلية" error={errorFor("notes")}><Textarea maxLength={1000} {...register("notes")} /></Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">التسجيل الأكاديمي</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">يتحقق الخادم وقاعدة البيانات من تطابق السنة والصف والفصل والسعة.</p></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="السنة الدراسية" error={errorFor("academic_year_id")}><Select {...register("academic_year_id")}><option value="">اختر السنة</option>{options.years.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></Field>
          <Field label="المرحلة" error={errorFor("education_stage_id")}><Select {...register("education_stage_id")}><option value="">اختر المرحلة</option>{options.stages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></Field>
          <Field label="الصف" error={errorFor("grade_level_id")}><Select {...register("grade_level_id")} disabled={!selectedStage}><option value="">اختر الصف</option>{availableGrades.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></Field>
          <Field label="الفصل المدرسي" error={errorFor("classroom_id")}><Select {...register("classroom_id")} disabled={!selectedYear || !selectedGrade}><option value="">اختر الفصل</option>{availableClassrooms.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.code}</option>)}</Select></Field>
          <Field label="تاريخ التسجيل" error={errorFor("enrolled_at")}><input className={inputClassName} type="date" {...register("enrolled_at")} /></Field>
          <Field label="تاريخ النفاذ" error={errorFor("effective_from")}><input className={inputClassName} type="date" {...register("effective_from")} /></Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">ولي الاتصال الأساسي</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">اختر سجلًا قائمًا أو أنشئ ولي أمر جديدًا ضمن العملية الذرية نفسها.</p></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="طريقة الربط" error={errorFor("guardian_mode")}><Select {...register("guardian_mode")}><option value="new">إنشاء ولي أمر جديد</option><option value="existing">اختيار ولي أمر موجود</option></Select></Field>
          {guardianMode === "existing" ? (
            <Field label="ولي الأمر" error={errorFor("guardian_id")}><Select {...register("guardian_id")}><option value="">اختر ولي الأمر</option>{options.guardians.map((item) => <option key={item.id} value={item.id}>{item.full_name} — {item.phone}</option>)}</Select></Field>
          ) : (
            <>
              <Field label="اسم ولي الأمر" error={errorFor("guardian_full_name")}><input className={inputClassName} {...register("guardian_full_name")} /></Field>
              <Field label="رقم الجوال" error={errorFor("guardian_phone")}><input className={inputClassName} dir="ltr" placeholder="+9665…" {...register("guardian_phone")} /></Field>
              <Field label="البريد الإلكتروني (اختياري)" error={errorFor("guardian_email")}><input className={inputClassName} type="email" dir="ltr" {...register("guardian_email")} /></Field>
            </>
          )}
          <Field label="صلة القرابة" error={errorFor("relationship")}><Select {...register("relationship")}><option value="father">أب</option><option value="mother">أم</option><option value="brother">أخ</option><option value="sister">أخت</option><option value="grandfather">جد</option><option value="grandmother">جدة</option><option value="uncle">عم/خال</option><option value="aunt">عمة/خالة</option><option value="legal_guardian">ولي قانوني</option><option value="other">أخرى</option></Select></Field>
          <label className="flex min-h-12 items-center gap-3 rounded-xl border px-4 text-sm font-semibold"><input type="checkbox" {...register("can_receive_notifications")} /> يسمح باستقبال الإشعارات مستقبلًا</label>
          <label className="flex min-h-12 items-center gap-3 rounded-xl border px-4 text-sm font-semibold"><input type="checkbox" {...register("can_pick_up_student")} /> يسمح باستلام الطالب</label>
        </CardContent>
      </Card>

      {state.status === "error" ? <div role="alert" className="rounded-xl bg-[var(--danger-soft)] p-4 font-semibold text-[var(--danger)]">{state.message}</div> : null}
      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> : <Save aria-hidden="true" className="size-5" />}
          {pending ? "جارٍ الإنشاء..." : "إنشاء الطالب والتسجيل"}
        </Button>
      </div>
    </form>
  );
}
