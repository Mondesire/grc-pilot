import "server-only";

import { prisma } from "@/lib/prisma";

export type AuditActor = { id: string; name: string };

export type AuditInput = {
  entityId?: string | null;
  actor: AuditActor;
  action: "CREATE" | "UPDATE" | "DELETE" | "IMPORT" | "ASSESS" | "STATUS" | "PERMISSION" | "LOGIN";
  targetType: "RISK" | "ACTION" | "ASSESSMENT" | "CONTROL" | "ENTITY" | "USER" | "PERMISSION";
  targetId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
};

export async function logAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        entityId: input.entityId ?? null,
        actorId: input.actor.id,
        actorName: input.actor.name,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        summary: input.summary,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
    });
  } catch (error) {
    console.error("Impossible d'enregistrer l'entrée d'audit", error);
  }
}
