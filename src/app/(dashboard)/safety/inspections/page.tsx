import Link from "next/link";
import { ArrowUpLeft, ClipboardCheck, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { DebouncedSafetySearch } from "@/components/phase-four-b/debounced-safety-search";
import {
  InspectionStatusBadge,
  PriorityBadge,
} from "@/components/phase-four-b/safety-badges";
import {
  getSafetyInspections,
  getSafetyOptions,
} from "@/features/phase-four-b/data";
import {
  formatSafetyDate,
  inspectionStatusLabels,
  priorityLabels,
} from "@/features/phase-four-b/types";

export const dynamic = "force-dynamic";

export default async function InspectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const flat = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) =>
      typeof value === "string" ? [[key, value]] : [],
    ),
  );
  const [data, options] = await Promise.all([
    getSafetyInspections(flat),
    getSafetyOptions(),
  ]);
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="الجولات التفقدية"
        title="قائمة الجولات"
        description="ملخص مجمّع للتقدم والمخاطر، دون تحميل نتائج البنود الكاملة."
        actions={
          data.canCreate ? (
            <Button asChild>
              <Link href="/safety/inspections/new">
                <Plus className="size-4" />
                جولة جديدة
              </Link>
            </Button>
          ) : null
        }
      />
      <Card>
        <CardHeader>
          <h2 className="font-bold">البحث والفلاتر</h2>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
            <DebouncedSafetySearch
              key={data.query.q ?? ""}
              initialValue={data.query.q ?? ""}
              label="البحث في الجولات"
              placeholder="الرقم أو العنوان"
            />
            <Select name="status" defaultValue={data.query.status ?? ""}>
              <option value="">كل الحالات</option>
              {Object.entries(inspectionStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select name="priority" defaultValue={data.query.priority ?? ""}>
              <option value="">كل الأولويات</option>
              {Object.entries(priorityLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select name="type" defaultValue={data.query.type ?? ""}>
              <option value="">كل الأنواع</option>
              <option value="scheduled">مجدولة</option>
              <option value="ad_hoc">طارئة</option>
              <option value="follow_up">متابعة</option>
            </Select>
            <Select name="location" defaultValue={data.query.location ?? ""}>
              <option value="">كل المواقع</option>
              {options.locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </Select>
            <Select name="template" defaultValue={data.query.template ?? ""}>
              <option value="">كل القوالب</option>
              {options.templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </Select>
            <Select name="assignee" defaultValue={data.query.assignee ?? ""}>
              <option value="">كل المسؤولين</option>
              {options.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </Select>
            <Select name="sort" defaultValue={data.query.sort}>
              <option value="scheduled_desc">الأحدث موعدًا</option>
              <option value="scheduled_asc">الأقرب موعدًا</option>
              <option value="updated_desc">الأحدث تحديثًا</option>
            </Select>
            <Input
              type="date"
              name="from"
              defaultValue={data.query.from ?? ""}
              aria-label="موعد الجولة من"
            />
            <Input
              type="date"
              name="to"
              defaultValue={data.query.to ?? ""}
              aria-label="موعد الجولة إلى"
            />
            <label className="flex h-12 items-center gap-2 rounded-xl border px-4 text-sm">
              <input
                type="checkbox"
                name="overdue"
                value="1"
                defaultChecked={data.query.overdue === "1"}
              />
              المتأخرة فقط
            </label>
            <Button>تطبيق</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="font-bold">
            {data.total.toLocaleString("ar-SA")} جولة مطابقة
          </h2>
        </CardHeader>
        <CardContent>
          {data.items.length ? (
            <div className="grid gap-3">
              {data.items.map((inspection) => (
                <article key={inspection.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {inspection.reference_number}
                      </span>
                      <h3 className="mt-1 font-bold">{inspection.title}</h3>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">
                        {inspection.locationName} · {inspection.templateName} ·{" "}
                        {formatSafetyDate(inspection.scheduled_for)}
                      </p>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">
                        المسؤول: {inspection.assigneeName}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <PriorityBadge value={inspection.priority} />
                      <InspectionStatusBadge value={inspection.status} />
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                    <span>
                      التقدم: {inspection.answered}/{inspection.total}
                    </span>
                    <span>المخاطر: {inspection.findingCount}</span>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/safety/inspections/${inspection.id}`}>
                        فتح
                        <ArrowUpLeft className="size-4" />
                      </Link>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <ClipboardCheck className="mx-auto size-8" />
              <p className="mt-2">لا توجد جولات مطابقة.</p>
            </div>
          )}
          <Pagination
            page={data.page}
            pageCount={data.pageCount}
            total={data.total}
            pathname="/safety/inspections"
            searchParams={flat}
          />
        </CardContent>
      </Card>
    </div>
  );
}
