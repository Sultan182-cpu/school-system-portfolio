import type { ReactNode } from "react";
import { hasPermission } from "@/lib/permissions/permissions";
import type { AppContext, PermissionKey } from "@/types/auth";

export function Can({
  context,
  permission,
  children,
}: {
  context: Pick<AppContext, "permissions">;
  permission: PermissionKey;
  children: ReactNode;
}) {
  return hasPermission(context, permission) ? children : null;
}
