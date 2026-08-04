import Link from "next/link";
import { ArrowUpLeft, ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import { ActionForm } from "@/components/phase-two/action-form";
import { Pagination } from "@/components/phase-two/pagination";
import { DebouncedSafetySearch } from "@/components/phase-four-b/debounced-safety-search";
import { createTemplateAction } from "@/features/phase-four-b/actions";
import {
  getSafetyOptions,
  getSafetyTemplates,
} from "@/features/phase-four-b/data";
export const dynamic = "force-dynamic";
export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams,
    s = Object.fromEntries(
      Object.entries(raw).flatMap(([key, value]) =>
        typeof value === "string" ? [[key, value]] : [],
      ),
    );
  const [d, o] = await Promise.all([getSafetyTemplates(s), getSafetyOptions()]);
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="قوائم الفحص"
        title="قوالب السلامة وإصداراتها"
        description="النسخ المنشورة ثابتة تاريخيًا؛ أي تطوير لاحق يبدأ كنسخة مسودة جديدة."
      />
      <Card>
        <CardHeader>
          <h2 className="font-bold">البحث والفلاتر</h2>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <DebouncedSafetySearch
              key={d.query.q ?? ""}
              initialValue={d.query.q ?? ""}
              label="البحث في قوالب السلامة"
              placeholder="اسم القالب أو رمزه"
            />
            <Select name="status" defaultValue={d.query.status ?? ""}>
              <option value="">كل الحالات</option>
              <option value="draft">مسودة</option>
              <option value="active">نشط</option>
              <option value="inactive">غير نشط</option>
            </Select>
            <Select name="scope" defaultValue={d.query.scope ?? ""}>
              <option value="">كل النطاقات</option>
              <option value="general">عام</option>
              <option value="location_type">نوع موقع</option>
              <option value="specific_location">موقع محدد</option>
            </Select>
            <Button>تطبيق</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="font-bold">
            {d.total.toLocaleString("ar-SA")} قالب مطابق
          </h2>
        </CardHeader>
        <CardContent>
          {d.items.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {d.items.map((t) => (
                <article key={t.id} className="rounded-xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {t.code} · v{t.version}
                      </span>
                      <h3 className="mt-1 font-bold">{t.name}</h3>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">
                        {t.scope} · {(t.safety_checklist_items ?? []).length}{" "}
                        عنصر
                      </p>
                    </div>
                    <Badge
                      variant={
                        t.status === "active"
                          ? "success"
                          : t.status === "draft"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {t.status}
                    </Badge>
                  </div>
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href={`/safety/templates/${t.id}`}>
                      التفاصيل
                      <ArrowUpLeft className="size-4" />
                    </Link>
                  </Button>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <ClipboardList className="mx-auto size-8" />
              <p className="mt-2">لا توجد قوالب.</p>
            </div>
          )}
          <Pagination
            page={d.page}
            pageCount={d.pageCount}
            total={d.total}
            pathname="/safety/templates"
            searchParams={s}
          />
        </CardContent>
      </Card>
      {d.permissions.create ? (
        <Card>
          <CardHeader>
            <h2 className="font-bold">قالب مسودة جديد</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              ابدأ بعنصر واحد، ثم أضف العناصر ورتبها داخل صفحة المسودة.
            </p>
          </CardHeader>
          <CardContent>
            <ActionForm
              action={createTemplateAction}
              submitLabel="إنشاء المسودة"
              className="grid gap-4 sm:grid-cols-2"
            >
              <Field label="اسم القالب">
                <Input name="name" required maxLength={120} />
              </Field>
              <Field label="الرمز">
                <Input name="code" required dir="ltr" maxLength={24} />
              </Field>
              <Field label="النطاق">
                <Select name="scope">
                  <option value="general">عام</option>
                  <option value="location_type">نوع موقع</option>
                  <option value="specific_location">موقع محدد</option>
                </Select>
              </Field>
              <Field label="نوع الموقع للنطاق">
                <Select name="location_type">
                  <option value="">غير محدد</option>
                  <option value="corridor">ممر</option>
                  <option value="laboratory">مختبر</option>
                  <option value="classroom">فصل</option>
                  <option value="other">أخرى</option>
                </Select>
              </Field>
              <Field label="الموقع المحدد">
                <Select name="location_id">
                  <option value="">غير محدد</option>
                  {o.locations
                    .filter((l) => l.status === "active")
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="الوصف">
                <Textarea name="description" maxLength={800} />
              </Field>
              <div className="sm:col-span-2 rounded-xl bg-[var(--surface-soft)] p-4">
                <h3 className="font-bold">العنصر الأول</h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="التصنيف">
                    <Select name="category_id" required>
                      {o.categories
                        .filter((c) => c.status === "active")
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </Select>
                  </Field>
                  <Field label="العنوان">
                    <Input name="item_title" required maxLength={180} />
                  </Field>
                  <Field label="الشدة المقترحة">
                    <Select name="default_severity">
                      <option value="low">منخفضة</option>
                      <option value="medium">متوسطة</option>
                      <option value="high">عالية</option>
                      <option value="critical">حرجة</option>
                    </Select>
                  </Field>
                  <Field label="الوصف">
                    <Textarea name="item_description" maxLength={800} />
                  </Field>
                  <Field label="الإرشاد">
                    <Textarea name="guidance" maxLength={800} />
                  </Field>
                </div>
              </div>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
