import { Skeleton } from "@/components/ui/skeleton";
export default function Loading(){return <div className="page-grid" aria-busy="true" aria-label="جارٍ تحميل التقرير"><Skeleton className="h-28"/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({length:8},(_,index)=><Skeleton key={index} className="h-32"/>)}</div><Skeleton className="h-96"/></div>}
