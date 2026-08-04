import { ActionForm } from "./action-form";
import { Field, Select, inputClassName } from "./form-controls";
import { saveStaffAction } from "@/features/phase-two/actions";

type StaffDefaults = {
  id?: string;
  employee_number?: string;
  first_name?: string;
  middle_name?: string | null;
  last_name?: string;
  staff_type?: string;
  job_title?: string;
  specialization?: string | null;
  phone?: string | null;
  email?: string | null;
  hire_date?: string | null;
  status?: string;
};

export function StaffForm({ defaults = {} }: { defaults?: StaffDefaults }) {
  return (
    <ActionForm
      action={saveStaffAction.bind(null, defaults.id ?? null)}
      submitLabel={defaults.id ? "حفظ التعديلات" : "إضافة الموظف"}
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      <Field label="الرقم الوظيفي"><input className={inputClassName} name="employee_number" defaultValue={defaults.employee_number} required /></Field>
      <Field label="الاسم الأول"><input className={inputClassName} name="first_name" defaultValue={defaults.first_name} required /></Field>
      <Field label="الاسم الأوسط"><input className={inputClassName} name="middle_name" defaultValue={defaults.middle_name ?? ""} /></Field>
      <Field label="اسم العائلة"><input className={inputClassName} name="last_name" defaultValue={defaults.last_name} required /></Field>
      <Field label="نوع الموظف"><Select name="staff_type" defaultValue={defaults.staff_type ?? "teacher"}><option value="teacher">معلم/ـة</option><option value="administrator">إداري/ـة</option><option value="counselor">مرشد/ـة</option><option value="safety_officer">مسؤول سلامة</option><option value="assets_officer">مسؤول عهد</option><option value="support">دعم</option><option value="other">أخرى</option></Select></Field>
      <Field label="المسمى الوظيفي"><input className={inputClassName} name="job_title" defaultValue={defaults.job_title} required /></Field>
      <Field label="التخصص"><input className={inputClassName} name="specialization" defaultValue={defaults.specialization ?? ""} /></Field>
      <Field label="رقم الجوال"><input className={inputClassName} name="phone" defaultValue={defaults.phone ?? ""} dir="ltr" placeholder="+9665…" /></Field>
      <Field label="البريد الإلكتروني"><input className={inputClassName} name="email" defaultValue={defaults.email ?? ""} type="email" dir="ltr" /></Field>
      <Field label="تاريخ التعيين"><input className={inputClassName} name="hire_date" defaultValue={defaults.hire_date ?? ""} type="date" /></Field>
      <Field label="الحالة"><Select name="status" defaultValue={defaults.status ?? "active"}><option value="active">نشط</option><option value="on_leave">في إجازة</option><option value="inactive">غير نشط</option><option value="terminated">منتهية خدمته</option></Select></Field>
      <input type="hidden" name="profile_id" value="" />
      <p className="self-end rounded-xl bg-[var(--info-soft)] p-3 text-xs leading-6 text-[var(--interactive)]">
        لا يُنشأ حساب دخول ولا تُرسل دعوة. ربط الحساب مؤجل حتى اعتماد تدفق الدعوات.
      </p>
    </ActionForm>
  );
}
