import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "./form-controls";

export function ListFilters({
  kind,
  defaults,
  options,
}: {
  kind: "students" | "guardians" | "staff";
  defaults: Record<string, string | number>;
  options?: {
    years?: Array<{ id: string; name: string }>;
    stages?: Array<{ id: string; name: string }>;
    grades?: Array<{ id: string; name: string }>;
    classrooms?: Array<{ id: string; name: string; code?: string }>;
  };
}) {
  return (
    <form
      method="get"
      className="surface-card grid gap-4 p-4 sm:p-5 lg:grid-cols-6"
    >
      <label className="relative lg:col-span-2">
        <Search
          aria-hidden="true"
          className="absolute start-3 top-1/2 size-5 -translate-y-1/2 text-[var(--ink-muted)]"
        />
        <span className="sr-only">البحث</span>
        <Input
          type="search"
          name="q"
          defaultValue={defaults.q}
          maxLength={80}
          placeholder={
            kind === "staff"
              ? "الاسم أو الرقم الوظيفي"
              : kind === "guardians"
                ? "الاسم أو رقم الجوال"
                : "الاسم أو الرقم الطلابي"
          }
          className="ps-10"
        />
      </label>
      {kind === "students" ? (
        <>
          <Select name="year" defaultValue={defaults.year}>
            <option value="">كل السنوات</option>
            {options?.years?.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </Select>
          <Select name="stage" defaultValue={defaults.stage}>
            <option value="">كل المراحل</option>
            {options?.stages?.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </Select>
          <Select name="grade" defaultValue={defaults.grade}>
            <option value="">كل الصفوف</option>
            {options?.grades?.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </Select>
          <Select name="classroom" defaultValue={defaults.classroom}>
            <option value="">كل الفصول</option>
            {options?.classrooms?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} {item.code ? `— ${item.code}` : ""}
              </option>
            ))}
          </Select>
        </>
      ) : null}
      {kind === "staff" ? (
        <>
          <Select name="type" defaultValue={defaults.type}>
            <option value="">كل الأنواع</option>
            <option value="teacher">معلم/ـة</option>
            <option value="administrator">إداري/ـة</option>
            <option value="counselor">مرشد/ـة</option>
            <option value="support">دعم</option>
            <option value="other">أخرى</option>
          </Select>
          <Input
            name="job"
            defaultValue={defaults.job}
            placeholder="المسمى الوظيفي"
            maxLength={100}
          />
        </>
      ) : null}
      <Select name="status" defaultValue={defaults.status}>
        <option value="active">النشطون</option>
        {kind === "staff" ? <option value="on_leave">في إجازة</option> : null}
        {kind === "students" ? (
          <>
            <option value="transferred">منقولون</option>
            <option value="withdrawn">منسحبون</option>
            <option value="graduated">خريجون</option>
            <option value="suspended">موقوفون</option>
          </>
        ) : (
          <option value="inactive">غير النشطين</option>
        )}
        <option value="archived">المؤرشفون</option>
      </Select>
      <Select name="sort" defaultValue={defaults.sort}>
        <option value="name">الاسم</option>
        <option value="number">الرقم</option>
        <option value="created_at">الأحدث</option>
      </Select>
      <input type="hidden" name="direction" value="asc" />
      <Button type="submit" variant="interactive">تطبيق الفلاتر</Button>
    </form>
  );
}
