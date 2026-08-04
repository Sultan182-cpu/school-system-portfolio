"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { loginAction } from "./actions";
import { initialLoginState } from "./types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({
  nextPath,
}: {
  nextPath?: string | undefined;
}) {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialLoginState,
  );
  const [showPassword, setShowPassword] = useState(false);

  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  return (
    <form action={formAction} className="mt-8 space-y-5" noValidate>
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      <div>
        <Label htmlFor="email">البريد الإلكتروني</Label>
        <div className="relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-4 my-auto size-5 text-[#777d8c]"
          />
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="name@school.edu.sa"
            className="pe-12"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "email-error" : undefined}
            disabled={pending}
            required
          />
        </div>
        {emailError ? (
          <p id="email-error" className="mt-2 text-sm text-[var(--danger)]">
            {emailError}
          </p>
        ) : null}
      </div>

      <div>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="password">كلمة المرور</Label>
          <Link
            href="/forgot-password"
            className="mb-2 text-sm font-semibold text-[var(--interactive)] hover:underline"
          >
            نسيت كلمة المرور؟
          </Link>
        </div>
        <div className="relative">
          <LockKeyhole
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-4 my-auto size-5 text-[#777d8c]"
          />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="أدخل كلمة المرور"
            className="px-12"
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? "password-error" : undefined}
            disabled={pending}
            required
          />
          <button
            type="button"
            className="absolute inset-y-0 end-2 my-auto grid size-10 place-items-center rounded-lg text-[#777d8c] hover:bg-[var(--surface-muted)] hover:text-[var(--primary)]"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={
              showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
            }
            aria-pressed={showPassword}
            disabled={pending}
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-5" />
            ) : (
              <Eye aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
        {passwordError ? (
          <p id="password-error" className="mt-2 text-sm text-[var(--danger)]">
            {passwordError}
          </p>
        ) : null}
      </div>

      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="rounded-xl border border-[#f4c7ca] bg-[var(--danger-soft)] px-4 py-3 text-sm font-medium text-[var(--danger)]"
        >
          {state.message}
        </div>
      ) : null}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={pending}
      >
        {pending ? (
          <>
            <LoaderCircle
              aria-hidden="true"
              className="size-5 animate-spin"
            />
            جارٍ التحقق...
          </>
        ) : (
          "تسجيل الدخول"
        )}
      </Button>

      <p className="text-center text-xs leading-6 text-[var(--ink-muted)]">
        الدخول مخصص للحسابات التي ينشئها مسؤول النظام. لا يتوفر تسجيل عام.
      </p>
    </form>
  );
}
