import type { PermissionKey } from "@/types/auth";

export const reportKeys = [
  "academic",
  "student_attendance",
  "staff_attendance",
  "follow_ups",
  "safety",
  "assets",
  "maintenance",
] as const;

export type ReportKey = (typeof reportKeys)[number];
export type MetricDirection = "higher_is_better" | "lower_is_better" | "neutral";

export type MetricDefinition = {
  key: string;
  label: string;
  direction: MetricDirection;
  suffix?: string;
};

export type ReportDefinition = {
  key: ReportKey;
  title: string;
  description: string;
  href: string;
  viewPermission: PermissionKey;
  exportPermission: PermissionKey;
  metrics: readonly MetricDefinition[];
  columns: Readonly<Record<string, string>>;
  statuses?: readonly string[];
  priorities?: readonly string[];
  filters: readonly string[];
};

export type ReportPeriod = {
  start: string;
  end: string;
  displayEnd: string;
  comparisonStart: string;
  comparisonEnd: string;
  comparisonDisplayEnd: string;
  preset: string;
};

export type OperationalReport = {
  report: ReportKey;
  period: { start: string; end: string };
  comparison_period: { start: string; end: string };
  generated_at: string;
  timezone: "Asia/Riyadh";
  restricted_included: boolean;
  metrics: Record<string, number | null>;
  comparison_metrics: Record<string, number | null>;
  rows: Record<string, unknown>[];
};
