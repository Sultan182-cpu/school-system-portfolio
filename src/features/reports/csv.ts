const FORMULA_PREFIX = /^[\t\r\n ]*[=+\-@]/;

export function neutralizeCsvFormula(value: string) {
  return FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

function csvCell(value: unknown) {
  const normalized = neutralizeCsvFormula(value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value));
  return `"${normalized.replaceAll('"', '""')}"`;
}

export function rowsToCsv(rows: Record<string, unknown>[], labels: Readonly<Record<string, string>>, maxRows = 5000) {
  if (rows.length > maxRows) throw new Error("تجاوز التصدير الحد الأقصى المسموح.");
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const lines = [keys.map((key) => csvCell(labels[key] ?? key)).join(","), ...rows.map((row) => keys.map((key) => csvCell(row[key])).join(","))];
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function safeReportFilename(report: string, start: string, end: string) {
  const safeReport = report.replace(/[^a-z0-9_-]/gi, "-").slice(0, 48);
  return `school-report-${safeReport}-${start}-${end}.csv`;
}
