import "server-only";

import { prisma } from "@/lib/prisma";

export type NotificationItem = {
  id: string;
  kind: "ACTION" | "REVIEW" | "COMPLIANCE";
  title: string;
  detail: string;
  href: string;
  dueDate: Date | null;
  severity: "overdue" | "soon";
};

const DAY = 86400000;

function daysUntil(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / DAY);
}

export async function getNotifications(entityId: string): Promise<NotificationItem[]> {
  const horizon = new Date(Date.now() + 14 * DAY);

  const [actions, risks, assessments] = await Promise.all([
    prisma.action.findMany({
      where: {
        entityId,
        status: { notIn: ["TERMINEE", "ANNULEE"] },
        dueDate: { not: null, lte: horizon },
      },
      select: { id: true, reference: true, title: true, dueDate: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.risk.findMany({
      where: {
        entityId,
        status: { not: "CLOS" },
        dueDate: { not: null, lte: horizon },
      },
      select: { id: true, reference: true, title: true, dueDate: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.complianceAssessment.findMany({
      where: { entityId, status: "NON_CONFORME" },
      select: {
        id: true,
        status: true,
        requirement: { select: { reference: true, title: true, framework: { select: { name: true } } } },
      },
      take: 8,
    }),
  ]);

  const items: NotificationItem[] = [];

  for (const action of actions) {
    if (!action.dueDate) continue;
    const days = daysUntil(action.dueDate);
    items.push({
      id: `action-${action.id}`,
      kind: "ACTION",
      title: action.title,
      detail: `${action.reference} · action ${days < 0 ? "en retard" : days === 0 ? "à échéance aujourd'hui" : `à échéance dans ${days} j`}`,
      href: "/actions",
      dueDate: action.dueDate,
      severity: days < 0 ? "overdue" : "soon",
    });
  }

  for (const risk of risks) {
    if (!risk.dueDate) continue;
    const days = daysUntil(risk.dueDate);
    items.push({
      id: `risk-${risk.id}`,
      kind: "REVIEW",
      title: risk.title,
      detail: `${risk.reference} · revue ${days < 0 ? "en retard" : days === 0 ? "à échéance aujourd'hui" : `à planifier sous ${days} j`}`,
      href: `/risks/${risk.id}`,
      dueDate: risk.dueDate,
      severity: days < 0 ? "overdue" : "soon",
    });
  }

  for (const assessment of assessments) {
    items.push({
      id: `compliance-${assessment.id}`,
      kind: "COMPLIANCE",
      title: `${assessment.requirement.framework.name} — ${assessment.requirement.reference}`,
      detail: `${assessment.requirement.title} · écart de conformité à traiter`,
      href: "/compliance",
      dueDate: null,
      severity: "overdue",
    });
  }

  const order = { overdue: 0, soon: 1 } as const;
  return items.sort((a, b) => {
    const bySeverity = order[a.severity] - order[b.severity];
    if (bySeverity !== 0) return bySeverity;
    return (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0);
  });
}

export async function getNotificationCount(entityId: string): Promise<number> {
  const items = await getNotifications(entityId);
  return items.length;
}
