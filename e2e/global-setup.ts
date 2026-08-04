import { execFileSync } from "node:child_process";

const email = "phase6-rc-admin@example.invalid";
const e2ePassword = "Phase6-Local-RC!2026";

export default async function globalSetup() {
  const rawStatus = execFileSync(
    "npx",
    ["supabase", "status", "--output", "json"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const status = JSON.parse(rawStatus) as Record<string, string>;
  const url = status.API_URL;
  const serviceRoleKey = status.SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("تعذر قراءة إعداد Supabase المحلي لاختبارات E2E.");
  }

  const parsed = new URL(url);
  if (!['127.0.0.1', 'localhost'].includes(parsed.hostname)) {
    throw new Error("ترفض اختبارات E2E تجهيز مستخدم على عنوان غير محلي.");
  }

  execFileSync("node", ["scripts/create-local-admin.mjs"], {
    env: {
      ...process.env,
      SUPABASE_URL: url,
      SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
      LOCAL_ADMIN_EMAIL: email,
      LOCAL_ADMIN_PASSWORD: e2ePassword,
    },
    stdio: "ignore",
  });

  process.env.E2E_ADMIN_EMAIL = email;
  process.env.E2E_ADMIN_PASSWORD = e2ePassword;
}
