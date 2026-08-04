import Link from "next/link";
import { Archive, CalendarClock, History, LockKeyhole, MessageSquareText, UserRoundCog } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import { ConfirmArchive } from "@/components/phase-two/confirm-archive";
import { FollowUpUpdateForm } from "@/components/phase-four-a/follow-up-update-form";
import { PriorityBadge, StatusBadge, VisibilityBadge } from "@/components/phase-four-a/follow-up-badges";
import {
  addFollowUpCommentAction,
  archiveFollowUpAction,
  assignFollowUpAction,
  transitionFollowUpAction,
} from "@/features/phase-four-a/actions";
import { getFollowUp, getFollowUpOptions } from "@/features/phase-four-a/data";
import {
  assignmentRoleLabels,
  commentTypeLabels,
  statusLabels,
  type AssignmentRole,
  type CommentType,
  type FollowUpPriority,
  type FollowUpStatus,
  type VisibilityLevel,
} from "@/features/phase-four-a/types";
import { formatDateTime, isOverdue } from "@/features/phase-four-a/utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = { params: Promise<{ followUpId: string }> };

const eventLabels: Record<string, string> = {
  created: "أُنشئت المتابعة",
  details_updated: "حُدثت بيانات المتابعة",
  visibility_updated: "حُدث مستوى الرؤية",
  schedule_updated: "حُدث الموعد أو الخطوة القادمة",
  owner_changed: "تغير المسؤول الأساسي",
  assignee_added: "أضيف عضو إلى فريق المتابعة",
  assignee_removed: "أزيل عضو من فريق المتابعة",
  archived: "أُرشفت المتابعة",
};

