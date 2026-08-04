import { AppShell } from "@/components/layout/app-shell";
import { getAppContext } from "@/lib/auth/context";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const context = await getAppContext();
  return <AppShell context={context}>{children}</AppShell>;
}
