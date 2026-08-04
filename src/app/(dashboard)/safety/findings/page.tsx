import Link from "next/link";
import { ArrowUpLeft, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { DebouncedSafetySearch } from "@/components/phase-four-b/debounced-safety-search";
import {
  FindingStatusBadge,
  RiskBadge,
} from "@/components/phase-four-b/safety-badges";
import {
  getSafetyFindings,
  getSafetyOptions,
} from "@/features/phase-four-b/data";
import {
  findingStatusLabels,
  formatSafetyDate,
  riskLabels,
} from "@/features/phase-four-b/types";

export const dynamic = "force-dynamic";

export default async function FindingsPage({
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
    getSafetyFindings(flat),
    getSafetyOptions(),
  ]);
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="الإجراءات التصحيحية"
        title="مخاطر وملاحظات السلامة"
        description="قائمة موجزة لا تعرض الوصف الكامل، والمحتوى المقيد مخفي بقاعدة البيانات."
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
              label="البحث في مخاطر السلامة"
              placeholder="الرقم أو العنوان"
            />
            <Select name="status" defaultValue={data.query.status ?? ""}>
              <option value="">كل الحالات</option>
              {Object.entries(findingStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select name="risk" defaultValue={data.query.risk ?? ""}>
              <option value="">كل مستويات الخطر</option>
              {Object.entries(riskLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select name="severity" defaultValue={data.query.severity ?? ""}>
              <option value="">كل الشدات</option>
              {Object.entries(riskLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select name="location" defaultValue={data.query.location ?? ""}>
              <option value="">كل المواقع</option>
              {options.locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </Select>
            <Select name="category" defaultValue={data.query.category ?? ""}>
              <option value="">كل التصنيفات</option>
              {options.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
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
            <Select
              name="visibility"
              defaultValue={data.query.visibility ?? ""}
            >
              <option value="">كل مستويات الرؤية</option>
              <option value="standard">عادية</option>
              <option value="restricted">مقيدة</option>
            </Select>
            <Input
              type="date"
              name="from"
              defaultValue={data.query.from ?? ""}
              aria-label="تاريخ الرصد من"
            />
            <Input
              type="date"
              name="to"
              defaultValue={data.query.to ?? ""}
              aria-label="تاريخ الرصد إلى"
            />
            <Select name="sort" defaultValue={data.query.sort}>
              <option value="updated_desc">الأحدث تحديثًا</option>
              <option value="due_asc">الأقرب موعدًا</option>
            </Select>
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
            {data.total.toLocaleString("ar-SA")} خطر مطابق
          </h2>
        </CardHeader>
        <CardContent>
          {data.items.length ? (
            <div className="grid gap-3">
              {data.items.map((finding) => (
                <article key={finding.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {finding.reference_number}
                      </span>
                      <h3 className="mt-1 font-bold">{finding.title}</h3>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">
                        {finding.locationName} · {finding.categoryName} · الجولة{" "}
                        {finding.inspectionReference}
                      </p>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">
                        المسؤول: {finding.assigneeName} · الموعد:{" "}
                        {formatSafetyDate(finding.due_at)} · التحديث:{" "}
                        {formatSafetyDate(finding.updated_at)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <RiskBadge value={finding.risk_level} />
                      <FindingStatusBadge value={finding.status} />
                    </div>
                  </div>
                  <Button asChild size="sm" variant="outline" className="mt-3">
                    <Link href={`/safety/findings/${finding.id}`}>
                      التفاصيل
                      <ArrowUpLeft className="size-4" />
                    </Link>
                  </Button>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <ShieldAlert className="mx-auto size-8" />
              <p className="mt-2">لا توجد مخاطر ظاهرة.</p>
            </div>
          )}
          <Pagination
            page={data.page}
            pageCount={data.pageCount}
            total={data.total}
            pathname="/safety/findings"
            searchParams={flat}
          />
        </CardContent>
      </Card>
    </div>
  );
}
