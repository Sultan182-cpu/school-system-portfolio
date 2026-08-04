import type { ReportPeriod } from "./types";
import type { ReportQuery } from "./schemas";

type AcademicBounds = { term?: { start: string; end: string }; year?: { start: string; end: string } };

function dateFromIso(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!));
}

export function addDays(value: string, days: number) {
  const date = dateFromIso(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function firstDayOfMonth(value: string) {
  const date = dateFromIso(value);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function addMonths(value: string, months: number) {
  const date = dateFromIso(firstDayOfMonth(value));
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

export function todayInRiyadh(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function resolveReportPeriod(query: ReportQuery, today: string, bounds: AcademicBounds = {}): ReportPeriod {
  let start: string;
  let end: string;
  const weekday = dateFromIso(today).getUTCDay();
  switch (query.preset) {
    case "today": start = today; end = addDays(today, 1); break;
    case "yesterday": start = addDays(today, -1); end = today; break;
    case "last_7_days": start = addDays(today, -6); end = addDays(today, 1); break;
    case "last_90_days": start = addDays(today, -89); end = addDays(today, 1); break;
    case "current_week": start = addDays(today, -weekday); end = addDays(start, 7); break;
    case "previous_week": end = addDays(today, -weekday); start = addDays(end, -7); break;
    case "current_month": start = firstDayOfMonth(today); end = addMonths(start, 1); break;
    case "previous_month": end = firstDayOfMonth(today); start = addMonths(end, -1); break;
    case "current_term": start = bounds.term?.start ?? firstDayOfMonth(today); end = addDays(bounds.term?.end ?? addDays(addMonths(start, 1), -1), 1); break;
    case "current_year": start = bounds.year?.start ?? `${dateFromIso(today).getUTCFullYear()}-01-01`; end = addDays(bounds.year?.end ?? `${dateFromIso(today).getUTCFullYear()}-12-31`, 1); break;
    case "custom": start = query.start!; end = addDays(query.end!, 1); break;
    case "last_30_days": default: start = addDays(today, -29); end = addDays(today, 1); break;
  }
  const days = Math.round((dateFromIso(end).getTime() - dateFromIso(start).getTime()) / 86_400_000);
  if (days < 1 || days > 731) throw new Error("الفترة المطلوبة خارج الحد المسموح (يوم واحد إلى 731 يومًا).");
  const comparisonStart = addDays(start, -days);
  return { start, end, displayEnd: addDays(end, -1), comparisonStart, comparisonEnd: start, comparisonDisplayEnd: addDays(start, -1), preset: query.preset };
}
