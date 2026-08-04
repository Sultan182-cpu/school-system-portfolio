import { describe, expect, it } from "vitest";
import { compareMetric } from "./comparison";

describe("metric comparisons", () => {
  it("does not divide by zero", () => {
    expect(compareMetric(5, 0, "higher_is_better")).toMatchObject({ delta: 5, percent: null, tone: "positive" });
  });
  it("applies lower-is-better semantics", () => {
    expect(compareMetric(2, 5, "lower_is_better").tone).toBe("positive");
    expect(compareMetric(8, 5, "lower_is_better").tone).toBe("negative");
  });
  it("keeps missing values explicitly unavailable", () => {
    expect(compareMetric(null, 2, "neutral").label).toBe("غير متاح للمقارنة");
  });
});
