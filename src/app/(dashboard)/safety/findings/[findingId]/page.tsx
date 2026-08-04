import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import { Input } from "@/components/ui/input";
import {
  FindingStatusBadge,
  RiskBadge,
} from "@/components/phase-four-b/safety-badges";
import {
  assignFindingAction,
  findingTransitionAction,
  updateFindingAction,
} from "@/features/phase-four-b/actions";
import {
  getSafetyFinding,
  getSafetyOptions,
} from "@/features/phase-four-b/data";
import { formatSafetyDate } from "@/features/phase-four-b/types";

export const dynamic = "force-dynamic";

export default async function FindingPage({
  params,
}: {
  params: Promise<{ findingId: string }>;
}) {
  const { findingId } = await params;
  const [data, options] = await Promise.all([
    getSafetyFinding(findingId),
    getSafetyOptions(),
  ]);
  const finding = data.finding;
  const events = [...(finding.safety_finding_events ?? [])].sort(
    (a: { created_at: string }, b: { created_at: string }) =>
      a.created_at.localeCompare(b.created_at),
  );
  const activeStatuses = ["open", "assigned", "in_progress"];

  const transition = (action: string, label: string, needsReason = true) => (
    <ActionForm action={findingTransitionAction} submitLabel={label}>
      <input type="hidden" name="id" value={finding.id} />
      <input type="hidden" name="version" value={finding.version} />
      <input type="hidden" name="action" value={action} />
      {needsReason ? (
        <Field label="التوثيق">
          <Textarea name="summary" required maxLength={1000} />
        </Field>
      ) : null}
    </ActionForm>
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow={finding.reference_number}
        title={finding.title}
        description={`${finding.school_locations?.name ?? "—"} · ${finding.safety_categories?.name ?? "—"}`}
      />
      <Card>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <span className="text-xs text-[var(--ink-muted)]">الحالة</span>
            <div className="mt-1">
              <FindingStatusBadge value={finding.status} />
            </div>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">مستوى الخطر</span>
            <div className="mt-1">
              <RiskBadge value={finding.risk_level} />
            </div>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">المسؤول</span>
            <p className="mt-1 font-semibold">{finding.assigneeName}</p>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">
              الشدة / الاحتمالية
            </span>
            <p className="mt-1 font-semibold">
              {finding.severity} / {finding.likelihood}
            </p>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">الرؤية</span>
            <div className="mt-1">
              <Badge
                variant={
                  finding.visibility === "restricted" ? "warning" : "neutral"
                }
              >
                {finding.visibility === "restricted" ? "مقيد" : "عادي"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-bold">وصف الخطر والإجراء</h2>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="whitespace-pre-wrap text-sm">{finding.description}</p>
          <dl className="grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">الموعد</dt>
              <dd>{formatSafetyDate(finding.due_at)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">ملخص الحل</dt>
              <dd>{finding.resolution_summary ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">نتيجة التحقق</dt>
              <dd>{finding.verification_summary ?? "—"}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-bold">إجراءات دورة المعالجة</h2>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {finding.status === "open" && data.permissions.assign ? (
            <ActionForm action={assignFindingAction} submitLabel="إسناد الخطر">
              <input type="hidden" name="id" value={finding.id} />
              <input type="hidden" name="version" value={finding.version} />
              <Field label="المسؤول">
                <Select name="member_id" required>
                  {options.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="الموعد المستهدف">
                <Input
                  name="due_at"
                  type="datetime-local"
                  required={finding.risk_level !== "low"}
                />
              </Field>
            </ActionForm>
          ) : null}
          {activeStatuses.includes(finding.status) &&
          data.permissions.update ? (
            <ActionForm action={updateFindingAction} submitLabel="تحديث الموعد">
              <input type="hidden" name="id" value={finding.id} />
              <input type="hidden" name="version" value={finding.version} />
              <Field label="الموعد المستهدف الجديد">
                <Input name="due_at" type="datetime-local" required />
              </Field>
            </ActionForm>
          ) : null}
          {finding.status === "assigned" && data.permissions.update
            ? transition("start", "بدء المعالجة", false)
            : null}
          {finding.status === "in_progress" && data.permissions.resolve
            ? transition("resolve", "تسجيل الحل")
            : null}
          {finding.status === "resolved" && data.permissions.verify ? (
            <>
              {transition("verify", "التحقق من الحل")}
              {transition("reject", "رفض الحل وإعادته")}
            </>
          ) : null}
          {finding.status === "verified" && data.permissions.close ? (
            <>
              {transition("close", "إغلاق الخطر", false)}
              {transition("verification_failed", "فشل التحقق وإعادة المعالجة")}
            </>
          ) : null}
          {activeStatuses.includes(finding.status) && data.permissions.close
            ? transition("cancel", "إلغاء الخطر")
            : null}
          {finding.status === "closed" && data.permissions.reopen
            ? transition("reopen", "إعادة فتح الخطر")
            : null}
          {["closed", "cancelled"].includes(finding.status) &&
          data.permissions.archive
            ? transition("archive", "أرشفة", false)
            : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-bold">السجل الزمني الوظيفي</h2>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-3">
            {events.map(
              (event: {
                id: string;
                event_type: string;
                created_at: string;
                reason: string | null;
              }) => (
                <li
                  key={event.id}
                  className="border-r-2 border-[var(--interactive)] pr-4"
                >
                  <strong>{event.event_type.replaceAll("_", " ")}</strong>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {formatSafetyDate(event.created_at)}
                    {event.reason ? ` · ${event.reason}` : ""}
                  </p>
                </li>
              ),
            )}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
