import { Archive, CalendarCheck2, CalendarRange, History, UserRound, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/phase-two/action-form";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { Field, Select, Textarea, inputClassName } from "@/components/phase-two/form-controls";
import { getFormOptions, getStudent } from "@/features/phase-two/data";
import {
  archiveStudentAction,
  linkGuardianAction,
  setPrimaryGuardianAction,
  transferStudentAction,
  updateStudentAction,
} from "@/features/phase-two/actions";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { getStudentAttendance } from "@/features/phase-three-b/data";
import { studentAttendanceQuerySchema } from "@/features/phase-three-b/schemas";
import {
  attendanceStatusLabels,
  type AttendanceStatus,
} from "@/features/phase-three-b/types";
import { getProfileFollowUps } from "@/features/phase-four-a/data";
import { profileFollowUpQuerySchema } from "@/features/phase-four-a/schemas";
import { ProfileFollowUps } from "@/components/phase-four-a/profile-follow-ups";

type Nested = Record<string, unknown>;

const statusLabels: Record<string, string> = {
  active: "نشط",
  transferred: "منقول",
  withdrawn: "منسحب",
  graduated: "خريج",
  suspended: "موقوف",
  archived: "مؤرشف",
  completed: "مكتمل",
  cancelled: "ملغي",
};
const relationshipLabels: Record<string, string> = {
  father: "أب",
  mother: "أم",
  brother: "أخ",
  sister: "أخت",
  grandfather: "جد",
  grandmother: "جدة",
  uncle: "عم/خال",
  aunt: "عمة/خالة",
  legal_guardian: "ولي قانوني",
  other: "أخرى",
};

function nestedName(value: unknown) {
  return value && typeof value === "object" && "name" in value
    ? String((value as Nested).name ?? "—")
    : "—";
}

function nestedRow(value: unknown): Nested | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object"
    ? candidate as Nested
    : null;
}

