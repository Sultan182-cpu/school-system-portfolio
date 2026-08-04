import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security/redirect";
import { createClient } from "@/lib/supabase/server";

const allowedTypes = new Set<EmailOtpType>(["invite", "magiclink", "recovery"]);

export async function GET(request: NextRequest) {
  const appOrigin = getAppOrigin();
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const rawType = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirectPath(request.nextUrl.searchParams.get("next") ?? "/dashboard");
  if (!tokenHash || !rawType || !allowedTypes.has(rawType)) {
    return NextResponse.redirect(new URL("/login?error=invalid_link", appOrigin));
  }
  const supabase = await createClient();
  const result = await supabase.auth.verifyOtp({ type: rawType, token_hash: tokenHash });
  if (result.error) return NextResponse.redirect(new URL("/login?error=expired_link", appOrigin));
  return NextResponse.redirect(new URL(next, appOrigin));
}
