"use client";

import { useActionState, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Select, Textarea } from "@/components/phase-two/form-controls";
import { initialActionState } from "@/features/phase-two/types";
import { updateTemplateAction } from "@/features/phase-four-b/actions";

type EditorItem = {
  key: string;
  category_id: string;
  title: string;
  description: string;
  response_type: "pass_fail" | "status" | "yes_no" | "text";
  required: boolean;
  default_severity: "low" | "medium" | "high" | "critical";
  guidance: string;
};

type TemplateValue = {
  id: string;
  version: number;
  name: string;
  code: string;
  description: string | null;
  scope: "general" | "location_type" | "specific_location";
  location_type: string | null;
  location_id: string | null;
  items: Array<{
    id: string;
    category_id: string;
    title: string;
    description: string | null;
    response_type: EditorItem["response_type"];
    required: boolean;
    default_severity: EditorItem["default_severity"];
    guidance: string | null;
    sequence: number;
  }>;
};

const blankItem = (): EditorItem => ({
  key: crypto.randomUUID(),
  category_id: "",
  title: "",
  description: "",
  response_type: "status",
  required: true,
  default_severity: "medium",
  guidance: "",
});

export function TemplateEditor({
  template,
  categories,
  locations,
}: {
  template: TemplateValue;
  categories: Array<{ id: string; name: string }>;
  locations: Array<{ id: string; name: string; location_type: string }>;
}) {
  const [state, action, pending] = useActionState(
    updateTemplateAction,
    initialActionState,
  );
  const [name, setName] = useState(template.name);
  const [code, setCode] = useState(template.code);
  const [description, setDescription] = useState(template.description ?? "");
  const [scope, setScope] = useState(template.scope);
  const [locationType, setLocationType] = useState(
    template.location_type ?? "",
  );
  const [locationId, setLocationId] = useState(template.location_id ?? "");
  const [items, setItems] = useState<EditorItem[]>(() =>
    [...template.items]
      .sort((left, right) => left.sequence - right.sequence)
      .map((item) => ({
        key: item.id,
        category_id: item.category_id,
        title: item.title,
        description: item.description ?? "",
        response_type: item.response_type,
        required: item.required,
        default_severity: item.default_severity,
        guidance: item.guidance ?? "",
      })),
  );
  const payload = useMemo(
    () => ({
      id: template.id,
      version: template.version,
      name,
      code,
      description,
      scope,
      location_type: scope === "location_type" ? locationType || null : null,
      location_id: scope === "specific_location" ? locationId || null : null,
      items: items.map((item, index) => ({
        category_id: item.category_id,
        title: item.title,
        description: item.description,
        response_type: item.response_type,
        required: item.required,
        default_severity: item.default_severity,
        guidance: item.guidance,
        sequence: index + 1,
      })),
    }),
    [
      code,
      description,
      items,
      locationId,
      locationType,
      name,
      scope,
      template.id,
      template.version,
    ],
  );

  function updateItem(key: string, patch: Partial<EditorItem>) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }
  function moveItem(index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= items.length) return;
    setItems((current) => {
      const next = [...current];
      [next[index], next[destination]] = [next[destination]!, next[index]!];
      return next;
    });
  }

  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="اسم القالب">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            required
          />
        </Field>
        <Field label="الرمز">
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            maxLength={24}
            dir="ltr"
            required
          />
        </Field>
        <Field label="النطاق">
          <Select
            value={scope}
            onChange={(event) =>
              setScope(event.target.value as TemplateValue["scope"])
            }
          >
            <option value="general">عام</option>
            <option value="location_type">نوع موقع</option>
            <option value="specific_location">موقع محدد</option>
          </Select>
        </Field>
        {scope === "location_type" ? (
          <Field label="نوع الموقع">
            <Select
              value={locationType}
              onChange={(event) => setLocationType(event.target.value)}
              required
            >
              {[
                ...new Set(locations.map((location) => location.location_type)),
              ].map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {scope === "specific_location" ? (
          <Field label="الموقع">
            <Select
              value={locationId}
              onChange={(event) => setLocationId(event.target.value)}
              required
            >
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="الوصف">
          <Textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={800}
          />
        </Field>
      </div>

      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-bold">عناصر القائمة</h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setItems((current) => [...current, blankItem()])}
          >
            <Plus className="size-4" />
            إضافة عنصر
          </Button>
        </div>
        {items.map((item, index) => (
          <article key={item.key} className="rounded-xl border p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <strong>العنصر {index + 1}</strong>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="نقل العنصر لأعلى"
                  disabled={index === 0}
                  onClick={() => moveItem(index, -1)}
                >
                  <ArrowUp className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="نقل العنصر لأسفل"
                  disabled={index === items.length - 1}
                  onClick={() => moveItem(index, 1)}
                >
                  <ArrowDown className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="حذف العنصر"
                  disabled={items.length === 1}
                  onClick={() =>
                    setItems((current) =>
                      current.filter((candidate) => candidate.key !== item.key),
                    )
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="التصنيف">
                <Select
                  value={item.category_id}
                  onChange={(event) =>
                    updateItem(item.key, { category_id: event.target.value })
                  }
                  required
                >
                  <option value="">اختر التصنيف</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="العنوان">
                <Input
                  value={item.title}
                  onChange={(event) =>
                    updateItem(item.key, { title: event.target.value })
                  }
                  maxLength={180}
                  required
                />
              </Field>
              <Field label="نوع الإجابة">
                <Select
                  value={item.response_type}
                  onChange={(event) =>
                    updateItem(item.key, {
                      response_type: event.target
                        .value as EditorItem["response_type"],
                    })
                  }
                >
                  <option value="status">حالة موحدة</option>
                  <option value="pass_fail">اجتياز/فشل</option>
                  <option value="yes_no">نعم/لا</option>
                  <option value="text">نص</option>
                </Select>
              </Field>
              <Field label="الشدة المقترحة">
                <Select
                  value={item.default_severity}
                  onChange={(event) =>
                    updateItem(item.key, {
                      default_severity: event.target
                        .value as EditorItem["default_severity"],
                    })
                  }
                >
                  <option value="low">منخفضة</option>
                  <option value="medium">متوسطة</option>
                  <option value="high">عالية</option>
                  <option value="critical">حرجة</option>
                </Select>
              </Field>
              <Field label="الوصف">
                <Textarea
                  value={item.description}
                  onChange={(event) =>
                    updateItem(item.key, { description: event.target.value })
                  }
                  maxLength={800}
                />
              </Field>
              <Field label="الإرشاد">
                <Textarea
                  value={item.guidance}
                  onChange={(event) =>
                    updateItem(item.key, { guidance: event.target.value })
                  }
                  maxLength={800}
                />
              </Field>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={item.required}
                  onChange={(event) =>
                    updateItem(item.key, { required: event.target.checked })
                  }
                />
                عنصر إلزامي
              </label>
            </div>
          </article>
        ))}
      </div>
      {state.status !== "idle" ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={
            state.status === "error"
              ? "text-sm font-semibold text-[var(--danger)]"
              : "text-sm font-semibold text-[var(--success)]"
          }
        >
          {state.message}
        </p>
      ) : null}
      <Button disabled={pending}>
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
        {pending ? "جارٍ الحفظ..." : "حفظ المسودة وترتيب العناصر"}
      </Button>
    </form>
  );
}
