import Link from "next/link";
import { ArrowRight, School } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getClassroomAssignments } from "@/features/phase-three-a/data";
import { getCustodyAssets } from "@/features/phase-four-c/data";
import { assetStatusLabels } from "@/features/phase-four-c/types";

const typeLabels: Record<string, string> = {
  subject_teacher: "معلم مادة",
  homeroom_teacher: "رائد فصل",
  attendance_recorder: "مسجل حضور",
  assistant_teacher: "معلم مساعد",
};
const name = (value: unknown, fallback = "—") =>
  value && typeof value === "object" && "name" in value
    ? String(value.name ?? fallback)
    : fallback;

export default async function ClassroomPage({
  params,
}: {
  params: Promise<{ classroomId: string }>;
}) {
  const { classroomId } = await params;
  const [{ classroom, assignments }, custodyAssets] = await Promise.all([
    getClassroomAssignments(classroomId), getCustodyAssets("classroom", classroomId),
  ]);
  const current = assignments.filter((item) => item.status === "active");
  const history = assignments.filter((item) => item.status !== "active");

  const group = (title: string, items: typeof assignments) => (
    <Card>
      <CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">{title}</h2></CardHeader>
      <CardContent className="grid gap-3">
        {items.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-[var(--ink-muted)]">لا توجد تكليفات في هذه المجموعة.</p> : items.map((item) => (
          <article key={item.id} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h3 className="font-bold">{typeLabels[item.assignment_type] ?? item.assignment_type}</h3><p className="mt-1 text-sm text-[var(--ink-muted)]">{name(item.staff)} · {name(item.subjects, "بدون مادة")}</p></div>
              <Badge variant={item.status === "active" ? "success" : item.status === "archived" ? "danger" : "neutral"}>{item.status === "active" ? "حالي" : item.status === "completed" ? "مكتمل" : item.status === "archived" ? "مؤرشف" : "غير نشط"}</Badge>
            </div>
            <p className="mt-3 text-xs text-[var(--ink-muted)]">{item.starts_on} — {item.ends_on ?? "نهاية السنة"}</p>
          </article>
        ))}
      </CardContent>
    </Card>
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="تفاصيل الفصل"
        title={`الفصل ${classroom.name} — ${classroom.code}`}
        description={`${name(classroom.grade_levels)} · ${name(classroom.academic_years)}`}
        actions={<Button asChild variant="outline"><Link href="/academic/teacher-assignments"><ArrowRight aria-hidden="true" className="size-4" />العودة للتكليفات</Link></Button>}
      />
      <div className="surface-card flex items-center gap-4 p-5"><span className="grid size-12 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]"><School aria-hidden="true" className="size-6" /></span><div><strong>حالة الفصل</strong><p className="text-sm text-[var(--ink-muted)]">{classroom.status === "active" ? "نشط ومتاح للتكليف" : classroom.status}</p></div></div>
      <div className="grid gap-6 xl:grid-cols-2">{group("التكليفات الحالية", current)}{group("السجل السابق", history)}</div>
      {custodyAssets ? <Card><CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">أصول وعهد الفصل</h2></CardHeader><CardContent className="grid gap-3">{custodyAssets.length?custodyAssets.map(item=>{const asset=Array.isArray(item.assets)?item.assets[0]:item.assets;return asset?<article key={item.id} className="rounded-xl border p-4"><strong>{asset.asset_number} — {asset.name}</strong><p className="text-sm text-[var(--ink-muted)]">{assetStatusLabels[asset.operational_status as keyof typeof assetStatusLabels]}</p><Button asChild variant="outline" size="sm" className="mt-2"><Link href={`/assets/${asset.id}`}>فتح الأصل</Link></Button></article>:null}):<p className="rounded-xl border border-dashed p-6 text-center">لا توجد أصول مسندة للفصل.</p>}</CardContent></Card>:null}
    </div>
  );
}