export default async function StudentProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { studentId } = await params;
  const raw = await searchParams;
  const flat = Object.fromEntries(Object.entries(raw).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []));
  const attendanceQuery = studentAttendanceQuerySchema.parse(raw);
  const followUpQuery = profileFollowUpQuerySchema.parse({
    followUpPage: flat.followUpPage,
    followUpStatus: flat.followUpStatus,
  });
  const [
    { student, enrollments, guardians, canViewContacts },
    options,
    context,
    attendance,
    followUps,
  ] = await Promise.all([
    getStudent(studentId),
    getFormOptions(),
    getAppContext(),
    getStudentAttendance(studentId, attendanceQuery),
    getProfileFollowUps("student", studentId, followUpQuery),
  ]);
  const canUpdate = hasPermission(context, "students.update");
  const canArchive = hasPermission(context, "students.archive");
  const canManageGuardians = hasPermission(context, "guardians.update");
  const current = (enrollments as Nested[]).find((row) => row.status === "active");

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="ملف الطالب"
        title={student.full_name}
        description={`الرقم الطلابي: ${student.student_number}`}
        actions={
          canArchive && student.status !== "archived" ? (
            <ConfirmArchive
              id={student.id}
              action={archiveStudentAction}
              requireReason
            />
          ) : null
        }
      />

      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <aside className="grid content-start gap-6">
          <Card>
            <CardContent className="pt-6 text-center">
              <span className="mx-auto grid size-24 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                <UserRound aria-hidden="true" className="size-12" />
              </span>
              <h2 className="mt-4 text-xl font-bold">{student.full_name}</h2>
              <Badge variant={student.status === "active" ? "success" : "warning"} className="mt-3">
                {statusLabels[student.status] ?? student.status}
              </Badge>
              <dl className="mt-6 grid gap-4 border-t pt-5 text-start text-sm">
                <div><dt className="text-[var(--ink-muted)]">الجنس</dt><dd className="font-semibold">{student.gender === "male" ? "ذكر" : "أنثى"}</dd></div>
                <div><dt className="text-[var(--ink-muted)]">تاريخ الميلاد</dt><dd className="font-semibold">{student.date_of_birth ?? "غير مسجل"}</dd></div>
                <div><dt className="text-[var(--ink-muted)]">الجنسية</dt><dd className="font-semibold">{student.nationality ?? "غير مسجلة"}</dd></div>
                <div><dt className="text-[var(--ink-muted)]">آخر تحديث</dt><dd className="font-semibold">{new Date(student.updated_at).toLocaleDateString("ar-SA")}</dd></div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><h2 className="flex items-center gap-2 text-lg font-bold text-[var(--primary)]"><Users aria-hidden="true" className="size-5" />أولياء الأمور</h2></CardHeader>
            <CardContent className="grid gap-3">
              {(guardians as Nested[]).map((link) => {
                const guardian = link.guardians as Nested | null;
                return <article key={String(link.id)} className="rounded-xl bg-[var(--surface-soft)] p-4">
                  <div className="flex items-center justify-between gap-2"><strong>{String(guardian?.full_name ?? "—")}</strong>{link.is_primary ? <Badge variant="primary">الأساسي</Badge> : null}</div>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">{relationshipLabels[String(link.relationship)] ?? String(link.relationship)}</p>
                  {canViewContacts ? <div className="mt-3 border-t pt-3 text-sm"><p dir="ltr" className="text-end">{String(guardian?.phone ?? "—")}</p><p dir="ltr" className="mt-1 truncate text-end">{String(guardian?.email ?? "—")}</p></div> : <p className="mt-3 text-xs text-[var(--ink-muted)]">بيانات الاتصال محجوبة حسب الصلاحية.</p>}
                  {canManageGuardians && !link.is_primary ? (
                    <form action={setPrimaryGuardianAction} className="mt-3">
                      <input type="hidden" name="student_id" value={student.id} />
                      <input type="hidden" name="guardian_id" value={String(guardian?.id ?? "")} />
                      <button className="text-xs font-semibold text-[var(--interactive)]" type="submit">
                        تعيين ولي الاتصال الأساسي
                      </button>
                    </form>
                  ) : null}
                </article>;
              })}
            </CardContent>
          </Card>
        </aside>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader><h2 className="flex items-center gap-2 text-xl font-bold text-[var(--primary)]"><CalendarRange aria-hidden="true" className="size-5" />التسجيل الحالي</h2></CardHeader>
            <CardContent>
              {current ? (
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div><dt className="text-sm text-[var(--ink-muted)]">السنة</dt><dd className="mt-1 font-bold">{nestedName(current.academic_years)}</dd></div>
                  <div><dt className="text-sm text-[var(--ink-muted)]">المرحلة</dt><dd className="mt-1 font-bold">{nestedName((current.grade_levels as Nested | null)?.education_stages)}</dd></div>
                  <div><dt className="text-sm text-[var(--ink-muted)]">الصف</dt><dd className="mt-1 font-bold">{nestedName(current.grade_levels)}</dd></div>
                  <div><dt className="text-sm text-[var(--ink-muted)]">الفصل</dt><dd className="mt-1 font-bold">{nestedName(current.classrooms)}</dd></div>
                </dl>
              ) : <p className="text-[var(--ink-muted)]">لا يوجد تسجيل نشط.</p>}
            </CardContent>
          </Card>

          {canUpdate ? (
            <Card>
              <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">تعديل البيانات الأساسية</h2></CardHeader>
              <CardContent>
                <ActionForm action={updateStudentAction.bind(null, student.id)} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <Field label="الرقم الطلابي"><input className={inputClassName} name="student_number" defaultValue={student.student_number} required /></Field>
                  <Field label="الاسم الأول"><input className={inputClassName} name="first_name" defaultValue={student.first_name} required /></Field>
                  <Field label="الاسم الأوسط"><input className={inputClassName} name="middle_name" defaultValue={student.middle_name ?? ""} /></Field>
                  <Field label="اسم العائلة"><input className={inputClassName} name="last_name" defaultValue={student.last_name} required /></Field>
                  <Field label="الجنس"><Select name="gender" defaultValue={student.gender}><option value="male">ذكر</option><option value="female">أنثى</option></Select></Field>
                  <Field label="تاريخ الميلاد"><input className={inputClassName} type="date" name="date_of_birth" defaultValue={student.date_of_birth ?? ""} /></Field>
                  <Field label="الجنسية"><input className={inputClassName} name="nationality" defaultValue={student.nationality ?? ""} /></Field>
                  <Field label="الحالة"><Select name="status" defaultValue={student.status}><option value="active">نشط</option><option value="transferred">منقول</option><option value="withdrawn">منسحب</option><option value="graduated">خريج</option><option value="suspended">موقوف</option></Select></Field>
                  <Field label="ملاحظات"><Textarea name="notes" defaultValue={student.notes ?? ""} /></Field>
                </ActionForm>
              </CardContent>
            </Card>
          ) : null}

          {canUpdate && current ? (
            <Card>
              <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">نقل الطالب</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">يغلق التسجيل الحالي وينشئ تسجيلًا جديدًا في معاملة واحدة.</p></CardHeader>
              <CardContent>
                <ActionForm action={transferStudentAction.bind(null, student.id)} submitLabel="تنفيذ النقل" className="grid gap-4 md:grid-cols-2">
                  <Field label="السنة"><Select name="academic_year_id">{options.years.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></Field>
                  <Field label="الصف"><Select name="grade_level_id">{options.grades.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></Field>
                  <Field label="الفصل الجديد"><Select name="classroom_id">{options.classrooms.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.code}</option>)}</Select></Field>
                  <Field label="تاريخ النفاذ"><input className={inputClassName} type="date" name="effective_from" required /></Field>
                  <Field label="سبب النقل"><Textarea name="transfer_reason" minLength={3} maxLength={300} required /></Field>
                </ActionForm>
              </CardContent>
            </Card>
          ) : null}

          {canUpdate && canManageGuardians && options.guardians.length ? (
            <Card>
              <CardHeader>
                <h2 className="text-xl font-bold text-[var(--primary)]">
                  ربط ولي أمر موجود
                </h2>
              </CardHeader>
              <CardContent>
                <ActionForm
                  action={linkGuardianAction.bind(null, student.id)}
                  submitLabel="ربط ولي الأمر"
                  className="grid gap-4 md:grid-cols-2"
                >
                  <Field label="ولي الأمر">
                    <Select name="guardian_id">
                      {options.guardians.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.full_name} — {item.phone}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="صلة القرابة">
                    <Select name="relationship">
                      <option value="father">أب</option>
                      <option value="mother">أم</option>
                      <option value="legal_guardian">ولي قانوني</option>
                      <option value="other">أخرى</option>
                    </Select>
                  </Field>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="is_primary" value="true" /> تعيينه ولي الاتصال الأساسي</label>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="can_receive_notifications" value="true" defaultChecked /> يسمح بالإشعارات مستقبلًا</label>
                  <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="can_pick_up_student" value="true" /> يسمح باستلام الطالب</label>
                </ActionForm>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader><h2 className="flex items-center gap-2 text-xl font-bold text-[var(--primary)]"><History aria-hidden="true" className="size-5" />سجل التسجيلات</h2></CardHeader>
            <CardContent className="grid gap-3">
              {(enrollments as Nested[]).map((row) => (
                <article key={String(row.id)} className="grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_auto]">
                  <div><strong>{nestedName(row.academic_years)} · {nestedName(row.grade_levels)} · فصل {nestedName(row.classrooms)}</strong><p className="mt-1 text-sm text-[var(--ink-muted)]">{String(row.effective_from)} — {row.effective_to ? String(row.effective_to) : "حتى الآن"}</p>{row.transfer_reason ? <p className="mt-2 text-sm">السبب: {String(row.transfer_reason)}</p> : null}</div>
                  <Badge variant={row.status === "active" ? "success" : "neutral"}>{statusLabels[String(row.status)] ?? String(row.status)}</Badge>
                </article>
              ))}
            </CardContent>
          </Card>

          {attendance ? (
            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--primary)]">
                  <CalendarCheck2 aria-hidden="true" className="size-5" />
                  الحضور والغياب
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  سجل فعلي قابل للتصفية؛ العذر المقبول يبقى منفصلًا عن حالة الحضور.
                </p>
              </CardHeader>
              <CardContent className="grid gap-4">
                <form method="get" className="grid gap-3 sm:grid-cols-4">
                  <Select name="status" defaultValue={attendanceQuery.status ?? ""}>
                    <option value="">كل الحالات</option>
                    {Object.entries(attendanceStatusLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </Select>
                  <input className={inputClassName} type="date" name="from" defaultValue={attendanceQuery.from ?? ""} aria-label="من تاريخ" />
                  <input className={inputClassName} type="date" name="to" defaultValue={attendanceQuery.to ?? ""} aria-label="إلى تاريخ" />
                  <button className="min-h-11 rounded-xl bg-[var(--interactive)] px-4 text-sm font-semibold text-white" type="submit">تطبيق</button>
                </form>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Object.entries(attendance.counts).map(([status, count]) => (
                    <div key={status} className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
                      <strong className="block text-xl text-[var(--primary)]">{count}</strong>
                      <span className="text-xs text-[var(--ink-muted)]">{attendanceStatusLabels[status as AttendanceStatus]}</span>
                    </div>
                  ))}
                </div>
                {attendance.items.length ? (
                  <div className="grid gap-3">
                    {attendance.items.map((item) => {
                      const register = nestedRow(item.student_attendance_registers);
                      const classroom = nestedRow(register?.classrooms);
                      const excuse = Array.isArray(item.student_attendance_excuses)
                        ? item.student_attendance_excuses[0] as Nested | undefined
                        : undefined;
                      return (
                        <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                          <div>
                            <strong>{String(register?.attendance_date ?? "—")} · فصل {String(classroom?.name ?? "—")}</strong>
                            <p className="mt-1 text-sm text-[var(--ink-muted)]">
                              {excuse ? `العذر: ${String(excuse.status)}` : "لا يوجد عذر"}
                            </p>
                          </div>
                          <Badge variant={item.status === "present" ? "success" : item.status === "absent" ? "danger" : "warning"}>
                            {attendanceStatusLabels[item.status as AttendanceStatus]}
                          </Badge>
                        </article>
                      );
                    })}
                  </div>
                ) : <p className="rounded-xl bg-[var(--surface-soft)] p-5 text-center text-sm text-[var(--ink-muted)]">لا توجد نتائج حضور ضمن المرشحات.</p>}
              </CardContent>
            </Card>
          ) : null}

          {followUps ? <ProfileFollowUps data={followUps} targetType="student" targetId={studentId} pathname={`/students/${studentId}`} page={followUpQuery.followUpPage} selectedStatus={followUpQuery.followUpStatus} searchParams={flat} canCreate={hasPermission(context, "follow_ups.create")} /> : null}

          <Card>
            <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">أقسام مستقبلية</h2></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {["الملاحظات", "المستندات"].map((label) => <div key={label} className="rounded-xl border border-dashed p-4 text-center"><Archive aria-hidden="true" className="mx-auto size-5 text-[var(--ink-muted)]" /><strong className="mt-2 block text-sm">{label}</strong><small className="mt-1 block text-[var(--ink-muted)]">سيُنفذ في مرحلته المعتمدة.</small></div>)}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
