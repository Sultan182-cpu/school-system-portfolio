export const inspectionStatusLabels = {
  scheduled: "مجدولة",
  in_progress: "قيد التنفيذ",
  submitted: "بانتظار المراجعة",
  reviewed: "مراجعة",
  completed: "مكتملة",
  cancelled: "ملغاة",
} as const;
export const findingStatusLabels = {
  open: "مفتوح",
  assigned: "مسند",
  in_progress: "قيد المعالجة",
  resolved: "تم الحل",
  verified: "تم التحقق",
  closed: "مغلق",
  rejected: "مرفوض",
  cancelled: "ملغى",
} as const;
export const riskLabels = {
  low: "منخفض",
  medium: "متوسط",
  high: "عالٍ",
  critical: "حرج",
} as const;
export const priorityLabels = {
  low: "منخفضة",
  medium: "متوسطة",
  high: "عالية",
  urgent: "عاجلة",
} as const;
export const resultLabels = {
  compliant: "سليم",
  needs_attention: "يحتاج متابعة",
  hazard: "خطر",
  not_applicable: "لا ينطبق",
} as const;
export const locationTypeLabels = {
  building: "مبنى",
  floor: "دور",
  classroom: "فصل",
  laboratory: "مختبر",
  office: "مكتب",
  corridor: "ممر",
  staircase: "درج",
  yard: "ساحة",
  gate: "بوابة",
  cafeteria: "مقصف",
  restroom: "دورة مياه",
  storage: "مستودع",
  electrical_room: "غرفة كهرباء",
  other: "أخرى",
} as const;

export function formatSafetyDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("ar-SA", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Riyadh",
      }).format(new Date(value))
    : "—";
}

export type SafetySeverity = keyof typeof riskLabels;
export type SafetyLikelihood =
  "unlikely" | "possible" | "likely" | "almost_certain";

export function calculateSafetyRisk(
  severity: SafetySeverity,
  likelihood: SafetyLikelihood,
): SafetySeverity {
  const severityScore = { low: 1, medium: 2, high: 3, critical: 4 }[severity];
  const likelihoodScore = {
    unlikely: 1,
    possible: 2,
    likely: 3,
    almost_certain: 4,
  }[likelihood];
  const score = severityScore * likelihoodScore;
  if (score <= 3) return "low";
  if (score <= 7) return "medium";
  if (score <= 11) return "high";
  return "critical";
}

export function isSafetyOverdue(
  status: string,
  dueAt: string | null,
  terminalStatuses: readonly string[],
  now = new Date(),
) {
  return Boolean(
    dueAt &&
    !terminalStatuses.includes(status) &&
    new Date(dueAt).getTime() < now.getTime(),
  );
}

export function hasCompleteRequiredResults(
  items: ReadonlyArray<{
    required: boolean;
    result: string | null;
    not_applicable_reason?: string | null;
  }>,
) {
  return items.every(
    (item) =>
      !item.required ||
      (Boolean(item.result) &&
        (item.result !== "not_applicable" ||
          Boolean(item.not_applicable_reason?.trim()))),
  );
}
