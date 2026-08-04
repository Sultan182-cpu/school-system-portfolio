import { describe, expect, it } from "vitest";
import { publicAuthenticationError } from "./errors";

describe("publicAuthenticationError", () => {
  it("لا يكشف ما إذا كان البريد موجودًا", () => {
    const message = publicAuthenticationError();
    expect(message).not.toContain("غير موجود");
    expect(message).not.toContain("PostgreSQL");
    expect(message).not.toContain("token");
  });
});
