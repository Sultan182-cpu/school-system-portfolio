import { Badge } from "@/components/ui/badge";
import {
  findingStatusLabels,
  inspectionStatusLabels,
  priorityLabels,
  riskLabels,
  resultLabels,
} from "@/features/phase-four-b/types";
export function InspectionStatusBadge({ value }: { value: string }) {
  return (
    <Badge
      variant={
        value === "completed"
          ? "success"
          : value === "cancelled"
            ? "neutral"
            : value === "submitted"
              ? "warning"
              : "info"
      }
    >
      {inspectionStatusLabels[value as keyof typeof inspectionStatusLabels] ??
        value}
    </Badge>
  );
}
export function FindingStatusBadge({ value }: { value: string }) {
  return (
    <Badge
      variant={
        value === "closed"
          ? "success"
          : value === "cancelled"
            ? "neutral"
            : value === "resolved" || value === "verified"
              ? "warning"
              : "info"
      }
    >
      {findingStatusLabels[value as keyof typeof findingStatusLabels] ?? value}
    </Badge>
  );
}
export function RiskBadge({ value }: { value: string }) {
  return (
    <Badge
      variant={
        value === "critical"
          ? "danger"
          : value === "high"
            ? "warning"
            : value === "low"
              ? "success"
              : "info"
      }
    >
      {riskLabels[value as keyof typeof riskLabels] ?? value}
    </Badge>
  );
}
export function PriorityBadge({ value }: { value: string }) {
  return (
    <Badge
      variant={
        value === "urgent" ? "danger" : value === "high" ? "warning" : "neutral"
      }
    >
      {priorityLabels[value as keyof typeof priorityLabels] ?? value}
    </Badge>
  );
}
export function ResultBadge({ value }: { value: string | null }) {
  return (
    <Badge
      variant={
        value === "hazard"
          ? "danger"
          : value === "needs_attention"
            ? "warning"
            : value === "compliant"
              ? "success"
              : "neutral"
      }
    >
      {value
        ? (resultLabels[value as keyof typeof resultLabels] ?? value)
        : "لم يُجب"}
    </Badge>
  );
}
