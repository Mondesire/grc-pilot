"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { logAudit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { ALL_PERMISSIONS, PERMISSIONS } from "@/lib/permissions";
import { ROLES } from "@/lib/constants";
import { hasPermission } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export async function savePermissions(formData: FormData): Promise<void> {
  const user = await requireUser();
  const allowed = await hasPermission(user.role, PERMISSIONS.PERMISSION_MANAGE);
  if (!allowed) redirect("/?refus=1");

  const changes: Array<{ role: string; permission: string; allowed: boolean }> = [];

  for (const role of ROLES) {
    for (const permission of ALL_PERMISSIONS) {
      const key = `perm:${role.value}:${permission}`;
      const isAllowed = formData.get(key) === "on";
      changes.push({ role: role.value, permission, allowed: isAllowed });
    }
  }

  await prisma.$transaction(
    changes.map((change) =>
      prisma.rolePermission.upsert({
        where: { role_permission: { role: change.role, permission: change.permission } },
        create: change,
        update: { allowed: change.allowed },
      }),
    ),
  );

  await logAudit({
    entityId: null,
    actor: user,
    action: "PERMISSION",
    targetType: "PERMISSION",
    summary: "Mise à jour de la matrice des permissions par rôle",
  });

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  redirect("/settings?saved=1");
}
