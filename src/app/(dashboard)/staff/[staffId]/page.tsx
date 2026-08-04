import { CalendarDays, Link2Off, UserRoundCog } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { StaffForm } from "@/components/phase-two/staff-form";
import { getStaffMember } from "@/features/phase-two/data";
import { getStaffAssignments } from "@/features/phase-three-a/data";
import { archiveStaffAction } from "@/features/phase-two/actions";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { getStaffAttendance, relationRow } from "@/features/phase-three-c/data";
import { staffAttendanceQuerySchema } from "@/features/phase-three-c/schemas";
import { attendanceStatusLabels, registerStatusLabels, type AttendanceStatus, type RegisterStatus } from "@/features/phase-three-c/types";
import { getProfileFollowUps } from "@/features/phase-four-a/data";
import { profileFollowUpQuerySchema } from "@/features/phase-four-a/schemas";
import { ProfileFollowUps } from "@/components/phase-four-a/profile-follow-ups";
import Link from "next/link";
import { getCustodyAssets } from "@/features/phase-four-c/data";
import { assetStatusLabels } from "@/features/phase-four-c/types";

const typeLabels: Record<string, string> = {
  teacher: "معلم/ـة", administrator: "إداري/ـة", counselor: "مرشد/ـة",
  safety_officer: "مسؤول سلامة", assets_officer: "مسؤول عهد",
  support: "دعم", other: "أخرى",
};

