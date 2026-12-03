import Link from "next/link";

import { COMPLIANCE_BADGE, COMPLIANCE_STATUSES, labelOf } from "@/lib/constants";
import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { Badge, PageHeader, ProgressBar } from "@/components/ui";

export default async function CompliancePage() {
  const { entity, permissions } = await requireEntityContext(PERMISSIONS.COMPLIANCE_VIEW);

  const frameworks = await prisma.framework.findMany({
    include: {
      requirements: {
        include: { assessments: { where: { entityId: entity.id } } },
        orderBy: { reference: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const totalRequirements = frameworks.reduce(
    (sum, framework) => sum + framework.requirements.length,
    0,
  );

  const allAssessments = frameworks.flatMap((framework) =>
    framework.requirements.flatMap((requirement) => requirement.assessments),
  );
  const applicable = allAssessments.filter(
    (assessment) => assessment.status !== "NON_EVALUE" && assessment.status !== "NON_APPLICABLE",
  );
  const globalRate = applicable.length
    ? Math.round(applicable.reduce((sum, assessment) => sum + assessment.score, 0) / applicable.length)
    : 0;
  const totalGaps = allAssessments.filter(
    (assessment) => assessment.status === "NON_CONFORME",
  ).length;

  return (
    <div>
      <PageHeader
        title="Conformité"
        subtitle={`Suivez vos référentiels, évaluez les exigences et documentez les preuves · ${entity.name}`}
      >
        {permissions.has(PERMISSIONS.DATA_EXPORT) ? (
          <a href="/api/export/compliance" className="btn-secondary">
            Exporter PDF
          </a>
        ) : null}
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Référentiels suivis</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">{frameworks.length}</p>
          <p className="mt-1 text-xs text-slate-400">{totalRequirements} exigences au total</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Taux de conformité global</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{globalRate} %</p>
          <p className="mt-1 text-xs text-slate-400">Moyenne des exigences évaluées</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">Écarts ouverts</p>
          <p className="mt-2 text-3xl font-bold text-red-600">{totalGaps}</p>
          <p className="mt-1 text-xs text-slate-400">Exigences non conformes</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {frameworks.map((framework) => {
          const assessments = framework.requirements.flatMap(
            (requirement) => requirement.assessments,
          );
          const frameworkApplicable = assessments.filter(
            (assessment) =>
              assessment.status !== "NON_EVALUE" && assessment.status !== "NON_APPLICABLE",
          );
          const rate = frameworkApplicable.length
            ? Math.round(
                frameworkApplicable.reduce((sum, assessment) => sum + assessment.score, 0) /
                  frameworkApplicable.length,
              )
            : 0;
          const conformes = assessments.filter((assessment) => assessment.status === "CONFORME").length;
          const partiels = assessments.filter((assessment) => assessment.status === "PARTIEL").length;
          const gaps = assessments.filter((assessment) => assessment.status === "NON_CONFORME").length;
          const nonEvalues = assessments.filter(
            (assessment) => assessment.status === "NON_EVALUE",
          ).length;

          return (
            <section key={framework.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{framework.name}</h2>
                  <p className="text-xs text-slate-400">{framework.version ?? "Version non précisée"}</p>
                </div>
                <Badge className={rate >= 75 ? COMPLIANCE_BADGE.CONFORME : rate >= 50 ? COMPLIANCE_BADGE.PARTIEL : COMPLIANCE_BADGE.NON_CONFORME}>
                  {rate} %
                </Badge>
              </div>

              <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-500">
                {framework.description ?? "Aucune description."}
              </p>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Progression</span>
                  <span className="font-semibold text-slate-700">
                    {conformes}/{framework.requirements.length} conformes
                  </span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar value={rate} tone={rate >= 75 ? "emerald" : rate >= 50 ? "amber" : "red"} />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> {conformes} conformes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> {partiels} partiels
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-500" /> {gaps} non conformes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-300" /> {nonEvalues} non évalués
                </span>
              </div>

              <Link href={`/compliance/${framework.id}`} className="btn-secondary mt-5">
                Ouvrir le référentiel
              </Link>
            </section>
          );
        })}
      </div>

      {frameworks.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">Aucun référentiel configuré</p>
          <p className="mt-1 text-sm text-slate-500">
            Ajoutez un référentiel (RGPD, ISO 27001…) pour commencer le suivi de conformité.
          </p>
        </div>
      ) : null}

      <p className="mt-6 text-xs text-slate-400">
        Statuts possibles :{" "}
        {COMPLIANCE_STATUSES.map((status) => labelOf(COMPLIANCE_STATUSES, status.value)).join(" · ")}.
        Le taux correspond à la moyenne des scores des exigences évaluées.
      </p>
    </div>
  );
}
