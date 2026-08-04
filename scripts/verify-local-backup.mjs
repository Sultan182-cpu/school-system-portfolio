import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";

const root = process.cwd();
const config = await readFile(path.join(root, "supabase/config.toml"), "utf8");
const projectId = config.match(/^project_id\s*=\s*"([A-Za-z0-9_-]+)"/m)?.[1];
if (!projectId) throw new Error("تعذر تحديد project_id المحلي.");

const container = `supabase_db_${projectId}`;
const backupDir = path.join(root, "backups", "local");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupPath = path.join(backupDir, `school-system-${stamp}.dump`);
const manifestPath = `${backupPath}.json`;
const temporaryDatabase = `phase6_restore_${process.pid}`;
const containerBackup = `/tmp/${path.basename(backupPath)}`;

if (!/^phase6_restore_\d+$/.test(temporaryDatabase)) {
  throw new Error("اسم قاعدة تجربة الاستعادة غير آمن.");
}

function docker(args, options = {}) {
  return execFileSync("docker", ["exec", container, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  }).trim();
}

async function dumpDatabase() {
  await mkdir(backupDir, { recursive: true, mode: 0o700 });
  const child = spawn("docker", [
    "exec",
    container,
    "pg_dump",
    "--format=custom",
    "--no-owner",
    "--no-privileges",
    "--username=postgres",
    "--dbname=postgres",
  ], { stdio: ["ignore", "pipe", "inherit"] });

  if (!child.stdout) throw new Error("تعذر فتح تدفق النسخة الاحتياطية.");
  const exitPromise = new Promise((resolve) => child.once("close", resolve));
  const [, exitCode] = await Promise.all([
    pipeline(child.stdout, createWriteStream(backupPath, { mode: 0o600 })),
    exitPromise,
  ]);
  if (exitCode !== 0) throw new Error("فشل إنشاء النسخة الاحتياطية المحلية.");
}

await dumpDatabase();
const backupStat = await stat(backupPath);
if (backupStat.size === 0) throw new Error("ملف النسخة الاحتياطية فارغ.");

const hash = createHash("sha256");
await pipeline(createReadStream(backupPath), hash);
const checksum = hash.digest("hex");
const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const sourceCounts = docker([
  "psql", "-U", "postgres", "-d", "postgres", "-Atqc",
  "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'; select count(*) from public.schools;",
]).split("\n");

await writeFile(manifestPath, `${JSON.stringify({
  createdAt: new Date().toISOString(),
  sourceCommit: head,
  format: "PostgreSQL custom",
  sha256: checksum,
  bytes: backupStat.size,
  publicTables: Number(sourceCounts[0]),
  schools: Number(sourceCounts[1]),
}, null, 2)}\n`, { mode: 0o600 });

try {
  docker(["createdb", "-U", "postgres", temporaryDatabase]);
  execFileSync("docker", ["cp", backupPath, `${container}:${containerBackup}`], {
    stdio: "ignore",
  });
  docker([
    "pg_restore", "--exit-on-error", "--no-owner", "--no-privileges",
    "-U", "supabase_admin", "-d", temporaryDatabase, containerBackup,
  ]);

  const restoredCounts = docker([
    "psql", "-U", "supabase_admin", "-d", temporaryDatabase, "-Atqc",
    "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'; select count(*) from public.schools;",
  ]).split("\n");

  if (restoredCounts[0] !== sourceCounts[0] || restoredCounts[1] !== sourceCounts[1]) {
    throw new Error("فشلت مطابقة أعداد الجداول أو المدارس بعد الاستعادة.");
  }

  process.stdout.write(
    `نجحت النسخة والاستعادة المعزولة: ${path.relative(root, backupPath)} (${backupStat.size} bytes, sha256 ${checksum.slice(0, 12)}…).\n`,
  );
} finally {
  try { docker(["rm", "-f", containerBackup]); } catch {}
  try { docker(["dropdb", "--if-exists", "-U", "postgres", temporaryDatabase]); } catch {}
  await rm(`${backupPath}.partial`, { force: true });
}
