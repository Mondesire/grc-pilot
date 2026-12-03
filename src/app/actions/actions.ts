"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { logAudit } from "@/lib/audit";
import { getActiveEntity } from "@/lib/auth";
import { ACTION_PRIORITIES, ACTION_STATUSES, ACTION_TYPES, labelOf } from "@/lib/constants";
import { requireEntityContext, requirePermission } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { parseDate } from "@/lib/utils";

export type FormState = { error: string } | null;

function isOneOf(options: readonly { value: string }[], value: string): boolean {
  return options.some((option) => option.value === value);
}

function revalidateActionPaths(riskId?: string | null) {
  revalidatePath("/");
  revalidatePath("/actions");
  revalidatePath("/risks");
  revalidatePath("/compliance");
  revalidatePath("/audit");
  revalidatePath("/notifications");
  if (riskId) revalidatePath(`/risks/${riskId}`);
}

async function nextActionReference(): Promise<string> {
  const year = new Date().getFullYear();
  let sequence = (await prisma.action.count()) + 1;
  let reference = `AC-${year}-${String(sequence).padStart(3, "0")}`;
  while (await prisma.action.findUnique({ where: { reference } })) {
    sequence += 1;
    reference = `AC-${year}-${String(sequence).padStart(3, "0")}`;
  }
  return reference;
}

export async function createAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.ACTION_MANAGE);
  const entity = await getActiveEntity(user);
  if (!entity) return { error: "Aucune entité active. Sélectionnez une entité." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const type = String(formData.get("type") ?? "CORRECTIVE");
  const priority = String(formData.get("priority") ?? "MOYENNE");
  const ownerIdValue = String(formData.get("ownerId") ?? "").trim();
  const ownerId = ownerIdValue === "" ? null : ownerIdValue;
  const riskIdValue = String(formData.get("riskId") ?? "").trim();
  const riskId = riskIdValue === "" ? null : riskIdValue;
  const requirementIdValue = String(formData.get("requirementId") ?? "").trim();
  const requirementId = requirementIdValue === "" ? null : requirementIdValue;
  const dueDate = parseDate(formData.get("dueDate"));
  const returnToValue = String(formData.get("returnTo") ?? "/actions");
  const returnTo = returnToValue.startsWith("/") ? returnToValue : "/actions";

  if (!title) return { error: "Le titre de l'action est obligatoire." };
  if (!isOneOf(ACTION_TYPES, type) || !isOneOf(ACTION_PRIORITIES, priority)) {
    return { error: "Type ou priorité invalide." };
  }
  if (ownerId) {
    const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { id: true } });
    if (!owner) return { error: "Le responsable sélectionné est introuvable." };
  }
  if (riskId) {
    const risk = await prisma.risk.findFirst({
      where: { id: riskId, entityId: entity.id },
      select: { id: true },
    });
    if (!risk) return { error: "Le risque associé est introuvable dans l'entité active." };
  }
  if (requirementId) {
    const requirement = await prisma.requirement.findUnique({
      where: { id: requirementId },
      select: { id: true },
    });
    if (!requirement) return { error: "L'exigence associée est introuvable." };
  }

  const reference = await nextActionReference();

  const action = await prisma.action.create({
    data: {
      reference,
      title,
      description: description || null,
      type,
      priority,
      status: "A_FAIRE",
      progress: 0,
      ownerId,
      riskId,
      requirementId,
      entityId: entity.id,
      dueDate,
    },
  });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "CREATE",
    targetType: "ACTION",
    targetId: action.id,
    summary: `Création de l'action ${reference} — ${title}`,
    metadata: { riskId, requirementId, priority, dueDate: dueDate?.toISOString() ?? null },
  });

  revalidateActionPaths(riskId);
  redirect(returnTo);
}

export async function updateActionStatus(formData: FormData): Promise<void> {
  const { user, entity } = await requireEntityContext(PERMISSIONS.ACTION_MANAGE);

  const id = String(formData.get("id") ?? "").trim();
  const status = String(formData.get("status") ?? "");
  const returnToValue = String(formData.get("returnTo") ?? "");
  const returnTo = returnToValue.startsWith("/") ? returnToValue : "/actions";
  if (!id || !isOneOf(ACTION_STATUSES, status)) return;

  const existing = await prisma.action.findFirst({
    where: { id, entityId: entity.id },
    select: { id: true, reference: true, title: true, status: true, progress: true, riskId: true },
  });
  if (!existing) return;

  const action = await prisma.action.update({
    where: { id },
    data: {
      status,
      progress: status === "TERMINEE" ? 100 : existing.progress,
      completedAt: status === "TERMINEE" ? new Date() : null,
    },
  });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "STATUS",
    targetType: "ACTION",
    targetId: id,
    summary: `Action ${existing.reference} : « ${labelOf(ACTION_STATUSES, existing.status)} » → « ${labelOf(ACTION_STATUSES, status)} »`,
    metadata: { status },
  });

  revalidateActionPaths(action.riskId);
  if (returnToValue) redirect(returnTo);
}

export async function updateActionProgress(formData: FormData): Promise<void> {
  const { user, entity } = await requireEntityContext(PERMISSIONS.ACTION_MANAGE);

  const id = String(formData.get("id") ?? "").trim();
  const progress = Number(formData.get("progress"));
  const returnToValue = String(formData.get("returnTo") ?? "");
  const returnTo = returnToValue.startsWith("/") ? returnToValue : "/actions";
  if (!id || !Number.isInteger(progress) || progress < 0 || progress > 100) return;

  const existing = await prisma.action.findFirst({
    where: { id, entityId: entity.id },
    select: { id: true, reference: true, status: true, progress: true, riskId: true },
  });
  if (!existing) return;

  const status =
    progress === 100
      ? "TERMINEE"
      : progress > 0 && existing.status === "A_FAIRE"
        ? "EN_COURS"
        : existing.status;

  const action = await prisma.action.update({
    where: { id },
    data: {
      progress,
      status,
      completedAt: progress === 100 ? new Date() : null,
    },
  });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "STATUS",
    targetType: "ACTION",
    targetId: id,
    summary: `Avancement de l'action ${existing.reference} : ${existing.progress}% → ${progress}%`,
    metadata: { progress, status },
  });

  revalidateActionPaths(action.riskId);
  if (returnToValue) redirect(returnTo);
}
