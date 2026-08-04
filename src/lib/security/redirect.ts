const allowedFallback = "/dashboard";

export function safeRedirectPath(
  candidate: string | null | undefined,
  fallback = allowedFallback,
) {
  if (!candidate) {
    return fallback;
  }

  const value = candidate.trim();
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001F\u007F]/u.test(value)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(value, "https://school-app.invalid");
    if (parsed.origin !== "https://school-app.invalid") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
