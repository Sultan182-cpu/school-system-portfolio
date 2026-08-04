import {
  Activity,
  ArrowUpLeft,
  Building2,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { cn } from "@/lib/utils";
import { getDailyAttendanceMetrics } from "@/features/phase-three-b/data";
import { getDailyStaffAttendanceMetrics } from "@/features/phase-three-c/data";
import { getFollowUpMetrics } from "@/features/phase-four-a/data";
import { getSafetyDashboard } from "@/features/phase-four-b/data";
import { getAssetsDashboard } from "@/features/phase-four-c/data";

const toneClasses = {
  success: "bg-[var(--success-soft)] text-[var(--success)]",
  primary: "bg-[var(--primary-soft)] text-[var(--primary)]",
  info: "bg-[var(--info-soft)] text-[var(--interactive)]",
  warning: "bg-[var(--warning-soft)] text-[var(--warning)]",
};

const chartHeights = [
  "h-[46%]",
  "h-[72%]",
  "h-[58%]",
  "h-[86%]",
  "h-[64%]",
  "h-full",
  "h-[74%]",
  "h-[52%]",
];

export default async function DashboardPage() {
  const context = await getAppContext();
  if (!hasPermission(context, "dashboard.view")) {
    redirect("/unauthorized");
  }
  const [attendance, staffAttendance, followUps, safety, assets] = await Promise.all([
    getDailyAttendanceMetrics(),
    hasPermission(context, "staff_attendance.view")
      ? getDailyStaffAttendanceMetrics()
      : Promise.resolve(null),
    hasPermission(context, "follow_ups.view")
      ? getFollowUpMetrics()
      : Promise.resolve(null),
    hasPermission(context, "safety_inspections.view")
      ? getSafetyDashboard()
      : Promise.resolve(null),
    hasPermission(context, "assets.view")
      ? getAssetsDashboard()
      : Promise.resolve(null),
  ]);
  const stats = attendance
    ? [
        { label: "اكتمال حضور اليوم", value: `${attendance.completionRate}%`, note: `${attendance.expected.toLocaleString("ar-SA")} طالبًا متوقعًا`, icon: CheckCircle2, tone: "success" },
        { label: "الحاضرون", value: attendance.present.toLocaleString("ar-SA"), note: `متأخر ${attendance.late.toLocaleString("ar-SA")} · انصراف ${attendance.early_leave.toLocaleString("ar-SA")}`, icon: Users, tone: "primary" },
        { label: "الغائبون", value: attendance.absent.toLocaleString("ar-SA"), note: "لا يُفترض الحضور عند غياب السجل", icon: Building2, tone: "info" },
        { label: "فصول غير مسجلة", value: attendance.unrecordedClassrooms.toLocaleString("ar-SA"), note: `${attendance.pendingApproval.toLocaleString("ar-SA")} سجل بانتظار الاعتماد`, icon: ShieldCheck, tone: "warning" },
      ] as const
    : [
        { label: "جاهزية 3B", value: "100%", note: "حضور الطلاب ودورة الاعتماد", icon: CheckCircle2, tone: "success" },
        { label: "الصلاحيات المركزية", value: "41", note: "أقل صلاحية ممكنة", icon: ShieldCheck, tone: "primary" },
        { label: "الوحدات التشغيلية", value: "7", note: "تشمل حضور الطلاب والأعذار", icon: Building2, tone: "info" },
        { label: "المدارس النشطة", value: context.schools.length.toLocaleString("ar-SA"), note: "ضمن سياق الحساب", icon: Users, tone: "warning" },
      ] as const;

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow={context.activeSchool.name}
        title={`مرحبًا، ${context.user.fullName}`}
        description={attendance
          ? `مؤشرات حضور الطلاب ليوم ${attendance.today} وفق توقيت المدرسة.`
          : "اكتملت دورة حضور الطلاب الآمنة، ولا تتوفر مؤشرات الحضور لهذا الدور."}
        actions={
          <>
            {hasPermission(context, "students.view") ? (
              <Button asChild variant="outline">
                <Link href="/students">
                  إدارة الطلاب
                  <ArrowUpLeft aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            ) : null}
            {hasPermission(context, "academic_structure.view") ? (
              <Button asChild>
                <Link href="/academic">الهيكل الأكاديمي</Link>
              </Button>
            ) : null}
            {hasPermission(context, "student_attendance.view") ? (
              <Button asChild>
                <Link href="/attendance/students">حضور الطلاب</Link>
              </Button>
            ) : null}
            {hasPermission(context, "staff_attendance.view") ? (
              <Button asChild variant="outline">
                <Link href="/attendance/staff">حضور الموظفين</Link>
              </Button>
            ) : null}
            {hasPermission(context, "follow_ups.view") ? (
              <Button asChild variant="outline">
                <Link href="/follow-ups">لوحة المتابعات</Link>
              </Button>
            ) : null}
            {hasPermission(context, "safety_inspections.view") ? (
              <Button asChild variant="outline"><Link href="/safety">لوحة السلامة</Link></Button>
            ) : null}
            {hasPermission(context, "assets.view") ? (
              <Button asChild variant="outline"><Link href="/assets">لوحة الأصول</Link></Button>
            ) : null}
          </>
        }
      />

      <section
        aria-label="مؤشرات جاهزية النظام"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="overflow-hidden">
              <CardContent className="p-5 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[var(--ink-muted)]">
                      {stat.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold text-[var(--primary)]">
                      {stat.value}
                    </p>
                  </div>
                  <span
                    className={`grid size-11 place-items-center rounded-xl ${toneClasses[stat.tone]}`}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <p className="mt-4 text-xs text-[var(--ink-muted)]">
                  {stat.note}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {staffAttendance ? (
        <section aria-label="مؤشرات حضور الموظفين" className="surface-card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-bold text-[var(--primary)]">حضور الموظفين اليوم</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">{staffAttendance.recorded ? `حالة السجل: ${staffAttendance.registerStatus === "submitted" ? "بانتظار الاعتماد" : staffAttendance.registerStatus}` : "لم يُنشأ سجل اليوم؛ لا يُفترض حضور أي موظف."}</p></div>
            <Badge variant={staffAttendance.pendingApproval ? "warning" : staffAttendance.recorded ? "success" : "neutral"}>{staffAttendance.pendingApproval ? "بانتظار الاعتماد" : staffAttendance.recorded ? "مسجل" : "غير مسجل"}</Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[["المتوقعون", staffAttendance.expected], ["الحاضرون", staffAttendance.present], ["الغائبون", staffAttendance.absent], ["المتأخرون", staffAttendance.late], ["الخروج المبكر", staffAttendance.early_leave]].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[var(--surface-soft)] p-3 text-center"><strong className="block text-xl text-[var(--primary)]">{Number(value).toLocaleString("ar-SA")}</strong><span className="text-xs text-[var(--ink-muted)]">{label}</span></div>)}
          </div>
        </section>
      ) : null}

      {followUps ? (
        <section aria-label="مؤشرات المتابعات" className="surface-card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-[var(--primary)]">المتابعات الطلابية والإدارية</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">عدادات محدودة فقط؛ لا تعرض عناوين أو أهداف المتابعات المقيدة.</p></div><Badge variant={followUps.overdue ? "warning" : "success"}>{followUps.overdue ? "توجد متابعات متأخرة" : "لا تأخر ظاهر"}</Badge></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[["المفتوحة", followUps.open], ["المتأخرة", followUps.overdue], ["عالية الأولوية", followUps.high], ["بانتظار إجراء", followUps.waiting], ["المسندة إليّ", followUps.assigned], ["مستحقة قريبًا", followUps.dueSoon]].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[var(--surface-soft)] p-3 text-center"><strong className="block text-xl text-[var(--primary)]">{Number(value).toLocaleString("ar-SA")}</strong><span className="text-xs text-[var(--ink-muted)]">{label}</span></div>)}
          </div>
        </section>
      ) : null}

      {safety ? (
        <section aria-label="مؤشرات السلامة" className="surface-card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-[var(--primary)]">الأمن والسلامة</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">عدادات تشغيلية محدودة؛ لا تعرض تفاصيل المخاطر المقيدة.</p></div><Badge variant={safety.critical||safety.overdue?"warning":"success"}>{safety.critical?"يوجد خطر حرج":safety.overdue?"توجد جولات متأخرة":"الوضع مستقر"}</Badge></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">{[["جولات اليوم",safety.today],["المتأخرة",safety.overdue],["بانتظار المراجعة",safety.pendingReview],["المخاطر المفتوحة",safety.open],["الحرجة",safety.critical],["إجراءات متأخرة",safety.actionsOverdue],["بانتظار التحقق",safety.verification]].map(([label,value])=><div key={String(label)} className="rounded-xl bg-[var(--surface-soft)] p-3 text-center"><strong className="block text-xl text-[var(--primary)]">{Number(value).toLocaleString("ar-SA")}</strong><span className="text-xs text-[var(--ink-muted)]">{label}</span></div>)}</div>
        </section>
      ) : null}

      {assets ? (
        <section aria-label="مؤشرات الأصول والصيانة" className="surface-card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-[var(--primary)]">الأصول والصيانة</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">عدادات تشغيلية دون أرقام تسلسلية أو وصف بلاغات مقيدة.</p></div><Badge variant={assets.missing||assets.urgent?"warning":"success"}>{assets.missing?"توجد أصول مفقودة":assets.urgent?"توجد بلاغات عاجلة":"الوضع مستقر"}</Badge></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">{[["الأصول",assets.total],["العهد",assets.assigned],["تحت الصيانة",assets.maintenance],["المفقودة",assets.missing],["جرد للمراجعة",assets.inventoryReview],["بلاغات مفتوحة",assets.openRequests],["العاجلة",assets.urgent],["بانتظار التحقق",assets.verification]].map(([label,value])=><div key={String(label)} className="rounded-xl bg-[var(--surface-soft)] p-3 text-center"><strong className="block text-xl text-[var(--primary)]">{Number(value).toLocaleString("ar-SA")}</strong><span className="text-xs text-[var(--ink-muted)]">{label}</span></div>)}</div>
        </section>
      ) : null}

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-[var(--outline)]">
            <div>
              <h2 className="text-lg font-bold text-[var(--primary)]">
                مؤشرات الحضور والجاهزية
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                القراءة اليومية لا تفترض حضورًا لفصل بلا سجل
              </p>
            </div>
            <Badge variant="info">المرحلة 3B</Badge>
          </CardHeader>
          <CardContent className="pt-6">
            <div
              role="img"
              aria-label="رسم يوضح جاهزية الأساس والوحدات الأكاديمية"
              className="flex min-h-64 items-end gap-3 rounded-xl bg-[var(--surface)] p-5"
            >
              {chartHeights.map((heightClass, index) => (
                <div
                  key={index}
                  className="flex h-52 flex-1 items-end rounded-lg bg-white p-1.5"
                >
                  <div
                    className={cn(
                      "w-full rounded-md bg-gradient-to-t from-[var(--primary)] to-[#438fc0]",
                      heightClass,
                    )}
                  />
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--ink-muted)]">
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-[var(--primary)]" />
                الأساس التقني
              </span>
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-[#438fc0]" />
                الوحدات المهيأة
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-[var(--outline)]">
            <h2 className="text-lg font-bold text-[var(--primary)]">
              آخر نشاط
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              قرارات هندسية مطبقة
            </p>
          </CardHeader>
          <CardContent className="pt-5">
            <ol className="space-y-5">
              <li className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--success-soft)] text-[var(--success)]">
                  <ShieldCheck aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">عزل المدارس والصلاحيات مفعلان</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                    <Clock3 aria-hidden="true" className="size-3.5" />
                    على جداول الحضور والأعذار وسائر النظام
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--info-soft)] text-[var(--interactive)]">
                  <Activity aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">فُعلت دورة الاعتماد</p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    مسودة، إرسال، اعتماد، إعادة فتح وقفل
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
                  <Sparkles aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">الأعذار مستقلة</p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    قبول العذر لا يغيّر حالة الحضور الأصلية
                  </p>
                </div>
              </li>
            </ol>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