export default async function FollowUpDetailPage({ params }: Props) {
  const { followUpId } = await params;
  const [detail, options] = await Promise.all([getFollowUp(followUpId), getFollowUpOptions()]);
  const { followUp, assignees, actorNames, permissions } = detail;
  const activeAssignees = assignees.filter((item) => !item.removed_at);
  const owner = activeAssignees.find((item) => item.assignment_role === "owner");
  const overdue = isOverdue(followUp.due_at, followUp.status as FollowUpStatus, followUp.archived_at);
  const timeline = [
    ...(followUp.follow_up_events ?? []).map((item: Record<string, unknown>) => ({ kind: "event", at: String(item.created_at), id: String(item.id), item })),
    ...(followUp.follow_up_status_history ?? []).map((item: Record<string, unknown>) => ({ kind: "status", at: String(item.changed_at), id: String(item.id), item })),
    ...(followUp.follow_up_comments ?? []).map((item: Record<string, unknown>) => ({ kind: "comment", at: String(item.created_at), id: String(item.id), item })),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  const version = Number(followUp.version);
  const terminal = ["completed", "cancelled"].includes(followUp.status);
  const targetHref = followUp.target_type === "student" ? `/students/${followUp.student_id}` : `/staff/${followUp.staff_id}`;

  return <div className="page-grid">
    <PageHeader eyebrow={followUp.reference_number} title={followUp.title} description={`${followUp.targetName} · ${followUp.categoryName}`} actions={<Button asChild variant="outline"><Link href={targetHref}>فتح ملف الهدف</Link></Button>} />
    {followUp.visibility === "restricted" ? <div className="flex items-center gap-3 rounded-xl bg-[var(--warning-soft)] p-4 text-sm font-semibold text-[var(--warning)]"><LockKeyhole aria-hidden="true" className="size-5" />هذه متابعة مقيدة؛ لا تشارك محتواها خارج نطاق المخولين.</div> : null}
    <section className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.75fr)]">
      <div className="grid content-start gap-5">
        <Card><CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">ملخص المتابعة</h2></CardHeader><CardContent className="grid gap-5"><div className="flex flex-wrap gap-2"><PriorityBadge priority={followUp.priority as FollowUpPriority} /><StatusBadge status={followUp.status as FollowUpStatus} /><VisibilityBadge visibility={followUp.visibility as VisibilityLevel} />{overdue ? <Badge variant="danger">متأخرة</Badge> : null}<Badge variant="neutral">الإصدار {version.toLocaleString("ar-SA")}</Badge></div><p className="whitespace-pre-wrap text-sm leading-7">{followUp.summary}</p><dl className="grid gap-4 border-t pt-5 text-sm sm:grid-cols-2"><div><dt className="text-[var(--ink-muted)]">المسؤول الأساسي</dt><dd className="mt-1 font-semibold">{owner?.name ?? "غير مسند"}</dd></div><div><dt className="text-[var(--ink-muted)]">الموعد المستهدف</dt><dd className="mt-1 font-semibold">{formatDateTime(followUp.due_at)}</dd></div><div><dt className="text-[var(--ink-muted)]">الخطوة القادمة</dt><dd className="mt-1 font-semibold">{formatDateTime(followUp.next_action_at)}</dd></div><div><dt className="text-[var(--ink-muted)]">آخر تحديث</dt><dd className="mt-1 font-semibold">{formatDateTime(followUp.updated_at)}</dd></div><div><dt className="text-[var(--ink-muted)]">تاريخ الإنشاء</dt><dd className="mt-1 font-semibold">{formatDateTime(followUp.created_at)}</dd></div>{followUp.completion_summary ? <div><dt className="text-[var(--ink-muted)]">نتيجة الإكمال</dt><dd className="mt-1 font-semibold">{followUp.completion_summary}</dd></div> : null}</dl></CardContent></Card>
        {permissions.update && !followUp.archived_at ? <Card><CardHeader><h2 className="text-xl font-bold text-[var(--primary)]">تعديل البيانات والمواعيد</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">لا يمكن تغيير الهدف أو الحالة من هذا النموذج.</p></CardHeader><CardContent><FollowUpUpdateForm followUp={followUp} categories={options.categories} canManageRestricted={permissions.restrictedManage} /></CardContent></Card> : null}
        <Card><CardHeader><h2 className="flex items-center gap-2 text-xl font-bold text-[var(--primary)]"><History aria-hidden="true" className="size-5" />السجل الزمني</h2><p className="mt-1 text-sm text-[var(--ink-muted)]">سجل وظيفي مرتب؛ لا يعرض تفاصيل Audit Log التقنية.</p></CardHeader><CardContent>{timeline.length ? <ol className="relative grid gap-5 border-r-2 border-[var(--outline)] pr-5">{timeline.map(({ kind, at, id, item }) => {
          const actorId = String(kind === "status" ? item.changed_by : item.created_by);
          const actor = actorNames.get(actorId) ?? "مستخدم مخول";
          let title = "حدث متابعة";
          let body: string | null = null;
          if (kind === "comment") { title = commentTypeLabels[item.comment_type as CommentType] ?? "تعليق"; body = String(item.body); }
          if (kind === "status") { title = `تغيرت الحالة إلى ${statusLabels[item.to_status as FollowUpStatus] ?? item.to_status}`; body = item.reason ? String(item.reason) : item.outcome_summary ? String(item.outcome_summary) : null; }
          if (kind === "event") title = eventLabels[String(item.event_type)] ?? "حدث متابعة";
          return <li key={`${kind}-${id}`} className="relative"><span className="absolute -right-[1.72rem] top-1 size-3 rounded-full bg-[var(--interactive)] ring-4 ring-white" /><div className="rounded-xl bg-[var(--surface-soft)] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><strong>{title}</strong><time className="text-xs text-[var(--ink-muted)]">{formatDateTime(at)}</time></div>{body ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{body}</p> : null}<p className="mt-2 text-xs text-[var(--ink-muted)]">بواسطة {actor}</p></div></li>;
        })}</ol> : <div className="rounded-xl border border-dashed p-6 text-center text-sm text-[var(--ink-muted)]">لا توجد أحداث بعد.</div>}</CardContent></Card>
      </div>
      <aside className="grid content-start gap-5">
        {permissions.comment && !followUp.archived_at ? <Card><CardHeader><h2 className="flex items-center gap-2 font-bold text-[var(--primary)]"><MessageSquareText aria-hidden="true" className="size-5" />إضافة تعليق</h2></CardHeader><CardContent><ActionForm action={addFollowUpCommentAction} submitLabel="إضافة إلى Timeline" className="grid gap-3"><input type="hidden" name="follow_up_id" value={followUp.id} /><Field label="النوع"><Select name="comment_type" defaultValue="update">{Object.entries(commentTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field><Field label="النص" hint="Append-only؛ أضف تصحيحًا جديدًا إذا أخطأت."><Textarea name="body" required minLength={2} maxLength={2000} /></Field></ActionForm></CardContent></Card> : null}
        <Card><CardHeader><h2 className="flex items-center gap-2 font-bold text-[var(--primary)]"><UserRoundCog aria-hidden="true" className="size-5" />فريق المتابعة</h2></CardHeader><CardContent className="grid gap-3">{activeAssignees.map((assignee) => <div key={assignee.id} className="flex items-center justify-between gap-3 rounded-xl border p-3"><div><strong className="text-sm">{assignee.name}</strong><p className="mt-1 text-xs text-[var(--ink-muted)]">{assignmentRoleLabels[assignee.assignment_role as AssignmentRole]}</p></div>{permissions.assign && assignee.assignment_role !== "owner" ? <ActionForm action={assignFollowUpAction} submitLabel="إزالة" className="contents"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="member_id" value={assignee.school_member_id} /><input type="hidden" name="assignment_role" value={assignee.assignment_role} /><input type="hidden" name="action" value="remove" /></ActionForm> : null}</div>)}{permissions.assign && !followUp.archived_at ? <><ActionForm action={assignFollowUpAction} submitLabel="تغيير المسؤول" className="grid gap-3 border-t pt-4"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="assignment_role" value="owner" /><input type="hidden" name="action" value="owner" /><Field label="مسؤول أساسي جديد"><Select name="member_id" required defaultValue=""><option value="">اختر عضوًا</option>{options.members.filter((member) => member.id !== owner?.school_member_id).map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}</Select></Field></ActionForm><ActionForm action={assignFollowUpAction} submitLabel="إضافة عضو" className="grid gap-3 border-t pt-4"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="action" value="add" /><Field label="العضو"><Select name="member_id" required defaultValue=""><option value="">اختر عضوًا</option>{options.members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}</Select></Field><Field label="الدور"><Select name="assignment_role" defaultValue="collaborator"><option value="collaborator">متعاون</option><option value="reviewer">مراجع</option></Select></Field></ActionForm></> : null}</CardContent></Card>
        {!followUp.archived_at && (permissions.changeStatus || permissions.complete || permissions.reopen) ? <Card><CardHeader><h2 className="flex items-center gap-2 font-bold text-[var(--primary)]"><CalendarClock aria-hidden="true" className="size-5" />إجراءات الحالة</h2></CardHeader><CardContent className="grid gap-4">{followUp.status === "new" && permissions.changeStatus ? <ActionForm action={transitionFollowUpAction} submitLabel="بدء العمل"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="action" value="start" /></ActionForm> : null}{followUp.status === "in_progress" && permissions.changeStatus ? <ActionForm action={transitionFollowUpAction} submitLabel="وضعها في الانتظار"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="action" value="wait" /></ActionForm> : null}{followUp.status === "waiting" && permissions.changeStatus ? <ActionForm action={transitionFollowUpAction} submitLabel="استئناف العمل"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="action" value="start" /></ActionForm> : null}{["in_progress", "waiting"].includes(followUp.status) && permissions.complete ? <ActionForm action={transitionFollowUpAction} submitLabel="إكمال المتابعة" className="grid gap-3 border-t pt-4"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="action" value="complete" /><Field label="ملخص النتيجة"><Textarea name="outcome_summary" required minLength={5} maxLength={1000} /></Field></ActionForm> : null}{["new", "in_progress", "waiting"].includes(followUp.status) && permissions.changeStatus ? <ActionForm action={transitionFollowUpAction} submitLabel="إلغاء المتابعة" className="grid gap-3 border-t pt-4"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="action" value="cancel" /><Field label="سبب الإلغاء"><Textarea name="reason" required minLength={3} maxLength={500} /></Field></ActionForm> : null}{terminal && permissions.reopen ? <ActionForm action={transitionFollowUpAction} submitLabel="إعادة فتح المتابعة" className="grid gap-3"><input type="hidden" name="follow_up_id" value={followUp.id} /><input type="hidden" name="expected_version" value={version} /><input type="hidden" name="action" value="reopen" /><Field label="سبب إعادة الفتح"><Textarea name="reason" required minLength={3} maxLength={500} /></Field></ActionForm> : null}</CardContent></Card> : null}
        {terminal && permissions.archive && !followUp.archived_at ? <Card><CardHeader><h2 className="flex items-center gap-2 font-bold text-[var(--primary)]"><Archive aria-hidden="true" className="size-5" />الأرشفة</h2></CardHeader><CardContent><ConfirmArchive action={archiveFollowUpAction} id={followUp.id} hiddenFields={{ follow_up_id: followUp.id, expected_version: String(version) }} label="أرشفة المتابعة" /></CardContent></Card> : null}
      </aside>
    </section>
  </div>;
}
