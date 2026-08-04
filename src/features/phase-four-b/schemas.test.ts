import { describe, expect, it } from "vitest";
import {
  findingQuerySchema,
  findingSchema,
  inspectionQuerySchema,
  inspectionSchema,
  locationSchema,
  updateTemplateSchema,
} from "./schemas";

const id = "10000000-0000-4000-8000-000000000001";
describe("phase 4B schemas", () => {
  it("rejects protected inspection fields", () =>
    expect(
      inspectionSchema.safeParse({
        title: "جولة آمنة",
        template_id: id,
        location_id: id,
        assigned_to: id,
        inspection_type: "scheduled",
        priority: "medium",
        school_id: id,
      }).success,
    ).toBe(false));
  it("rejects HTML in location names", () =>
    expect(
      locationSchema.safeParse({
        name: "<b>مبنى</b>",
        code: "BLD-1",
        location_type: "building",
        status: "active",
      }).success,
    ).toBe(false));
  it("accepts a constrained finding", () =>
    expect(
      findingSchema.safeParse({
        location_id: id,
        category_id: id,
        title: "عائق عام",
        description: "عائق يحتاج إلى معالجة موثقة",
        severity: "high",
        likelihood: "likely",
        visibility: "standard",
      }).success,
    ).toBe(true));
  it("rejects duplicate checklist sequences", () => {
    const item = {
      category_id: id,
      title: "عنصر فحص عام",
      description: "وصف عنصر عام",
      response_type: "status" as const,
      required: true,
      sequence: 1,
      default_severity: "medium" as const,
      guidance: "إرشاد عام آمن",
    };
    expect(
      updateTemplateSchema.safeParse({
        id,
        version: 1,
        name: "قالب سلامة عام",
        code: "SAFE-1",
        description: "قالب تحقق عام",
        scope: "general",
        location_type: null,
        location_id: null,
        items: [item, { ...item, title: "عنصر فحص ثان" }],
      }).success,
    ).toBe(false);
  });
  it("requires the selected template scope target", () =>
    expect(
      updateTemplateSchema.safeParse({
        id,
        version: 1,
        name: "قالب موقع محدد",
        code: "SAFE-2",
        description: "قالب تحقق مخصص",
        scope: "specific_location",
        location_type: null,
        location_id: null,
        items: [],
      }).success,
    ).toBe(false));
  it("allowlists inspection filters and normalizes pagination", () => {
    const parsed = inspectionQuerySchema.parse({
      status: "submitted",
      sort: "updated_desc",
      page: "-4",
      unexpected: "ignored",
    });
    expect(parsed.status).toBe("submitted");
    expect(parsed.page).toBe(1);
    expect(parsed).not.toHaveProperty("unexpected");
  });
  it("rejects unsafe search text and unknown finding sort", () => {
    expect(() => findingQuerySchema.parse({ q: "<script>" })).toThrow();
    expect(() =>
      findingQuerySchema.parse({ q: "name,or(status.eq.open)" }),
    ).toThrow();
    expect(findingQuerySchema.parse({ sort: "title" }).sort).toBe(
      "updated_desc",
    );
  });
});
