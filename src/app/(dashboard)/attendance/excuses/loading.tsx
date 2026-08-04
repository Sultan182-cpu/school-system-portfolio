import { Skeleton } from "@/components/ui/skeleton";

export default function ExcusesLoading() {
  return <div className="page-grid"><Skeleton className="h-28" /><Skeleton className="h-20" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>;
}
