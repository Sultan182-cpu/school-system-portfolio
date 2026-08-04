import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/phase-two/action-form";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import { Pagination } from "@/components/phase-two/pagination";
import { DebouncedSafetySearch } from "@/components/phase-four-b/debounced-safety-search";
import {
  archiveCategoryAction,
  archiveLocationAction,
  saveCategoryAction,
  saveLocationAction,
} from "@/features/phase-four-b/actions";
import {
  getSafetyLocations,
  getSafetyOptions,
} from "@/features/phase-four-b/data";
import { locationTypeLabels } from "@/features/phase-four-b/types";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function LocationsPage({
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
    getSafetyLocations(flat),
    getSafetyOptions(),
  ]);
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="الأمن والسلامة"
        title="المواقع وتصنيفات الفحص"
        description="هيكل مرافق منضبط يدعم الأبناء والربط الاختياري بالفصول، دون إحداثيات دقيقة."
      />
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold">البحث والفلاتر</h2>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <DebouncedSafetySearch
              key={data.query.q ?? ""}
              initialValue={data.query.q ?? ""}
              label="البحث في مواقع السلامة"
              placeholder="اسم الموقع أو رمزه"
            />
            <Select name="type" defaultValue={data.query.type ?? ""}>
              <option value="">كل الأنواع</option>
              {Object.entries(locationTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select name="status" defaultValue={data.query.status ?? ""}>
              <option value="">كل الحالات</option>
              <option value="active">نشط</option>
              <option value="inactive">غير نشط</option>
            </Select>
            <Button type="submit">تطبيق</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-bold">
            {data.total.toLocaleString("ar-SA")} موقع مطابق
          </h2>
        </CardHeader>
        <CardContent>
          {data.items.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {data.items.map((location) => (
                <article key={location.id} className="rounded-xl border p-4">
                  <div className="flex justify-between gap-2">
                    <div>
                      <h3 className="font-bold">{location.name}</h3>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">
                        {location.code || "بلا رمز"} ·{" "}
                        {
                          locationTypeLabels[
                            location.location_type as keyof typeof locationTypeLabels
                          ]
                        }
                      </p>
                    </div>
                    <Badge
                      variant={
                        location.status === "active" ? "success" : "neutral"
                      }
                    >
                      {location.status === "active" ? "نشط" : "غير نشط"}
                    </Badge>
                  </div>
                  {data.canManage ? (
                    <details className="mt-4 rounded-lg bg-[var(--surface-soft)] p-3">
                      <summary className="cursor-pointer font-semibold">
                        تعديل الموقع أو أرشفته
                      </summary>
                      <ActionForm
                        action={saveLocationAction}
                        className="mt-3 grid gap-3"
                        submitLabel="حفظ التعديل"
                      >
                        <input type="hidden" name="id" value={location.id} />
                        <Field label="الاسم">
                          <Input
                            name="name"
                            defaultValue={location.name}
                            required
                            maxLength={100}
                          />
                        </Field>
                        <Field label="الرمز">
                          <Input
                            name="code"
                            defaultValue={location.code ?? ""}
                            dir="ltr"
                            maxLength={24}
                          />
                        </Field>
                        <Field label="النوع">
                          <Select
                            name="location_type"
                            defaultValue={location.location_type}
                          >
                            {Object.entries(locationTypeLabels).map(
                              ([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ),
                            )}
                          </Select>
                        </Field>
                        <Field label="الموقع الأب">
                          <Select
                            name="parent_location_id"
                            defaultValue={location.parent_location_id ?? ""}
                          >
                            <option value="">بلا أب</option>
                            {options.locations
                              .filter(
                                (candidate) =>
                                  candidate.status === "active" &&
                                  candidate.id !== location.id,
                              )
                              .map((candidate) => (
                                <option key={candidate.id} value={candidate.id}>
                                  {candidate.name}
                                </option>
                              ))}
                          </Select>
                        </Field>
                        <Field label="الفصل المرتبط">
                          <Select
                            name="classroom_id"
                            defaultValue={location.classroom_id ?? ""}
                          >
                            <option value="">بلا ربط</option>
                            {options.classrooms.map((classroom) => (
                              <option key={classroom.id} value={classroom.id}>
                                {classroom.name}
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="الحالة">
                          <Select name="status" defaultValue={location.status}>
                            <option value="active">نشط</option>
                            <option value="inactive">غير نشط</option>
                          </Select>
                        </Field>
                        <Field label="الوصف">
                          <Textarea
                            name="description"
                            defaultValue={location.description ?? ""}
                            maxLength={500}
                          />
                        </Field>
                      </ActionForm>
                      <ActionForm
                        action={archiveLocationAction}
                        className="mt-3"
                        submitLabel="أرشفة الموقع"
                      >
                        <input type="hidden" name="id" value={location.id} />
                      </ActionForm>
                    </details>
                  ) : null}
                  {options.permissions.createMaintenance ? (
                    <Button asChild variant="outline" size="sm" className="mt-3">
                      <Link href={`/maintenance/new?locationId=${location.id}`}>بلاغ صيانة للموقع</Link>
                    </Button>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed p-8 text-center">
              لا توجد مواقع مطابقة.
            </p>
          )}
          <Pagination
            page={data.page}
            pageCount={data.pageCount}
            total={data.total}
            pathname="/safety/locations"
            searchParams={flat}
          />
        </CardContent>
      </Card>

      {options.permissions.manageLocations ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <h2 className="font-bold">إضافة موقع</h2>
            </CardHeader>
            <CardContent>
              <ActionForm
                action={saveLocationAction}
                className="grid gap-4"
                submitLabel="حفظ الموقع"
              >
                <Field label="الاسم">
                  <Input name="name" required maxLength={100} />
                </Field>
                <Field label="الرمز">
                  <Input name="code" dir="ltr" maxLength={24} />
                </Field>
                <Field label="النوع">
                  <Select name="location_type">
                    {Object.entries(locationTypeLabels).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ),
                    )}
                  </Select>
                </Field>
                <Field label="الموقع الأب">
                  <Select name="parent_location_id">
                    <option value="">بلا أب</option>
                    {options.locations
                      .filter((location) => location.status === "active")
                      .map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.name}
                        </option>
                      ))}
                  </Select>
                </Field>
                <Field label="الفصل المرتبط">
                  <Select name="classroom_id">
                    <option value="">بلا ربط</option>
                    {options.classrooms.map((classroom) => (
                      <option key={classroom.id} value={classroom.id}>
                        {classroom.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="الوصف">
                  <Textarea name="description" maxLength={500} />
                </Field>
                <input type="hidden" name="status" value="active" />
              </ActionForm>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="font-bold">تصنيفات السلامة</h2>
            </CardHeader>
            <CardContent>
              <ActionForm
                action={saveCategoryAction}
                className="grid gap-4"
                submitLabel="حفظ التصنيف"
              >
                <Field label="الاسم">
                  <Input name="name" required maxLength={80} />
                </Field>
                <Field label="الرمز">
                  <Input name="code" required dir="ltr" maxLength={24} />
                </Field>
                <Field label="الوصف">
                  <Textarea name="description" maxLength={500} />
                </Field>
                <input type="hidden" name="status" value="active" />
              </ActionForm>
              <div className="mt-5 grid gap-2">
                {options.categories.map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[var(--surface-soft)] p-3 text-sm font-semibold"
                  >
                    <span>
                      {category.name} · {category.code}
                    </span>
                    <ActionForm
                      action={archiveCategoryAction}
                      submitLabel="أرشفة"
                    >
                      <input type="hidden" name="id" value={category.id} />
                    </ActionForm>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
