export const attendanceStatuses = [
  "present",
  "absent",
  "late",
  "early_leave",
] as const;
export type AttendanceStatus = (typeof attendanceStatuses)[number];

export const registerStatuses = [
  "draft",
  "submitted",
  "approved",
  "locked",
] as const;
export type RegisterStatus = (typeof registerStatuses)[number];

export const excuseStatuses = ["pending", "approved", "rejected"] as const;
export type ExcuseStatus = (typeof excuseStatuses)[number];

export const attendanceStatusLabels: Record<AttendanceStatus, string> = {
  present: "حاضر",
  absent: "غائب",
  late: "متأخر",
  early_leave: "انصراف مبكر",
};

export const registerStatusLabels: Record<RegisterStatus, string> = {
  draft: "مسودة",
  submitted: "بانتظار الاعتماد",
  approved: "معتمد",
  locked: "مقفل",
};

export const excuseStatusLabels: Record<ExcuseStatus, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

export const allowedRegisterTransitions: Record<RegisterStatus, RegisterStatus[]> = {
  draft: ["submitted"],
  submitted: ["draft", "approved"],
  approved: ["draft", "locked"],
  locked: [],
};

export function canTransitionRegister(
  from: RegisterStatus,
  to: RegisterStatus,
) {
  return allowedRegisterTransitions[from].includes(to);
}
