import { Skeleton } from "@/components/ui/skeleton";

export default function FollowUpsLoading() {
  return <div className="page-grid" aria-label="جارٍ تحميل المتابعات"><Skeleton className="h-32" /><div className="grid gap-3 sm:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-28" />)}</div><Skeleton className="h-96" /></div>;
}
