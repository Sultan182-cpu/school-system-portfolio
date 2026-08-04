import { describe, expect, it } from "vitest";
import { parseSupabaseEnv } from "./env";

describe("parseSupabaseEnv", () => {
  it("يقبل إعدادًا عامًا صالحًا", () => {
    expect(
      parseSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          "sb_publishable_example_key_value",
      }),
    ).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        "sb_publishable_example_key_value",
    });
  });

  it("يفشل برسالة تطوير آمنة عند نقص الإعداد", () => {
    expect(() => parseSupabaseEnv({})).toThrow("إعداد Supabase غير مكتمل");
  });
});
