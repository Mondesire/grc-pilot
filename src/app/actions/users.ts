"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { logAudit } from "@/lib/audit";
import { labelOf, ROLES } from "@/lib/constants";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/guards";

export type UserFormState = { error: string } | null;

function roleIsValid(role: string): boolean {
  return ROLES.some((option) => option.value === role);
}

export async function createUser(
  _previous: UserFormState,
  formData: FormData,
): Promise<UserFormState> {
  const actor = await requirePermission(PERMISSIONS.USER_MANAGE);

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "ANALYSTE");
  const entityIdValue = String(formData.get("entityId") ?? "").trim();
  const entityId = entityIdValue || null;

  if (name.length < 2) return { error: "Le nom est obligatoire." };
  if (!email.includes("@")) return { error: "Adresse email invalide." };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  if (!roleIsValid(role)) return { error: "Rôle invalide." };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "Un utilisateur utilise déjà cette adresse email." };

  if (entityId) {
    const entity = await prisma.entity.findUnique({ where: { id: entityId } });
    if (!entity) return { error: "Entité introuvable." };
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
      entityId,
    },
  });

  await logAudit({
    entityId,
    actor,
    action: "CREATE",
    targetType: "USER",
    targetId: user.id,
    summary: `Création de l'utilisateur ${user.name} (${labelOf(ROLES, role)})`,
    metadata: { email: user.email },
  });

  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function updateUser(formData: FormData): Promise<void> {
  const actor = await requirePermission(PERMISSIONS.USER_MANAGE);

  const id = String(formData.get("id") ?? "").trim();
  const role = String(formData.get("role") ?? "ANALYSTE");
  const entityIdValue = String(formData.get("entityId") ?? "").trim();
  const entityId = entityIdValue || null;
  const active = formData.get("active") === "on";

  if (!id || !roleIsValid(role)) redirect("/settings");
  if (id === actor.id && (!active || role !== "ADMIN")) {
    // Auto-protection : un administrateur ne peut pas se retirer ses propres droits.
    redirect("/settings?erreur=self");
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) redirect("/settings");

  if (target.role === "ADMIN" && (role !== "ADMIN" || !active)) {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", active: true } });
    if (activeAdmins <= 1) redirect("/settings?erreur=lastadmin");
  }

  const user = await prisma.user.update({
    where: { id },
    data: { role, entityId, active },
  });

  await logAudit({
    entityId,
    actor,
    action: "UPDATE",
    targetType: "USER",
    targetId: user.id,
    summary: `Mise à jour de l'utilisateur ${user.name} — rôle ${labelOf(ROLES, role)}${active ? "" : " (désactivé)"}`,
  });

  revalidatePath("/settings");
  redirect("/settings?saved=1");
}
