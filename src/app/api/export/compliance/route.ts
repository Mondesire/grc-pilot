import { hasPermission } from "@/lib/access";
import { getActiveEntity, getCurrentUser } from "@/lib/auth";
import { COMPLIANCE_STATUSES, labelOf } from "@/lib/constants";
import { createPdf, drawFooter, drawHeader, drawSummary, drawTable, pdfBuffer, pdfDate } from "@/lib/pdf";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorisé.", { status: 401 });

  const [canExport, canView] = await Promise.all([
    hasPermission(user.role, PERMISSIONS.DATA_EXPORT),
    hasPermission(user.role, PERMISSIONS.COMPLIANCE_VIEW),
  ]);
  if (!canExport || !canView) return new Response("Accès refusé.", { status: 403 });

  const entity = await getActiveEntity(user);
  if (!entity) return new Response("Aucune entité active.", { status: 400 });

  const frameworks = await prisma.framework.findMany({
    include: {
      requirements: {
        include: { assessments: { where: { entityId: entity.id } } },
        orderBy: [{ category: "asc" }, { reference: "asc" }],
      },
    },
    orderBy: { name: "asc" },
  });

  const assessments = frameworks.flatMap((framework) =>
    framework.requirements.flatMap((requirement) =>
      requirement.assessments.map((assessment) => ({ framework, requirement, assessment })),
    ),
  );
  const applicable = assessments.filter(
    ({ assessment }) => assessment.status !== "NON_EVALUE" && assessment.status !== "NON_APPLICABLE",
  );
  const rate = applicable.length
    ? Math.round(applicable.reduce((sum, { assessment }) => sum + assessment.score, 0) / applicable.length)
    : 0;

  const doc = createPdf();
  let y = drawHeader(doc, {
    title: "Rapport de conformité",
    subtitle: "Évaluation des exigences par référentiel",
    entity: entity.name,
    generatedBy: user.name,
  });

  y = drawSummary(doc, y, [
    { label: "Référentiels", value: String(frameworks.length) },
    { label: "Exigences", value: String(assessments.length) },
    { label: "Taux global", value: `${rate} %` },
    {
      label: "Écarts ouverts",
      value: String(assessments.filter(({ assessment }) => assessment.status === "NON_CONFORME").length),
    },
  ]);

  drawTable(
    doc,
    y,
    [
      { label: "Référentiel", width: 100 },
      { label: "Réf.", width: 58 },
      { label: "Exigence", width: 215 },
      { label: "Statut", width: 90 },
      { label: "Score", width: 38, align: "center" },
      { label: "Preuve / commentaire", width: 170 },
      { label: "Évalué le", width: 60 },
    ],
    assessments.map(({ framework, requirement, assessment }) => [
      framework.name,
      requirement.reference,
      requirement.title,
      labelOf(COMPLIANCE_STATUSES, assessment.status),
      `${assessment.score}%`,
      assessment.evidence ?? "—",
      pdfDate(assessment.assessedAt),
    ]),
    { rowHeight: 22 },
  );

  drawFooter(doc);
  const buffer = await pdfBuffer(doc);
  const filename = `conformite-${entity.code.toLowerCase()}.pdf`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
