import { describe, expect, it } from "vitest";
import { exportRequestSchema, reportQuerySchema } from "./schemas";

describe("report query allowlists", () => {
  it("rejects school_id and unknown filters", () => {
    expect(reportQuerySchema.safeParse({ preset: "today", school_id: "10000000-0000-4000-8000-000000000001" }).success).toBe(false);
  });
  it("requires both dates for a custom period", () => {
    expect(reportQuerySchema.safeParse({ preset: "custom", start: "2026-01-01" }).success).toBe(false);
  });
  it("validates export UUIDs and exact fields", () => {
    expect(exportRequestSchema.safeParse({ report: "assets", period_start: "2026-01-01", period_end: "2026-02-01", category_id: "not-a-uuid" }).success).toBe(false);
  });
});
