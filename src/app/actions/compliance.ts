"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { logAudit } from "@/lib/audit";
import { COMPLIANCE_SCORES, COMPLIANCE_STATUSES, labelOf } from "@/lib/constants";
import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function saveAssessment(formData: FormData): Promise<void> {
  const { user, entity } = await requireEntityContext(PERMISSIONS.COMPLIANCE_MANAGE);

  const requirementId = String(formData.get("requirementId") ?? "").trim();
  const frameworkId = String(formData.get("frameworkId") ?? "").trim();
  const status = String(formData.get("status") ?? "NON_EVALUE");
  const evidence = String(formData.get("evidence") ?? "").trim();
  const riskIdValue = String(formData.get("riskId") ?? "").trim();
  const riskId = riskIdValue === "" ? null : riskIdValue;

  if (!requirementId || !frameworkId) return;
  if (!COMPLIANCE_STATUSES.some((option) => option.value === status)) return;

  if (riskId) {
    const risk = await prisma.risk.findFirst({
      where: { id: riskId, entityId: entity.id },
      select: { id: true },
    });
    if (!risk) return;
  }

  const requirement = await prisma.requirement.findUnique({
    where: { id: requirementId },
    select: { reference: true, title: true },
  });
  if (!requirement) return;

  const score = COMPLIANCE_SCORES[status] ?? 0;

  const assessment = await prisma.complianceAssessment.upsert({
    where: { requirementId_entityId: { requirementId, entityId: entity.id } },
    create: {
      requirementId,
      entityId: entity.id,
      status,
      score,
      evidence: evidence || null,
      assessedById: user.id,
      assessedAt: new Date(),
      riskId,
    },
    update: {
      status,
      score,
      evidence: evidence || null,
      assessedById: user.id,
      assessedAt: new Date(),
      riskId,
    },
  });

  await logAudit({
    entityId: entity.id,
    actor: user,
    action: "ASSESS",
    targetType: "ASSESSMENT",
    targetId: assessment.id,
    summary: `Évaluation ${requirement.reference} — ${labelOf(COMPLIANCE_STATUSES, status)}`,
    metadata: { requirementId, status, score, riskId },
  });

  revalidatePath("/");
  revalidatePath("/compliance");
  revalidatePath(`/compliance/${frameworkId}`);
  revalidatePath("/audit");
  redirect(`/compliance/${frameworkId}`);
}
