import { CalendarDays, Clock3, GraduationCap } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { AttendanceRegisterEditor } from "@/components/phase-three-b/attendance-register-editor";
import { getAttendanceRegister } from "@/features/phase-three-b/data";

type Row = Record<string, unknown>;

function nameOf(value: unknown) {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object" && "name" in candidate
    ? String((candidate as Row).name ?? "—")
    : "—";
}

function rowOf(value: unknown): Row | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object" ? candidate as Row : null;
}

export default async function AttendanceRegisterPage({
  params,
}: {
  params: Promise<{ attendanceDate: string; classroomId: string }>;
}) {
  const { attendanceDate, classroomId } = await params;
  const data = await getAttendanceRegister(attendanceDate, classroomId);
  const classroom = data.classroom as Row;
  const grade = classroom.grade_levels as Row | null;
  const register = data.register as Parameters<typeof AttendanceRegisterEditor>[0]["register"];
  const students = data.enrollments.map((enrollment) => {
    const student = rowOf(enrollment.students);
    return {
      id: String(student?.id ?? enrollment.student_id),
      enrollmentId: enrollment.id,
      name: String(student?.full_name ?? "—"),
      number: String(student?.student_number ?? "—"),
    };
  });

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="دفتر حضور الطلاب"
        title={`الفصل ${String(classroom.name)} — ${String(classroom.code)}`}
        description="الحفظ ينشئ مسودة فعلية؛ فتح الصفحة وحده لا ينشئ أي سجل."
      />
      <section className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 pt-5"><CalendarDays className="size-5 text-[var(--interactive)]" /><div><small className="text-[var(--ink-muted)]">تاريخ الحضور</small><strong className="block">{attendanceDate}</strong></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 pt-5"><GraduationCap className="size-5 text-[var(--interactive)]" /><div><small className="text-[var(--ink-muted)]">الصف والمرحلة</small><strong className="block">{nameOf(grade)} · {nameOf(grade?.education_stages)}</strong></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 pt-5"><Clock3 className="size-5 text-[var(--interactive)]" /><div><small className="text-[var(--ink-muted)]">عدد الطلاب المتوقع</small><strong className="block">{students.length.toLocaleString("ar-SA")}</strong></div></CardContent></Card>
      </section>
      {students.length ? (
        <AttendanceRegisterEditor
          attendanceDate={attendanceDate}
          classroomId={classroomId}
          students={students}
          register={register}
          permissions={data.permissions}
        />
      ) : (
        <section className="surface-card p-8 text-center">
          <h2 className="font-bold">لا يوجد طلاب متوقعون في هذا الفصل والتاريخ</h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">لن يُنشأ سجل فارغ.</p>
        </section>
      )}
    </div>
  );
}
