"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { hasPermission } from "@/lib/access";
import { logAudit } from "@/lib/audit";
import { ENTITY_COOKIE, requireUser } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type EntityFormState = { error: string } | null;

function slugCode(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase()
    .slice(0, 24);
  return base || "ENTITE";
}

async function canManageEntities(role: string): Promise<boolean> {
  return role === "ADMIN" || hasPermission(role, PERMISSIONS.ENTITY_MANAGE);
}

export async function switchEntityAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!(await canManageEntities(user.role))) redirect("/");

  const entityId = String(formData.get("entityId") ?? "").trim();
  const entity = await prisma.entity.findFirst({ where: { id: entityId, active: true } });
  if (!entity) redirect("/");

  const store = await cookies();
  store.set(ENTITY_COOKIE, entity.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  revalidatePath("/", "layout");
  redirect("/");
}

export async function createEntity(
  _previous: EntityFormState,
  formData: FormData,
): Promise<EntityFormState> {
  const user = await requireUser();
  if (!(await canManageEntities(user.role))) {
    return { error: "Vous n'avez pas les droits pour gérer les entités." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const codeInput = String(formData.get("code") ?? "").trim();

  if (name.length < 2) return { error: "Le nom de l'entité est obligatoire." };

  let code = (codeInput || slugCode(name)).toUpperCase();
  const existing = await prisma.entity.findUnique({ where: { code } });
  if (existing) {
    let suffix = 2;
    while (await prisma.entity.findUnique({ where: { code: `${code}-${suffix}` } })) suffix += 1;
    code = `${code}-${suffix}`;
  }

  const entity = await prisma.entity.create({
    data: { code, name, description: description || null },
  });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "CREATE",
    targetType: "ENTITY",
    targetId: entity.id,
    summary: `Création de l'entité ${entity.name} (${entity.code})`,
  });

  revalidatePath("/entities");
  redirect("/entities");
}

export async function updateEntity(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!(await canManageEntities(user.role))) redirect("/");

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const active = formData.get("active") === "on";

  if (!id || name.length < 2) redirect("/entities");

  const entity = await prisma.entity.update({
    where: { id },
    data: { name, description: description || null, active },
  });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "UPDATE",
    targetType: "ENTITY",
    targetId: entity.id,
    summary: `Mise à jour de l'entité ${entity.name}${active ? "" : " (désactivée)"}`,
  });

  revalidatePath("/entities");
  revalidatePath("/", "layout");
  redirect("/entities");
}
