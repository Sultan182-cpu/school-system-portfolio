import { describe, expect, it } from "vitest";
import { canTransition, isOverdue, priorityRank } from "./utils";

describe("قواعد المتابعة", () => {
  it("يسمح فقط بانتقالات الحالة المحددة", () => {
    expect(canTransition("new", "in_progress")).toBe(true);
    expect(canTransition("new", "completed")).toBe(false);
    expect(canTransition("waiting", "completed")).toBe(true);
    expect(canTransition("completed", "in_progress")).toBe(true);
  });

  it("يحسب التأخر دون تخزينه حالة", () => {
    const now = new Date("2026-07-31T12:00:00Z");
    expect(isOverdue("2026-07-30T12:00:00Z", "in_progress", null, now)).toBe(true);
    expect(isOverdue("2026-07-30T12:00:00Z", "completed", null, now)).toBe(false);
    expect(isOverdue("2026-07-30T12:00:00Z", "waiting", "2026-07-31T00:00:00Z", now)).toBe(false);
  });

  it("يرتب الأولويات ترتيبًا وظيفيًا", () => {
    expect(priorityRank("urgent")).toBeGreaterThan(priorityRank("high"));
    expect(priorityRank("high")).toBeGreaterThan(priorityRank("medium"));
  });
});
