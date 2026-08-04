import { Skeleton } from "@/components/ui/skeleton";

export default function FollowUpDetailLoading() {
  return <div className="page-grid" aria-label="جارٍ تحميل تفاصيل المتابعة"><Skeleton className="h-32" /><div className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]"><Skeleton className="h-[36rem]" /><Skeleton className="h-[30rem]" /></div></div>;
}
