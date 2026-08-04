import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/phase-two/action-form";
import { TemplateEditor } from "@/components/phase-four-b/template-editor";
import { templateAction } from "@/features/phase-four-b/actions";
import {
  getSafetyOptions,
  getSafetyTemplate,
} from "@/features/phase-four-b/data";

export const dynamic = "force-dynamic";

export default async function TemplatePage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const [data, options] = await Promise.all([
    getSafetyTemplate(templateId),
    getSafetyOptions(),
  ]);
  const template = data.template;
  const items = [...(template.safety_checklist_items ?? [])].sort(
    (left: { sequence: number }, right: { sequence: number }) =>
      left.sequence - right.sequence,
  );
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow={`${template.code} · النسخة ${template.version}`}
        title={template.name}
        description={template.description || "قالب فحص بلا وصف."}
      />
      <Card>
        <CardHeader className="flex flex-row justify-between">
          <h2 className="font-bold">حالة الإصدار</h2>
          <Badge
            variant={
              template.status === "active"
                ? "success"
                : template.status === "draft"
                  ? "warning"
                  : "neutral"
            }
          >
            {template.status}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {template.status === "draft" && data.permissions.update ? (
            <ActionForm action={templateAction} submitLabel="تفعيل الإصدار">
              <input type="hidden" name="id" value={template.id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value="activate" />
            </ActionForm>
          ) : null}
          {template.status !== "draft" && data.permissions.update ? (
            <ActionForm action={templateAction} submitLabel="إنشاء نسخة جديدة">
              <input type="hidden" name="id" value={template.id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value="version" />
            </ActionForm>
          ) : null}
          {data.permissions.archive ? (
            <ActionForm action={templateAction} submitLabel="أرشفة">
              <input type="hidden" name="id" value={template.id} />
              <input type="hidden" name="version" value={template.version} />
              <input type="hidden" name="action" value="archive" />
            </ActionForm>
          ) : null}
        </CardContent>
      </Card>

      {template.status === "draft" && data.permissions.update ? (
        <Card>
          <CardHeader>
            <h2 className="font-bold">تحرير المسودة وترتيب العناصر</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              الحفظ يستبدل عناصر المسودة ذريًا، ولا يغير أي جولة تاريخية.
            </p>
          </CardHeader>
          <CardContent>
            <TemplateEditor
              template={{ ...template, items }}
              categories={options.categories
                .filter((category) => category.status === "active")
                .map((category) => ({ id: category.id, name: category.name }))}
              locations={options.locations
                .filter((location) => location.status === "active")
                .map((location) => ({
                  id: location.id,
                  name: location.name,
                  location_type: location.location_type,
                }))}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <h2 className="font-bold">
              عناصر القائمة ({items.length.toLocaleString("ar-SA")})
            </h2>
          </CardHeader>
          <CardContent className="grid gap-3">
            {items.map(
              (item: {
                id: string;
                sequence: number;
                title: string;
                required: boolean;
                default_severity: string;
                description: string | null;
                guidance: string | null;
              }) => (
                <article key={item.id} className="rounded-xl border p-4">
                  <span className="text-xs text-[var(--ink-muted)]">
                    {item.sequence} · {item.required ? "إلزامي" : "اختياري"} ·
                    شدة {item.default_severity}
                  </span>
                  <h3 className="mt-1 font-bold">{item.title}</h3>
                  {item.description ? (
                    <p className="mt-1 text-sm">{item.description}</p>
                  ) : null}
                  {item.guidance ? (
                    <p className="mt-2 text-xs text-[var(--ink-muted)]">
                      إرشاد: {item.guidance}
                    </p>
                  ) : null}
                </article>
              ),
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <h2 className="font-bold">سجل النسخ</h2>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {data.versions.map((version) => (
            <Badge
              key={version.id}
              variant={version.id === template.id ? "info" : "neutral"}
            >
              v{version.version} · {version.status}
            </Badge>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
