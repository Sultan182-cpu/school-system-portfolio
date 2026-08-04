import Link from "next/link";
import { Button } from "@/components/ui/button";

const links = [
  ["/users", "المستخدمون"],
  ["/users/invitations", "الدعوات"],
  ["/users/roles", "الأدوار"],
  ["/users/access-review", "مراجعة الوصول"],
  ["/users/access-logs", "سجل الوصول"],
] as const;

export function UserManagementNav() {
  return (
    <nav aria-label="إدارة المستخدمين" className="flex flex-wrap gap-2">
      {links.map(([href, label]) => (
        <Button key={href} asChild variant="outline" size="sm">
          <Link href={href}>{label}</Link>
        </Button>
      ))}
    </nav>
  );
}
