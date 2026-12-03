import { hasPermission } from "@/lib/access";
import { getActiveEntity, getCurrentUser } from "@/lib/auth";
import { labelOf, RISK_CATEGORIES, RISK_LEVELS, RISK_STATUSES } from "@/lib/constants";
import { createPdf, drawFooter, drawHeader, drawSummary, drawTable, pdfBuffer, pdfDate } from "@/lib/pdf";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorisé.", { status: 401 });

  const [canExport, canView] = await Promise.all([
    hasPermission(user.role, PERMISSIONS.DATA_EXPORT),
    hasPermission(user.role, PERMISSIONS.RISK_VIEW),
  ]);
  if (!canExport || !canView) return new Response("Accès refusé.", { status: 403 });

  const entity = await getActiveEntity(user);
  if (!entity) return new Response("Aucune entité active.", { status: 400 });

  const risks = await prisma.risk.findMany({
    where: { entityId: entity.id },
    include: { owner: { select: { name: true } } },
    orderBy: [{ score: "desc" }, { reference: "asc" }],
  });

  const open = risks.filter((risk) => risk.status !== "CLOS");
  const critical = open.filter((risk) => risk.level === "CRITIQUE" || risk.level === "ELEVE");

  const doc = createPdf();
  let y = drawHeader(doc, {
    title: "Registre des risques",
    subtitle: "Synthèse des risques et de leur niveau de criticité",
    entity: entity.name,
    generatedBy: user.name,
  });

  y = drawSummary(doc, y, [
    { label: "Risques au registre", value: String(risks.length) },
    { label: "Risques ouverts", value: String(open.length) },
    { label: "Critiques / élevés", value: String(critical.length) },
    { label: "Clos", value: String(risks.length - open.length) },
  ]);

  drawTable(
    doc,
    y,
    [
      { label: "Référence", width: 60 },
      { label: "Risque", width: 180 },
      { label: "Catégorie", width: 100 },
      { label: "P", width: 24, align: "center" },
      { label: "I", width: 24, align: "center" },
      { label: "Score", width: 34, align: "center" },
      { label: "Niveau", width: 62 },
      { label: "Statut", width: 68 },
      { label: "Propriétaire", width: 98 },
      { label: "Échéance", width: 62 },
    ],
    risks.map((risk) => [
      risk.reference,
      risk.title,
      labelOf(RISK_CATEGORIES, risk.category),
      String(risk.probability),
      String(risk.impact),
      String(risk.score),
      labelOf(RISK_LEVELS, risk.level),
      labelOf(RISK_STATUSES, risk.status),
      risk.owner?.name ?? "Non assigné",
      pdfDate(risk.dueDate),
    ]),
    { rowHeight: 22 },
  );

  drawFooter(doc);
  const buffer = await pdfBuffer(doc);
  const filename = `registre-risques-${entity.code.toLowerCase()}.pdf`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
