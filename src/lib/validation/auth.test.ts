import { describe, expect, it } from "vitest";
import { loginSchema } from "./auth";

describe("loginSchema", () => {
  it("يتحقق من البريد وكلمة المرور ويقص المسافات", () => {
    const parsed = loginSchema.parse({
      email: "  admin@example.com ",
      password: "a-secure-local-password",
    });
    expect(parsed.email).toBe("admin@example.com");
  });

  it("يرفض البريد غير الصحيح والحقول الفارغة", () => {
    expect(
      loginSchema.safeParse({ email: "not-email", password: "" }).success,
    ).toBe(false);
  });

  it("يستبعد الحقول الحساسة غير المسموحة", () => {
    const parsed = loginSchema.parse({
      email: "admin@example.com",
      password: "password",
      school_id: "forged",
      role_id: "forged",
      created_by: "forged",
    });
    expect(parsed).not.toHaveProperty("school_id");
    expect(parsed).not.toHaveProperty("role_id");
    expect(parsed).not.toHaveProperty("created_by");
  });
});
