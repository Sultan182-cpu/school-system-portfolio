import { describe, expect, it } from "vitest";
import { resolveReportPeriod, todayInRiyadh } from "./periods";

describe("report periods", () => {
  it("derives today from Asia/Riyadh rather than the host date", () => {
    expect(todayInRiyadh(new Date("2026-07-31T22:00:00Z"))).toBe("2026-08-01");
  });
  it("uses half-open ranges and an equivalent prior period", () => {
    expect(resolveReportPeriod({ preset: "last_7_days" }, "2026-08-01")).toMatchObject({ start: "2026-07-26", end: "2026-08-02", displayEnd: "2026-08-01", comparisonStart: "2026-07-19", comparisonEnd: "2026-07-26", comparisonDisplayEnd: "2026-07-25" });
  });
  it("treats custom end as inclusive for the user and exclusive for SQL", () => {
    expect(resolveReportPeriod({ preset: "custom", start: "2026-07-01", end: "2026-07-31" }, "2026-08-01").end).toBe("2026-08-01");
  });
  it("rejects inverted and excessive ranges", () => {
    expect(() => resolveReportPeriod({ preset: "custom", start: "2026-08-01", end: "2026-07-01" }, "2026-08-01")).toThrow();
    expect(() => resolveReportPeriod({ preset: "custom", start: "2020-01-01", end: "2026-08-01" }, "2026-08-01")).toThrow();
  });
});
