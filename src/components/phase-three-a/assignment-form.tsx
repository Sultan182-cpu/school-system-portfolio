"use client";

import { useState } from "react";
import { ActionForm } from "@/components/phase-two/action-form";
import {
  Field,
  Select,
  Textarea,
  inputClassName,
} from "@/components/phase-two/form-controls";
import { saveTeacherAssignmentAction } from "@/features/phase-three-a/actions";

type Option = { id: string; name: string };
type Classroom = Option & {
  code: string;
  academic_year_id: string;
  grade_level_id: string;
};
type Staff = Option & { staff_type: string };
type Subject = Option & { code: string };

export type AssignmentDefaults = {
  id?: string;
  academic_year_id?: string;
  academic_term_id?: string | null;
  staff_id?: string;
  grade_level_id?: string;
  classroom_id?: string;
  subject_id?: string | null;
  assignment_type?: string;
  starts_on?: string;
  ends_on?: string | null;
  status?: string;
  notes?: string | null;
};

export function AssignmentForm({
  options,
  defaults = {},
}: {
  options: {
    years: Array<Option & { start_date: string; end_date: string }>;
    terms: Array<Option & { academic_year_id: string }>;
    grades: Option[];
    classrooms: Classroom[];
    staff: Staff[];
    subjects: Subject[];
  };
  defaults?: AssignmentDefaults;
}) {
  const [type, setType] = useState(
    defaults.assignment_type ?? "subject_teacher",
  );
  const subjectDisabled =
    type === "homeroom_teacher" || type === "attendance_recorder";

  return (
    <ActionForm
      action={saveTeacherAssignmentAction}
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
      submitLabel={defaults.id ? "حفظ التعديلات" : "إضافة التكليف"}
    >
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <Field label="نوع التكليف">
        <Select
          name="assignment_type"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="subject_teacher">معلم مادة</option>
          <option value="homeroom_teacher">رائد فصل</option>
          <option value="attendance_recorder">مسجل حضور</option>
          <option value="assistant_teacher">معلم مساعد</option>
        </Select>
      </Field>
      <Field label="الموظف" hint="رائد الفصل ومعلم المادة والمساعد يجب أن يكونوا معلمين.">
        <Select name="staff_id" defaultValue={defaults.staff_id} required>
          <option value="">اختر الموظف</option>
          {options.staff.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} — {item.staff_type === "teacher" ? "معلم" : "إداري"}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="المادة" hint={subjectDisabled ? "غير مستخدمة لهذا النوع." : "مطلوبة لمعلم المادة، واختيارية للمساعد."}>
        <Select
          name="subject_id"
          defaultValue={defaults.subject_id ?? ""}
          disabled={subjectDisabled}
          required={type === "subject_teacher"}
        >
          <option value="">بدون مادة</option>
          {options.subjects.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} — {item.code}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="السنة الدراسية">
        <Select
          name="academic_year_id"
          defaultValue={defaults.academic_year_id}
          required
        >
          <option value="">اختر السنة</option>
          {options.years.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="الفصل الدراسي" hint="اختياري؛ عند اختياره يجب أن تقع الفترة داخله.">
        <Select
          name="academic_term_id"
          defaultValue={defaults.academic_term_id ?? ""}
        >
          <option value="">السنة كاملة</option>
          {options.terms.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="الصف">
        <Select
          name="grade_level_id"
          defaultValue={defaults.grade_level_id}
          required
        >
          <option value="">اختر الصف</option>
          {options.grades.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="الفصل المدرسي">
        <Select
          name="classroom_id"
          defaultValue={defaults.classroom_id}
          required
        >
          <option value="">اختر الفصل</option>
          {options.classrooms.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} — {item.code}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="تاريخ البداية">
        <input
          className={inputClassName}
          type="date"
          name="starts_on"
          defaultValue={defaults.starts_on}
          required
        />
      </Field>
      <Field label="تاريخ النهاية" hint="اتركه فارغًا حتى نهاية السنة.">
        <input
          className={inputClassName}
          type="date"
          name="ends_on"
          defaultValue={defaults.ends_on ?? ""}
        />
      </Field>
      <Field label="الحالة">
        <Select name="status" defaultValue={defaults.status ?? "active"}>
          <option value="active">نشط</option>
          <option value="inactive">غير نشط</option>
          <option value="completed">مكتمل</option>
        </Select>
      </Field>
      <Field label="ملاحظات">
        <Textarea
          name="notes"
          maxLength={500}
          defaultValue={defaults.notes ?? ""}
        />
      </Field>
    </ActionForm>
  );
}
