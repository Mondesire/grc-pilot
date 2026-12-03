import "server-only";

import { cache } from "react";

import { defaultPermissionsForRole, type Permission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const getRolePermissions = cache(async (role: string): Promise<Set<Permission>> => {
  const permissions = defaultPermissionsForRole(role);
  const overrides = await prisma.rolePermission.findMany({ where: { role } });
  for (const override of overrides) {
    if (override.allowed) {
      permissions.add(override.permission as Permission);
    } else {
      permissions.delete(override.permission as Permission);
    }
  }
  return permissions;
});

export async function hasPermission(role: string, permission: Permission): Promise<boolean> {
  const permissions = await getRolePermissions(role);
  return permissions.has(permission);
}
