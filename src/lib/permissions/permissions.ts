import {
  permissionKeys,
  type AppContext,
  type PermissionKey,
} from "@/types/auth";

const permissionSet = new Set<string>(permissionKeys);

export function isPermissionKey(value: string): value is PermissionKey {
  return permissionSet.has(value);
}

export function hasPermission(
  context: Pick<AppContext, "permissions">,
  permission: PermissionKey,
) {
  return context.permissions.includes(permission);
}

export function filterPermissionKeys(values: readonly string[]) {
  return values.filter(isPermissionKey);
}
