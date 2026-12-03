import { hasPermission } from "@/lib/access";
import { getActiveEntity, getCurrentUser } from "@/lib/auth";
import {
  ACTION_PRIORITIES,
  ACTION_STATUSES,
  ACTION_TYPES,
  labelOf,
} from "@/lib/constants";
import { createPdf, drawFooter, drawHeader, drawSummary, drawTable, pdfBuffer, pdfDate } from "@/lib/pdf";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorisé.", { status: 401 });

  const [canExport, canView] = await Promise.all([
    hasPermission(user.role, PERMISSIONS.DATA_EXPORT),
    hasPermission(user.role, PERMISSIONS.ACTION_VIEW),
  ]);
  if (!canExport || !canView) return new Response("Accès refusé.", { status: 403 });

  const entity = await getActiveEntity(user);
  if (!entity) return new Response("Aucune entité active.", { status: 400 });

  const actions = await prisma.action.findMany({
    where: { entityId: entity.id },
    include: {
      owner: { select: { name: true } },
      risk: { select: { reference: true } },
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
  });

  const inProgress = actions.filter((action) => action.status === "EN_COURS");
  const overdue = actions.filter((action) => {
    if (!action.dueDate || action.status === "TERMINEE" || action.status === "ANNULEE") return false;
    return action.dueDate.getTime() < Date.now();
  });

  const doc = createPdf();
  let y = drawHeader(doc, {
    title: "Plans d'action",
    subtitle: "Suivi des actions correctives et préventives",
    entity: entity.name,
    generatedBy: user.name,
  });

  y = drawSummary(doc, y, [
    { label: "Actions", value: String(actions.length) },
    { label: "En cours", value: String(inProgress.length) },
    { label: "En retard", value: String(overdue.length) },
    {
      label: "Terminées",
      value: String(actions.filter((action) => action.status === "TERMINEE").length),
    },
  ]);

  drawTable(
    doc,
    y,
    [
      { label: "Référence", width: 60 },
      { label: "Action", width: 195 },
      { label: "Type", width: 64 },
      { label: "Priorité", width: 58 },
      { label: "Statut", width: 64 },
      { label: "Responsable", width: 95 },
      { label: "Risque", width: 60 },
      { label: "Échéance", width: 62 },
      { label: "Avanc.", width: 40, align: "center" },
    ],
    actions.map((action) => [
      action.reference,
      action.title,
      labelOf(ACTION_TYPES, action.type),
      labelOf(ACTION_PRIORITIES, action.priority),
      labelOf(ACTION_STATUSES, action.status),
      action.owner?.name ?? "Non assigné",
      action.risk?.reference ?? "—",
      pdfDate(action.dueDate),
      `${action.progress}%`,
    ]),
    { rowHeight: 22 },
  );

  drawFooter(doc);
  const buffer = await pdfBuffer(doc);
  const filename = `plans-action-${entity.code.toLowerCase()}.pdf`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
