"use client";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function Error({error,reset}:{error:Error & {digest?:string};reset:()=>void}){useEffect(()=>{console.error("Reports page failed",error.digest)},[error.digest]);return <div className="grid min-h-[420px] place-items-center rounded-2xl border border-[var(--outline)] bg-white p-8 text-center"><div><AlertTriangle aria-hidden="true" className="mx-auto size-10 text-[var(--warning)]"/><h2 className="mt-4 text-xl font-bold text-[var(--primary)]">تعذر تحميل التقرير</h2><p className="mt-2 max-w-lg text-sm text-[var(--ink-muted)]">تحقق من الفترة والمرشحات وصلاحيات التقرير. لم تُعرض أي تفاصيل تقنية حساسة.</p><Button className="mt-5" onClick={reset}>إعادة المحاولة</Button></div></div>}
