import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./redirect";

describe("safeRedirectPath", () => {
  it("يسمح بمسار داخلي", () => {
    expect(safeRedirectPath("/students?tab=active")).toBe(
      "/students?tab=active",
    );
  });

  it.each([
    "https://evil.example",
    "//evil.example/path",
    "\\\\evil.example",
    "javascript:alert(1)",
    "dashboard",
  ])("يرفض إعادة التوجيه الخارجية أو غير الصالحة: %s", (value) => {
    expect(safeRedirectPath(value)).toBe("/dashboard");
  });
});
