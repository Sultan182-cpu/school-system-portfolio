import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div className="page-grid"><Skeleton className="h-28" /><Skeleton className="h-32" /><Skeleton className="h-80" /></div>;
}
