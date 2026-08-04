"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/auth";
import { safeRedirectPath } from "@/lib/security/redirect";
import { publicAuthenticationError } from "@/lib/auth/errors";
import type { LoginState } from "./types";

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      status: "error",
      message: "تحقق من البيانات المدخلة ثم حاول مرة أخرى.",
      fieldErrors: {
        email: flattened.fieldErrors.email,
        password: flattened.fieldErrors.password,
      },
    };
  }

  let authenticationFailed = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    authenticationFailed = Boolean(error);
  } catch {
    return {
      status: "error",
      message:
        "خدمة تسجيل الدخول غير مهيأة حاليًا. راجع مسؤول النظام.",
    };
  }

  if (authenticationFailed) {
    return {
      status: "error",
      message: publicAuthenticationError(),
    };
  }

  try {
    const supabase = await createClient();
    await supabase.rpc("record_my_access_event", { event_type: "login_success" });
  } catch {
    // A pending invite may authenticate before it has an active school.
  }

  redirect(safeRedirectPath(parsed.data.next));
}

export async function logoutAction() {
  try {
    const supabase = await createClient();
    await supabase.rpc("record_my_access_event", { event_type: "logout" });
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // A redirect still clears access to protected pages through server checks.
  }

  redirect("/login");
}
