import { Badge } from "@/components/ui/badge";
import {
  priorityLabels,
  statusLabels,
  visibilityLabels,
  type FollowUpPriority,
  type FollowUpStatus,
  type VisibilityLevel,
} from "@/features/phase-four-a/types";

export function PriorityBadge({ priority }: { priority: FollowUpPriority }) {
  const variant = priority === "urgent" ? "danger" : priority === "high" ? "warning" : priority === "medium" ? "info" : "neutral";
  return <Badge variant={variant}>{priorityLabels[priority]}</Badge>;
}

export function StatusBadge({ status }: { status: FollowUpStatus }) {
  const variant = status === "completed" ? "success" : status === "cancelled" ? "neutral" : status === "waiting" ? "warning" : status === "in_progress" ? "info" : "primary";
  return <Badge variant={variant}>{statusLabels[status]}</Badge>;
}

export function VisibilityBadge({ visibility }: { visibility: VisibilityLevel }) {
  return <Badge variant={visibility === "restricted" ? "warning" : "neutral"}>{visibilityLabels[visibility]}</Badge>;
}
