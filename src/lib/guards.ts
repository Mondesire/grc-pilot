import "server-only";

import { redirect } from "next/navigation";

import { getRolePermissions, hasPermission } from "@/lib/access";
import { getActiveEntity, requireUser, type ActiveEntity, type SessionUser } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  const allowed = await hasPermission(user.role, permission);
  if (!allowed) redirect("/?refus=1");
  return user;
}

export async function requireEntityContext(
  permission: Permission,
): Promise<{ user: SessionUser; entity: ActiveEntity; permissions: Set<Permission> }> {
  const user = await requirePermission(permission);
  const entity = await getActiveEntity(user);
  if (!entity) redirect("/?entite=1");
  const permissions = await getRolePermissions(user.role);
  return { user, entity, permissions };
}
