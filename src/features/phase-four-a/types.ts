export const targetTypes = ["student", "staff"] as const;
export const categoryScopes = ["student", "staff", "both"] as const;
export const priorities = ["low", "medium", "high", "urgent"] as const;
export const followUpStatuses = [
  "new",
  "in_progress",
  "waiting",
  "completed",
  "cancelled",
] as const;
export const visibilityLevels = ["standard", "restricted"] as const;
export const assignmentRoles = ["owner", "collaborator", "reviewer"] as const;
export const commentTypes = ["update", "note", "decision"] as const;

export type TargetType = (typeof targetTypes)[number];
export type CategoryScope = (typeof categoryScopes)[number];
export type FollowUpPriority = (typeof priorities)[number];
export type FollowUpStatus = (typeof followUpStatuses)[number];
export type VisibilityLevel = (typeof visibilityLevels)[number];
export type AssignmentRole = (typeof assignmentRoles)[number];
export type CommentType = (typeof commentTypes)[number];

export const targetLabels: Record<TargetType, string> = {
  student: "طالب",
  staff: "معلم أو موظف",
};

export const scopeLabels: Record<CategoryScope, string> = {
  student: "طلاب",
  staff: "موظفون",
  both: "طلاب وموظفون",
};

export const priorityLabels: Record<FollowUpPriority, string> = {
  low: "منخفضة",
  medium: "متوسطة",
  high: "عالية",
  urgent: "عاجلة",
};

export const statusLabels: Record<FollowUpStatus, string> = {
  new: "جديدة",
  in_progress: "قيد التنفيذ",
  waiting: "بانتظار إجراء",
  completed: "مكتملة",
  cancelled: "ملغاة",
};

export const visibilityLabels: Record<VisibilityLevel, string> = {
  standard: "قياسية",
  restricted: "مقيدة",
};

export const assignmentRoleLabels: Record<AssignmentRole, string> = {
  owner: "المسؤول الأساسي",
  collaborator: "متعاون",
  reviewer: "مراجع",
};

export const commentTypeLabels: Record<CommentType, string> = {
  update: "تحديث",
  note: "ملاحظة",
  decision: "قرار",
};

export type FollowUpPermissionSet = {
  create: boolean;
  update: boolean;
  assign: boolean;
  changeStatus: boolean;
  complete: boolean;
  reopen: boolean;
  archive: boolean;
  restrictedView: boolean;
  restrictedManage: boolean;
  comment: boolean;
  manageCategories: boolean;
};

export type FollowUpOption = {
  id: string;
  label: string;
};

export type FollowUpCategoryOption = FollowUpOption & {
  scope: CategoryScope;
};
