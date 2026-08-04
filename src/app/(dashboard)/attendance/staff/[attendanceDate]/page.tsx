import { notFound } from "next/navigation";
import { CalendarDays, Clock3, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { AttendanceRegisterEditor } from "@/components/phase-three-c/attendance-register-editor";
import { getAttendanceRegister, getAttendanceOptions } from "@/features/phase-three-c/data";

const staffTypeLabels: Record<string, string> = {
  teacher: "معلم",
  administrator: "إداري",
  counselor: "مرشد",
  safety_officer: "مسؤول سلامة",
  assets_officer: "مسؤول عهد",
  support: "مساند",
  other: "أخرى",
};

export default async function StaffAttendanceRegisterPage({
  params,
}: {
  params: Promise<{ attendanceDate: string }>;
}) {
  const { attendanceDate } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)) notFound();
  const [data, options] = await Promise.all([
    getAttendanceRegister(attendanceDate),
    getAttendanceOptions(),
  ]);
  if (attendanceDate > options.today) notFound();
  const register = data.register as Parameters<typeof AttendanceRegisterEditor>[0]["register"];
  const staffMembers = data.employees.map((employee) => ({
    id: employee.id,
    name: employee.full_name,
    number: employee.employee_number,
    staffType: staffTypeLabels[employee.staff_type] ?? employee.staff_type,
    jobTitle: employee.job_title,
    selfProtected: employee.selfProtected,
  }));

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="سجل حضور الموظفين"
        title={`حضور يوم ${attendanceDate}`}
        description="الحفظ وحده ينشئ المسودة. القائمة المتوقعة محسوبة خادميًا من الموظفين النشطين وتاريخ التعيين."
      />
      <section className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 pt-5"><CalendarDays className="size-5 text-[var(--interactive)]" /><div><small className="text-[var(--ink-muted)]">تاريخ الحضور</small><strong className="block">{attendanceDate}</strong></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 pt-5"><Clock3 className="size-5 text-[var(--interactive)]" /><div><small className="text-[var(--ink-muted)]">توقيت المدرسة</small><strong className="block">{options.settings.timezone}</strong></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 pt-5"><Users className="size-5 text-[var(--interactive)]" /><div><small className="text-[var(--ink-muted)]">الموظفون المتوقعون</small><strong className="block">{staffMembers.length.toLocaleString("ar-SA")}</strong></div></CardContent></Card>
      </section>
      {staffMembers.length ? (
        <AttendanceRegisterEditor
          attendanceDate={attendanceDate}
          staffMembers={staffMembers}
          register={register}
          permissions={data.permissions}
        />
      ) : (
        <section className="surface-card p-8 text-center"><h2 className="font-bold">لا يوجد موظفون متوقعون في هذا التاريخ</h2><p className="mt-2 text-sm text-[var(--ink-muted)]">لن يُنشأ سجل فارغ.</p></section>
      )}
    </div>
  );
}
