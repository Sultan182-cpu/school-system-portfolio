import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import { ActionForm } from "@/components/phase-two/action-form";
import {
  InspectionStatusBadge,
  ResultBadge,
  RiskBadge,
} from "@/components/phase-four-b/safety-badges";
import {
  approveNoActionAction,
  assignInspectionAction,
  createFindingAction,
  inspectionTransitionAction,
  startInspectionAction,
} from "@/features/phase-four-b/actions";
import {
  getSafetyInspection,
  getSafetyOptions,
} from "@/features/phase-four-b/data";
import { formatSafetyDate } from "@/features/phase-four-b/types";

export const dynamic = "force-dynamic";

type InspectionItem = {
  id: string;
  sequence: number;
  title: string;
  result: string | null;
  finding_summary: string | null;
  no_action_reason: string | null;
  category_id: string;
  default_severity: string;
  safety_categories: { name: string } | null;
};

export default async function InspectionPage({
  params,
}: {
  params: Promise<{ inspectionId: string }>;
}) {
  const { inspectionId } = await params;
  const [data, options] = await Promise.all([
    getSafetyInspection(inspectionId),
    getSafetyOptions(),
  ]);
  const inspection = data.inspection;
  const items = [...(inspection.safety_inspection_items ?? [])].sort(
    (a: InspectionItem, b: InspectionItem) => a.sequence - b.sequence,
  );
  const events = [...(inspection.safety_inspection_events ?? [])].sort(
    (a: { created_at: string }, b: { created_at: string }) =>
      a.created_at.localeCompare(b.created_at),
  );
  const findingItemIds = new Set(
    (inspection.safety_findings ?? []).map(
      (finding: { inspection_item_id: string }) => finding.inspection_item_id,
    ),
  );
  const actionableStatuses = ["scheduled", "in_progress"];
  const terminalStatuses = ["completed", "cancelled"];

  const transition = (action: string, label: string, reasonLabel?: string) => (
    <ActionForm action={inspectionTransitionAction} submitLabel={label}>
      <input type="hidden" name="id" value={inspection.id} />
      <input type="hidden" name="version" value={inspection.version} />
      <input type="hidden" name="action" value={action} />
      {reasonLabel ? (
        <Field label={reasonLabel}>
          <Textarea name="summary" required maxLength={500} />
        </Field>
      ) : null}
    </ActionForm>
  );

  return (
    <div className="page-grid">
      <PageHeader
        eyebrow={inspection.reference_number}
        title={inspection.title}
        description={`${inspection.school_locations?.name ?? "—"} · ${inspection.safety_checklist_templates?.name ?? "—"} — نسخة ${inspection.template_version}`}
        actions={
          data.permissions.execute &&
          actionableStatuses.includes(inspection.status) ? (
            <Button asChild>
              <Link href={`/safety/inspections/${inspection.id}/execute`}>
                تنفيذ الجولة
              </Link>
            </Button>
          ) : null
        }
      />

      <Card>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <span className="text-xs text-[var(--ink-muted)]">الحالة</span>
            <div className="mt-1">
              <InspectionStatusBadge value={inspection.status} />
            </div>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">المسؤول</span>
            <p className="mt-1 font-semibold">{inspection.assigneeName}</p>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">الموعد</span>
            <p className="mt-1 font-semibold">
              {formatSafetyDate(inspection.scheduled_for)}
            </p>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">البداية</span>
            <p className="mt-1 font-semibold">
              {formatSafetyDate(inspection.started_at)}
            </p>
          </div>
          <div>
            <span className="text-xs text-[var(--ink-muted)]">الإصدار</span>
            <p className="mt-1 font-semibold">{inspection.version}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-bold">نتائج الفحص</h2>
        </CardHeader>
        <CardContent className="grid gap-3">
          {items.map((item: InspectionItem) => {
            const isAdverse = ["needs_attention", "hazard"].includes(
              item.result ?? "",
            );
            const hasFinding = findingItemIds.has(item.id);
            return (
              <article key={item.id} className="rounded-xl border p-4">
                <div className="flex justify-between gap-3">
                  <div>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {item.sequence} ·{" "}
                      {item.safety_categories?.name ?? "تصنيف"}
                    </span>
                    <h3 className="mt-1 font-bold">{item.title}</h3>
                    {item.finding_summary ? (
                      <p className="mt-2 text-sm">{item.finding_summary}</p>
                    ) : null}
                    {item.no_action_reason ? (
                      <p className="mt-2 rounded-lg bg-[var(--surface-soft)] p-2 text-sm">
                        قرار المراجع بعدم الإجراء: {item.no_action_reason}
                      </p>
                    ) : null}
                  </div>
                  <ResultBadge value={item.result} />
                </div>

                {data.permissions.createFinding && isAdverse && !hasFinding ? (
                  <details className="mt-4 rounded-lg bg-[var(--surface-soft)] p-3">
                    <summary className="cursor-pointer font-semibold">
                      إنشاء خطر وإجراء تصحيحي
                    </summary>
                    <ActionForm
                      action={createFindingAction}
                      className="mt-3 grid gap-3"
                      submitLabel="تسجيل الخطر"
                    >
                      <input
                        type="hidden"
                        name="inspection_id"
                        value={inspection.id}
                      />
                      <input
                        type="hidden"
                        name="inspection_item_id"
                        value={item.id}
                      />
                      <input
                        type="hidden"
                        name="location_id"
                        value={inspection.location_id}
                      />
                      <input
                        type="hidden"
                        name="category_id"
                        value={item.category_id}
                      />
                      <Field label="العنوان">
                        <Input name="title" required maxLength={160} />
                      </Field>
                      <Field label="الوصف">
                        <Textarea
                          name="description"
                          defaultValue={item.finding_summary ?? ""}
                          required
                          maxLength={1200}
                        />
                      </Field>
                      <Field label="الشدة">
                        <Select
                          name="severity"
                          defaultValue={item.default_severity}
                        >
                          <option value="low">منخفضة</option>
                          <option value="medium">متوسطة</option>
                          <option value="high">عالية</option>
                          <option value="critical">حرجة</option>
                        </Select>
                      </Field>
                      <Field label="الاحتمالية">
                        <Select name="likelihood">
                          <option value="unlikely">غير محتملة</option>
                          <option value="possible">ممكنة</option>
                          <option value="likely">مرجحة</option>
                          <option value="almost_certain">شبه مؤكدة</option>
                        </Select>
                      </Field>
                      <Field label="الرؤية">
                        <Select name="visibility">
                          <option value="standard">عادية</option>
                          <option value="restricted">مقيدة</option>
                        </Select>
                      </Field>
                    </ActionForm>
                  </details>
                ) : null}

                {data.permissions.review &&
                isAdverse &&
                !hasFinding &&
                !item.no_action_reason &&
                ["submitted", "reviewed"].includes(inspection.status) ? (
                  <details className="mt-4 rounded-lg border border-dashed p-3">
                    <summary className="cursor-pointer font-semibold">
                      اعتماد عدم الحاجة إلى إجراء تصحيحي
                    </summary>
                    <ActionForm
                      action={approveNoActionAction}
                      className="mt-3"
                      submitLabel="اعتماد القرار"
                    >
                      <input
                        type="hidden"
                        name="inspection_id"
                        value={inspection.id}
                      />
                      <input type="hidden" name="item_id" value={item.id} />
                      <input
                        type="hidden"
                        name="version"
                        value={inspection.version}
                      />
                      <Field label="مبرر القرار">
                        <Textarea
                          name="reason"
                          required
                          minLength={3}
                          maxLength={500}
                        />
                      </Field>
                    </ActionForm>
                  </details>
                ) : null}
              </article>
            );
          })}
        </CardContent>
      </Card>

      {(inspection.safety_findings ?? []).length ? (
        <Card>
          <CardHeader>
            <h2 className="font-bold">المخاطر الناتجة</h2>
          </CardHeader>
          <CardContent className="grid gap-2">
            {inspection.safety_findings.map(
              (finding: {
                id: string;
                reference_number: string;
                title: string;
                risk_level: string;
              }) => (
                <Link
                  key={finding.id}
                  href={`/safety/findings/${finding.id}`}
                  className="flex items-center justify-between rounded-xl border p-3"
                >
                  <span>
                    <strong>{finding.title}</strong>
                    <small className="mt-1 block font-mono">
                      {finding.reference_number}
                    </small>
                  </span>
                  <RiskBadge value={finding.risk_level} />
                </Link>
              ),
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <h2 className="font-bold">إجراءات الإدارة والاعتماد</h2>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {data.permissions.assign &&
          actionableStatuses.includes(inspection.status) ? (
            <ActionForm
              action={assignInspectionAction}
              submitLabel="تحديث المسؤول"
            >
              <input type="hidden" name="id" value={inspection.id} />
              <input type="hidden" name="version" value={inspection.version} />
              <Field label="مسؤول الجولة">
                <Select
                  name="member_id"
                  defaultValue={inspection.assigned_to}
                  required
                >
                  {options.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </ActionForm>
          ) : null}
          {inspection.status === "scheduled" && data.permissions.execute ? (
            <ActionForm action={startInspectionAction} submitLabel="بدء الجولة">
              <input type="hidden" name="id" value={inspection.id} />
              <input type="hidden" name="version" value={inspection.version} />
            </ActionForm>
          ) : null}
          {inspection.status === "submitted" && data.permissions.review
            ? transition("review", "اعتماد المراجعة")
            : null}
          {["submitted", "reviewed"].includes(inspection.status) &&
          data.permissions.review
            ? transition("return", "إعادة للتصحيح", "السبب")
            : null}
          {inspection.status === "reviewed" && data.permissions.complete
            ? transition("complete", "إكمال الجولة")
            : null}
          {actionableStatuses.includes(inspection.status) &&
          data.permissions.complete
            ? transition("cancel", "إلغاء الجولة", "سبب الإلغاء")
            : null}
          {inspection.status === "completed" && data.permissions.reopen
            ? transition("reopen", "إعادة فتح", "السبب")
            : null}
          {terminalStatuses.includes(inspection.status) &&
          data.permissions.archive
            ? transition("archive", "أرشفة الجولة")
            : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-bold">السجل الزمني</h2>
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
