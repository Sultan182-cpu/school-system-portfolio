import { z } from "zod";

const supabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(20),
});

export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;

export function parseSupabaseEnv(
  source: Record<string, string | undefined>,
): SupabaseEnv {
  const result = supabaseEnvSchema.safeParse(source);

  if (!result.success) {
    throw new Error(
      "إعداد Supabase غير مكتمل. راجع NEXT_PUBLIC_SUPABASE_URL وNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }

  return result.data;
}

export function getSupabaseEnv(): SupabaseEnv {
  return parseSupabaseEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}

export function hasSupabaseEnv(): boolean {
  return supabaseEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  }).success;
}

export function isPreviewMode(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.SCHOOL_APP_PREVIEW_MODE === "1"
  );
}

const adminEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(20),
});

export function getSupabaseAdminEnv() {
  const result = adminEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  if (!result.success) {
    throw new Error("إعداد خدمة الدعوات غير مكتمل على الخادم.");
  }
  return { ...getSupabaseEnv(), ...result.data };
}

export function getAppOrigin() {
  const result = z.url().safeParse(process.env.APP_ORIGIN);
  if (result.success) return result.data.replace(/\/$/, "");
  if (process.env.NODE_ENV !== "production") return "http://127.0.0.1:3000";
  throw new Error("إعداد APP_ORIGIN غير مكتمل على الخادم.");
}
