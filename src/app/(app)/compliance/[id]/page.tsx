import Link from "next/link";
import { notFound } from "next/navigation";

import { saveAssessment } from "@/app/actions/compliance";
import { Badge, PageHeader, ProgressBar } from "@/components/ui";
import {
  COMPLIANCE_BADGE,
  COMPLIANCE_STATUSES,
  labelOf,
  RISK_LEVEL_BADGE,
  RISK_LEVELS,
} from "@/lib/constants";
import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export default async function FrameworkDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { entity, permissions } = await requireEntityContext(PERMISSIONS.COMPLIANCE_VIEW);
  const canManage = permissions.has(PERMISSIONS.COMPLIANCE_MANAGE);

  const [framework, risks] = await Promise.all([
    prisma.framework.findUnique({
      where: { id },
      include: {
        requirements: {
          include: {
            assessments: {
              where: { entityId: entity.id },
              include: {
                assessedBy: { select: { name: true } },
                risk: { select: { id: true, reference: true, title: true, level: true } },
              },
            },
          },
          orderBy: [{ category: "asc" }, { reference: "asc" }],
        },
      },
    }),
    prisma.risk.findMany({
      where: { entityId: entity.id },
      select: { id: true, reference: true, title: true },
      orderBy: { reference: "asc" },
    }),
  ]);

  if (!framework) notFound();

  const assessments = framework.requirements.flatMap((requirement) => requirement.assessments);
  const applicable = assessments.filter(
    (assessment) => assessment.status !== "NON_EVALUE" && assessment.status !== "NON_APPLICABLE",
  );
  const rate = applicable.length
    ? Math.round(applicable.reduce((sum, assessment) => sum + assessment.score, 0) / applicable.length)
    : 0;
  const conformes = assessments.filter((assessment) => assessment.status === "CONFORME").length;
  const partiels = assessments.filter((assessment) => assessment.status === "PARTIEL").length;
  const gaps = assessments.filter((assessment) => assessment.status === "NON_CONFORME").length;
  const nonEvalues = assessments.filter((assessment) => assessment.status === "NON_EVALUE").length;

  const groups = new Map<string, typeof framework.requirements>();
  for (const requirement of framework.requirements) {
    const key = requirement.category ?? "Autres exigences";
    const list = groups.get(key) ?? [];
    list.push(requirement);
    groups.set(key, list);
  }

  return (
    <div>
      <PageHeader
        title={framework.name}
        subtitle={`${framework.version ?? "Version non précisée"} · ${framework.requirements.length} exigences · ${entity.name}`}
      >
        <Link href="/compliance" className="btn-secondary">
          Retour aux référentiels
        </Link>
      </PageHeader>

      <section className="card mb-6 p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm leading-relaxed text-slate-500">
              {framework.description ?? "Aucune description pour ce référentiel."}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>{conformes} conformes</span>
              <span>{partiels} partiels</span>
              <span>{gaps} non conformes</span>
              <span>{nonEvalues} non évalués</span>
            </div>
          </div>
          <div className="w-full md:w-64">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-500">Taux de conformité</span>
              <span className="font-bold text-slate-900">{rate} %</span>
            </div>
            <div className="mt-1.5">
              <ProgressBar value={rate} tone={rate >= 75 ? "emerald" : rate >= 50 ? "amber" : "red"} />
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-8">
        {[...groups.entries()].map(([category, requirements]) => (
          <section key={category}>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{category}</h2>
            <div className="space-y-3">
              {requirements.map((requirement) => {
                const assessment = requirement.assessments[0];
                return (
                  <div key={requirement.id} className="card p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                            {requirement.reference}
                          </span>
                          <h3 className="text-sm font-semibold text-slate-800">{requirement.title}</h3>
                        </div>
                        {requirement.description ? (
                          <p className="mt-1.5 text-sm text-slate-500">{requirement.description}</p>
                        ) : null}
                        {assessment?.risk ? (
                          <Link
                            href={`/risks/${assessment.risk.id}`}
                            className="mt-2 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                          >
                            Risque lié : {assessment.risk.reference} — {assessment.risk.title}
                            <Badge className={RISK_LEVEL_BADGE[assessment.risk.level]}>
                              {labelOf(RISK_LEVELS, assessment.risk.level)}
                            </Badge>
                          </Link>
                        ) : null}
                      </div>
                      <Badge className={COMPLIANCE_BADGE[assessment?.status ?? "NON_EVALUE"]}>
                        {labelOf(COMPLIANCE_STATUSES, assessment?.status ?? "NON_EVALUE")}
                      </Badge>
                    </div>

                    {assessment?.assessedAt ? (
                      <p className="mt-2 text-[11px] text-slate-400">
                        Évalué le {formatDate(assessment.assessedAt)}
                        {assessment.assessedBy ? ` par ${assessment.assessedBy.name}` : ""}
                      </p>
                    ) : null}

                    {canManage ? (
                      <form
                        action={saveAssessment}
                        className="mt-4 grid gap-3 border-t border-slate-100 pt-4 md:grid-cols-2 lg:grid-cols-[12rem_12rem_minmax(0,1fr)_auto]"
                      >
                        <input type="hidden" name="requirementId" value={requirement.id} />
                        <input type="hidden" name="frameworkId" value={framework.id} />

                        <div>
                          <label htmlFor={`status-${requirement.id}`} className="label">
                            Statut
                          </label>
                          <select
                            id={`status-${requirement.id}`}
                            name="status"
                            defaultValue={assessment?.status ?? "NON_EVALUE"}
                            className="input"
                          >
                            {COMPLIANCE_STATUSES.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor={`risk-${requirement.id}`} className="label">
                            Risque lié
                          </label>
                          <select
                            id={`risk-${requirement.id}`}
                            name="riskId"
                            defaultValue={assessment?.riskId ?? ""}
                            className="input"
                          >
                            <option value="">Aucun</option>
                            {risks.map((risk) => (
                              <option key={risk.id} value={risk.id}>
                                {risk.reference} — {risk.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor={`evidence-${requirement.id}`} className="label">
                            Preuve / commentaire
                          </label>
                          <textarea
                            id={`evidence-${requirement.id}`}
                            name="evidence"
                            rows={2}
                            defaultValue={assessment?.evidence ?? ""}
                            className="input"
                            placeholder="Document, procédure, date de contrôle…"
                          />
                        </div>

                        <div className="flex items-end">
                          <button type="submit" className="btn-secondary">
                            Enregistrer
                          </button>
                        </div>
                      </form>
                    ) : assessment?.evidence ? (
                      <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-500">
                        Preuve : {assessment.evidence}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
