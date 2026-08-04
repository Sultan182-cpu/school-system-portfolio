import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const roots = ["src", "supabase/migrations", "supabase/tests", "scripts"];
const ignoredFiles = new Set(["scripts/security-scan.mjs"]);
const checks = [
  ["dangerouslySetInnerHTML", /dangerouslySetInnerHTML\s*=/u],
  ["eval", /\beval\s*\(/u],
  ["new Function", /\bnew\s+Function\s*\(/u],
  ["ts-ignore", /@ts-ignore/u],
  ["public secret", /NEXT_PUBLIC_[A-Z0-9_]*(?:SERVICE|SECRET)[A-Z0-9_]*/u],
  ["hardcoded Supabase secret", /\bsb_secret_[A-Za-z0-9_-]{12,}/u],
  ["unsafe RLS", /\busing\s*\(\s*true\s*\)/iu],
  ["wide CORS", /Access-Control-Allow-Origin.{0,20}\*/iu],
];

async function filesUnder(relativePath) {
  const result = [];
  const entries = await readdir(relativePath);
  for (const entry of entries) {
    const child = path.join(relativePath, entry);
    const childStat = await stat(child);
    if (childStat.isDirectory()) {
      result.push(...(await filesUnder(child)));
    } else {
      result.push(child);
    }
  }
  return result;
}

const findings = [];
for (const root of roots) {
  for (const file of await filesUnder(root)) {
    if (ignoredFiles.has(file)) {
      continue;
    }
    const content = await readFile(file, "utf8");
    for (const [label, pattern] of checks) {
      if (pattern.test(content)) {
        findings.push(`${file}: ${label}`);
      }
    }
  }
}

if (findings.length > 0) {
  process.stderr.write(`فشل الفحص الأمني:\n${findings.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("اكتمل الفحص الأمني دون نتائج محظورة.\n");
}
