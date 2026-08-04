import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";

const rawStatus = execFileSync(
  "npx",
  ["supabase", "status", "--output", "json"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
);
const status = JSON.parse(rawStatus);
const apiUrl = status.API_URL;
const publishableKey = status.PUBLISHABLE_KEY;
const serviceRoleKey = status.SERVICE_ROLE_KEY;

if (!apiUrl || !publishableKey || !serviceRoleKey) {
  throw new Error("تعذر قراءة قيم Supabase المحلية المطلوبة.");
}

const parsedUrl = new URL(apiUrl);
if (!['127.0.0.1', 'localhost'].includes(parsedUrl.hostname)) {
  throw new Error("يرفض هذا السكربت كتابة إعداد بيئة غير محلية.");
}

const lines = [
  `NEXT_PUBLIC_SUPABASE_URL=${apiUrl}`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${publishableKey}`,
  `SUPABASE_SERVICE_ROLE_KEY=${serviceRoleKey}`,
  "APP_ORIGIN=http://127.0.0.1:3000",
  "",
];

await writeFile(path.join(process.cwd(), ".env.local"), lines.join("\n"), {
  mode: 0o600,
});
process.stdout.write("تمت مزامنة .env.local مع Supabase المحلي دون عرض المفاتيح.\n");
