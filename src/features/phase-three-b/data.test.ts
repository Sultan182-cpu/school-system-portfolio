import { describe, expect, it } from "vitest";
import { schoolDate } from "./utils";

describe("تاريخ المدرسة", () => {
  it("يحسب اليوم في Asia/Riyadh بدل UTC", () => {
    const instant = new Date("2026-07-30T21:30:00.000Z");
    expect(schoolDate("Asia/Riyadh", instant)).toBe("2026-07-31");
    expect(schoolDate("UTC", instant)).toBe("2026-07-30");
  });
});
