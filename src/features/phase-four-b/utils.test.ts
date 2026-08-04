import { describe, expect, it } from "vitest";
import {
  calculateSafetyRisk,
  formatSafetyDate,
  hasCompleteRequiredResults,
  isSafetyOverdue,
  riskLabels,
} from "./types";
describe("phase 4B presentation", () => {
  it("labels every risk", () =>
    expect(Object.keys(riskLabels)).toEqual([
      "low",
      "medium",
      "high",
      "critical",
    ]));
  it("renders missing dates safely", () =>
    expect(formatSafetyDate(null)).toBe("—"));
  it.each([
    ["low", "unlikely", "low"],
    ["medium", "possible", "medium"],
    ["high", "likely", "high"],
    ["critical", "almost_certain", "critical"],
  ] as const)("calculates %s/%s as %s", (severity, likelihood, expected) =>
    expect(calculateSafetyRisk(severity, likelihood)).toBe(expected),
  );
  it("does not mark terminal records overdue", () => {
    const now = new Date("2026-07-31T12:00:00Z");
    expect(
      isSafetyOverdue(
        "in_progress",
        "2026-07-30T12:00:00Z",
        ["closed", "cancelled"],
        now,
      ),
    ).toBe(true);
    expect(
      isSafetyOverdue(
        "closed",
        "2026-07-30T12:00:00Z",
        ["closed", "cancelled"],
        now,
      ),
    ).toBe(false);
  });
  it("requires every required result and a not-applicable reason", () => {
    expect(
      hasCompleteRequiredResults([
        { required: true, result: "compliant" },
        {
          required: true,
          result: "not_applicable",
          not_applicable_reason: "الموقع مغلق مؤقتًا",
        },
      ]),
    ).toBe(true);
    expect(
      hasCompleteRequiredResults([
        {
          required: true,
          result: "not_applicable",
          not_applicable_reason: "",
        },
      ]),
    ).toBe(false);
  });
});
