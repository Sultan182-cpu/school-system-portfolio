import type { FollowUpPriority, FollowUpStatus } from "./types";

export const allowedStatusTransitions: Record<FollowUpStatus, FollowUpStatus[]> = {
  new: ["in_progress", "cancelled"],
  in_progress: ["waiting", "completed", "cancelled"],
  waiting: ["in_progress", "completed", "cancelled"],
  completed: ["in_progress"],
  cancelled: ["in_progress"],
};

export function canTransition(from: FollowUpStatus, to: FollowUpStatus) {
  return allowedStatusTransitions[from].includes(to);
}

export function isOverdue(
  dueAt: string | null,
  status: FollowUpStatus,
  archivedAt: string | null,
  now = new Date(),
) {
  if (!dueAt || archivedAt || status === "completed" || status === "cancelled") return false;
  return new Date(dueAt).getTime() < now.getTime();
}

export function priorityRank(priority: FollowUpPriority) {
  return { low: 1, medium: 2, high: 3, urgent: 4 }[priority];
}

export function toIsoFromLocal(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Riyadh",
  }).format(new Date(value));
}
