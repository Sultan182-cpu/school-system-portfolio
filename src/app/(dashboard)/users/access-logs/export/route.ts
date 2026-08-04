import { NextResponse } from "next/server";
import { rowsToCsv } from "@/features/reports/csv";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const supabase = await createClient();
  const user = await supabase.auth.getUser();
  if (user.error || !user.data.user) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
  const context = await getAppContext();
  if (!hasPermission(context, "access_logs.export")) return NextResponse.json({ error: "غير مصرح بالتصدير." }, { status: 403 });
  const result = await supabase.from("access_events").select("event_type,result,actor_user_id,subject_user_id,user_agent_summary,created_at").eq("school_id", context.activeSchool.id).order("created_at", { ascending: false }).limit(5000);
  if (result.error) return NextResponse.json({ error: "تعذر إنشاء التصدير." }, { status: 500 });
  const csv = rowsToCsv(result.data ?? [], { event_type: "الحدث", result: "النتيجة", actor_user_id: "المنفذ", subject_user_id: "المستخدم المستهدف", user_agent_summary: "ملخص العميل", created_at: "الوقت" }, 5000);
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=school-access-events.csv", "Cache-Control": "private, no-store, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" } });
}
