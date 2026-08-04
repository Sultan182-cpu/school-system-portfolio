import type { MetricDirection } from "./types";

export type MetricComparison = {
  delta: number | null;
  percent: number | null;
  tone: "positive" | "negative" | "neutral";
  label: string;
};

export function compareMetric(current: number | null, previous: number | null, direction: MetricDirection): MetricComparison {
  if (current === null || previous === null) return { delta: null, percent: null, tone: "neutral", label: "غير متاح للمقارنة" };
  const delta = current - previous;
  const percent = previous === 0 ? null : Math.round((delta / Math.abs(previous)) * 1000) / 10;
  const tone = delta === 0 || direction === "neutral" ? "neutral" : (direction === "higher_is_better" ? delta > 0 : delta < 0) ? "positive" : "negative";
  const label = delta === 0 ? "دون تغير" : percent === null ? `${delta > 0 ? "+" : ""}${delta.toLocaleString("ar-SA")} عن الفترة السابقة` : `${percent > 0 ? "+" : ""}${percent.toLocaleString("ar-SA")}% عن الفترة السابقة`;
  return { delta, percent, tone, label };
}