export default async function StaffProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ staffId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { staffId } = await params;
  const raw = await searchParams;
  const attendanceQuery = staffAttendanceQuerySchema.parse(raw);
  const flat = Object.fromEntries(Object.entries(raw).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []));
  const followUpQuery = profileFollowUpQuerySchema.parse({ followUpPage: flat.followUpPage, followUpStatus: flat.followUpStatus });
  const [staff, context, assignments, attendance, followUps, custodyAssets] = await Promise.all([
    getStaffMember(staffId),
    getAppContext(),
    getStaffAssignments(staffId),
    getStaffAttendance(staffId, attendanceQuery),
    getProfileFollowUps("staff", staffId, followUpQuery),
    getCustodyAssets("staff", staffId),
  ]);
  const canUpdate = hasPermission(context, "staff.update");
  const canArchive = hasPermission(context, "staff.archive");
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="ملف الموظف"
        title={staff.full_name}
        description={`${typeLabels[staff.staff_type] ?? staff.staff_type} · ${staff.job_title}`}
        actions={canArchive && staff.status !== "archived" ? <ConfirmArchive id={staff.id} action={archiveStaffAction} /> : null}
      />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardContent className="pt-6 text-center">
            <span className="mx-auto grid size-24 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"><UserRoundCog aria-hidden="true" className="size-12" /></span>
            <h2 className="mt-4 text-xl font-bold">{staff.full_name}</h2>
            <Badge variant={staff.status === "active" ? "success" : "warning"} className="mt-3">{staff.status === "active" ? "نشط" : staff.status}</Badge>
            <dl className="mt-6 grid gap-4 border-t pt-5 text-start text-sm">
              <div><dt className="text-[var(--ink-muted)]">الرقم الوظيفي</dt><dd className="font-semibold">{staff.employee_number}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">التخصص</dt><dd className="font-semibold">{staff.specialization ?? "غير مسجل"}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">الجوال</dt><dd className="font-semibold" dir="ltr">{staff.phone ?? "—"}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">البريد</dt><dd className="truncate font-semibold" dir="ltr">{staff.email ?? "—"}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">تاريخ التعيين</dt><dd className="font-semibold">{staff.hire_date ?? "غير مسجل"}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">ارتباط الحساب</dt><dd className="mt-1 flex items-center gap-2 font-semibold">{staff.profile_id ? "مرتبط" : <><Link2Off aria-hidden="true" className="size-4" />غير مرتبط</>}</dd></div>
            </dl>
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
          {canUpdate ? <Card><CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">تعديل البيانات</h2></CardHeader><CardContent><StaffForm defaults={staff} /></CardContent></Card> : null}
          <Card>
            <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">التكليفات الأكاديمية</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">التكليفات الحالية والسابقة دون صلاحيات حضور.</p></CardHeader>
            <CardContent className="grid gap-3">
              {assignments.length === 0 ? <div className="rounded-xl border border-dashed p-6 text-center text-sm text-[var(--ink-muted)]">لا توجد تكليفات لهذا الموظف.</div> : assignments.map((assignment) => {
                const subject = assignment.subjects && typeof assignment.subjects === "object" && "name" in assignment.subjects ? String(assignment.subjects.name) : "بدون مادة";
                const classroom = assignment.classrooms && typeof assignment.classrooms === "object" && "name" in assignment.classrooms ? String(assignment.classrooms.name) : "—";
                const labels: Record<string, string> = { subject_teacher: "معلم مادة", homeroom_teacher: "رائد فصل", attendance_recorder: "مسجل حضور", assistant_teacher: "معلم مساعد" };
                return <article key={assignment.id} className="rounded-xl border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{labels[assignment.assignment_type] ?? assignment.assignment_type}</h3><p className="mt-1 text-sm text-[var(--ink-muted)]">{subject} · الفصل {classroom}</p></div><Badge variant={assignment.status === "active" ? "success" : "neutral"}>{assignment.status === "active" ? "حالي" : "سابق"}</Badge></div><p className="mt-3 text-xs text-[var(--ink-muted)]">{assignment.starts_on} — {assignment.ends_on ?? "نهاية السنة"}</p></article>;
              })}
            </CardContent>
          </Card>
          {attendance ? (
            <Card>
              <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">الحضور</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">سجل زمني دون ملاحظات إدارية حساسة أو حسابات رواتب.</p></CardHeader>
              <CardContent className="grid gap-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[["الإجمالي", attendance.total], ["حاضر", attendance.counts.present], ["غائب", attendance.counts.absent], ["متأخر", attendance.counts.late], ["الأعذار", attendance.counts.excuses]].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[var(--surface-soft)] p-3 text-center"><strong className="block text-lg text-[var(--primary)]">{Number(value).toLocaleString("ar-SA")}</strong><span className="text-xs text-[var(--ink-muted)]">{label}</span></div>)}
                </div>
                <form method="get" className="grid gap-3 sm:grid-cols-4">
                  <Input type="date" name="from" defaultValue={attendanceQuery.from ?? ""} aria-label="من تاريخ" />
                  <Input type="date" name="to" defaultValue={attendanceQuery.to ?? ""} aria-label="إلى تاريخ" />
                  <Select name="status" defaultValue={attendanceQuery.status ?? ""} aria-label="حالة الحضور"><option value="">كل الحالات</option>{Object.entries(attendanceStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
                  <Button type="submit" variant="interactive">تطبيق</Button>
                </form>
                <div className="grid gap-3">{attendance.items.length ? attendance.items.map((item) => {
                  const register = relationRow(item.staff_attendance_registers);
                  const excuses = item.staff_attendance_excuses ?? [];
                  return <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><div><strong>{String(register?.attendance_date ?? "—")}</strong><p className="mt-1 text-xs text-[var(--ink-muted)]">{registerStatusLabels[register?.status as RegisterStatus] ?? "—"}{item.late_minutes ? ` · تأخر ${item.late_minutes} دقيقة` : ""}</p></div><div className="flex items-center gap-2"><Badge variant="info">{attendanceStatusLabels[item.status as AttendanceStatus]}</Badge>{excuses.length ? <Badge variant="success">عذر مسجل</Badge> : null}</div></article>;
                }) : <div className="rounded-xl border border-dashed p-6 text-center text-sm text-[var(--ink-muted)]">لا توجد سجلات حضور مطابقة.</div>}</div>
                <Pagination page={attendanceQuery.page} pageCount={attendance.pageCount} total={attendance.total} pathname={`/staff/${staffId}`} searchParams={Object.fromEntries(Object.entries(raw).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []))} />
              </CardContent>
            </Card>
          ) : null}
          {followUps ? <ProfileFollowUps data={followUps} targetType="staff" targetId={staffId} pathname={`/staff/${staffId}`} page={followUpQuery.followUpPage} selectedStatus={followUpQuery.followUpStatus} searchParams={flat} canCreate={hasPermission(context, "follow_ups.create")} /> : null}
          {custodyAssets ? <Card><CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">العهد الحالية</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">تظهر للمخولين بإدارة الأصول وليست خدمة ذاتية للموظف.</p></CardHeader><CardContent className="grid gap-3">{custodyAssets.length?custodyAssets.map(item=>{const asset=Array.isArray(item.assets)?item.assets[0]:item.assets;return asset?<article key={item.id} className="rounded-xl border p-4"><strong>{asset.asset_number} — {asset.name}</strong><p className="text-sm text-[var(--ink-muted)]">{assetStatusLabels[asset.operational_status as keyof typeof assetStatusLabels]}</p><Button asChild size="sm" variant="outline" className="mt-2"><Link href={`/assets/${asset.id}`}>فتح الأصل</Link></Button></article>:null}):<p className="rounded-xl border border-dashed p-6 text-center">لا توجد عهد نشطة.</p>}</CardContent></Card>:null}
          <Card><CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">أقسام مؤجلة</h2></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">{["المناوبات", "الملاحظات الإدارية"].map((label) => <div key={label} className="rounded-xl border border-dashed p-5 text-center"><CalendarDays aria-hidden="true" className="mx-auto size-5 text-[var(--ink-muted)]" /><strong className="mt-2 block">{label}</strong><small className="mt-1 text-[var(--ink-muted)]">سيُنفذ في مرحلته.</small></div>)}</CardContent></Card>
        </div>
      </div>
    </div>
  );
}
