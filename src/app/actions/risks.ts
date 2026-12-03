"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { logAudit } from "@/lib/audit";
import { getActiveEntity } from "@/lib/auth";
import {
  CONTROL_STATUSES,
  CONTROL_TYPES,
  RISK_CATEGORIES,
  RISK_LEVELS,
  RISK_STATUSES,
  RISK_TREATMENTS,
  riskLevelFromScore,
} from "@/lib/constants";
import { requireEntityContext, requirePermission } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { parseDate } from "@/lib/utils";

export type FormState = { error: string } | null;

function isOneOf(options: readonly { value: string }[], value: string): boolean {
  return options.some((option) => option.value === value);
}

async function nextRiskReference(entityId: string): Promise<string> {
  const year = new Date().getFullYear();
  let sequence = (await prisma.risk.count({ where: { entityId } })) + 1;
  let reference = `R-${year}-${String(sequence).padStart(3, "0")}`;
  while (await prisma.risk.findFirst({ where: { entityId, reference } })) {
    sequence += 1;
    reference = `R-${year}-${String(sequence).padStart(3, "0")}`;
  }
  return reference;
}

function revalidateRiskPaths(riskId?: string) {
  revalidatePath("/");
  revalidatePath("/risks");
  revalidatePath("/actions");
  revalidatePath("/compliance");
  revalidatePath("/audit");
  revalidatePath("/notifications");
  if (riskId) revalidatePath(`/risks/${riskId}`);
}

export async function saveRisk(_previous: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "").trim();
  const user = await requirePermission(id ? PERMISSIONS.RISK_UPDATE : PERMISSIONS.RISK_CREATE);
  const entity = await getActiveEntity(user);
  if (!entity) return { error: "Aucune entité active. Sélectionnez une entité." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const status = String(formData.get("status") ?? "IDENTIFIE");
  const treatment = String(formData.get("treatment") ?? "REDUIRE");
  const probability = Number(formData.get("probability"));
  const impact = Number(formData.get("impact"));
  const ownerIdValue = String(formData.get("ownerId") ?? "").trim();
  const ownerId = ownerIdValue === "" ? null : ownerIdValue;
  const dueDate = parseDate(formData.get("dueDate"));

  if (!title) return { error: "Le titre du risque est obligatoire." };
  if (!isOneOf(RISK_CATEGORIES, category)) {
    return { error: "Veuillez choisir une catégorie valide." };
  }
  if (!isOneOf(RISK_STATUSES, status) || !isOneOf(RISK_TREATMENTS, treatment)) {
    return { error: "Statut ou stratégie de traitement invalide." };
  }
  if (!Number.isInteger(probability) || probability < 1 || probability > 5) {
    return { error: "La probabilité doit être comprise entre 1 et 5." };
  }
  if (!Number.isInteger(impact) || impact < 1 || impact > 5) {
    return { error: "L'impact doit être compris entre 1 et 5." };
  }
  if (ownerId) {
    const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { id: true } });
    if (!owner) return { error: "Le propriétaire sélectionné est introuvable." };
  }

  const score = probability * impact;
  const level = riskLevelFromScore(score);
  if (!isOneOf(RISK_LEVELS, level)) {
    return { error: "Impossible de calculer le niveau de risque." };
  }

  const data = {
    title,
    description: description || null,
    category,
    probability,
    impact,
    score,
    level,
    status,
    treatment,
    ownerId,
    dueDate,
  };

  let riskId = id;
  let reference = "";

  if (id) {
    const existing = await prisma.risk.findFirst({
      where: { id, entityId: entity.id },
      select: { id: true, reference: true },
    });
    if (!existing) return { error: "Risque introuvable dans l'entité active." };
    reference = existing.reference;
    await prisma.risk.update({ where: { id }, data });
  } else {
    reference = await nextRiskReference(entity.id);
    const created = await prisma.risk.create({
      data: { ...data, reference, entityId: entity.id },
    });
    riskId = created.id;
  }

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: id ? "UPDATE" : "CREATE",
    targetType: "RISK",
    targetId: riskId,
    summary: `${id ? "Mise à jour" : "Création"} du risque ${reference} — ${title}`,
    metadata: { score, level, status, dueDate: dueDate?.toISOString() ?? null },
  });

  revalidateRiskPaths(riskId);
  redirect(`/risks/${riskId}`);
}

export async function deleteRisk(formData: FormData): Promise<void> {
  const { user, entity } = await requireEntityContext(PERMISSIONS.RISK_DELETE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  const risk = await prisma.risk.findFirst({
    where: { id, entityId: entity.id },
    select: { id: true, reference: true, title: true },
  });
  if (!risk) redirect("/risks");

  await prisma.risk.delete({ where: { id } });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "DELETE",
    targetType: "RISK",
    targetId: risk.id,
    summary: `Suppression du risque ${risk.reference} — ${risk.title}`,
  });

  revalidateRiskPaths();
  redirect("/risks");
}

export async function createControl(_previous: FormState, formData: FormData): Promise<FormState> {
  const { user, entity } = await requireEntityContext(PERMISSIONS.RISK_UPDATE);

  const riskId = String(formData.get("riskId") ?? "").trim();
  const requirementIdValue = String(formData.get("requirementId") ?? "").trim();
  const requirementId = requirementIdValue === "" ? null : requirementIdValue;
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const type = String(formData.get("type") ?? "PREVENTIF");
  const status = String(formData.get("status") ?? "A_DEFINIR");

  if (!riskId) return { error: "Risque introuvable." };
  if (!name) return { error: "Le nom du contrôle est obligatoire." };
  if (!isOneOf(CONTROL_TYPES, type) || !isOneOf(CONTROL_STATUSES, status)) {
    return { error: "Type ou statut de contrôle invalide." };
  }

  const risk = await prisma.risk.findFirst({
    where: { id: riskId, entityId: entity.id },
    select: { id: true },
  });
  if (!risk) return { error: "Risque introuvable dans l'entité active." };

  if (requirementId) {
    const requirement = await prisma.requirement.findUnique({
      where: { id: requirementId },
      select: { id: true },
    });
    if (!requirement) return { error: "Exigence introuvable." };
  }

  const year = new Date().getFullYear();
  let sequence = (await prisma.control.count()) + 1;
  let reference = `C-${year}-${String(sequence).padStart(3, "0")}`;
  while (await prisma.control.findUnique({ where: { reference } })) {
    sequence += 1;
    reference = `C-${year}-${String(sequence).padStart(3, "0")}`;
  }

  const control = await prisma.control.create({
    data: { reference, name, description: description || null, type, status, riskId, requirementId },
  });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "CREATE",
    targetType: "CONTROL",
    targetId: control.id,
    summary: `Ajout du contrôle ${reference} — ${name}`,
    metadata: { riskId, requirementId },
  });

  revalidateRiskPaths(riskId);
  redirect(`/risks/${riskId}`);
}
