import Link from "next/link";
import { notFound } from "next/navigation";

import { updateActionProgress, updateActionStatus } from "@/app/actions/actions";
import { ActionForm } from "@/components/ActionForm";
import { ControlForm } from "@/components/ControlForm";
import { DeleteRiskButton } from "@/components/DeleteRiskButton";
import { RiskForm } from "@/components/RiskForm";
import { Badge, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import {
  ACTION_PRIORITIES,
  ACTION_STATUS_BADGE,
  ACTION_STATUSES,
  ACTION_TYPES,
  AUDIT_ACTION_BADGE,
  AUDIT_ACTIONS,
  COMPLIANCE_BADGE,
  COMPLIANCE_STATUSES,
  CONTROL_STATUS_BADGE,
  CONTROL_STATUSES,
  CONTROL_TYPES,
  labelOf,
  PRIORITY_BADGE,
  RISK_CATEGORIES,
  RISK_LEVEL_BADGE,
  RISK_LEVELS,
  RISK_STATUS_BADGE,
  RISK_STATUSES,
  RISK_TREATMENTS,
} from "@/lib/constants";
import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatDate, formatDateTime, isOverdue, toDateInput } from "@/lib/utils";


export default async function RiskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { entity, permissions } = await requireEntityContext(PERMISSIONS.RISK_VIEW);

  const [risk, users, frameworks, auditLogs] = await Promise.all([
    prisma.risk.findFirst({
      where: { id, entityId: entity.id },
      include: {
        owner: true,
        actions: {
          where: { entityId: entity.id },
          include: { owner: true },
          orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
        },
        controls: { orderBy: { reference: "asc" } },
        assessments: {
          where: { entityId: entity.id },
          include: { requirement: { include: { framework: true } } },
        },
      },
    }),
    prisma.user.findMany({
      where: { active: true, OR: [{ entityId: entity.id }, { entityId: null }] },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.framework.findMany({
      include: { requirements: { orderBy: { reference: "asc" } } },
      orderBy: { name: "asc" },
    }),
    prisma.auditLog.findMany({
      where: { entityId: entity.id, targetType: "RISK", targetId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  if (!risk) notFound();

  const requirementOptions = frameworks.flatMap((framework) =>
    framework.requirements.map((requirement) => ({
      id: requirement.id,
      label: `${framework.name} — ${requirement.reference} · ${requirement.title}`,
    })),
  );

  const overdue = isOverdue(risk.dueDate, risk.status === "CLOS" ? "TERMINEE" : risk.status);
  const canUpdateRisk = permissions.has(PERMISSIONS.RISK_UPDATE);
  const canDeleteRisk = permissions.has(PERMISSIONS.RISK_DELETE);
  const canManageActions = permissions.has(PERMISSIONS.ACTION_MANAGE);

  return (
    <div>
      <PageHeader
        title={risk.title}
        subtitle={`${risk.reference} · ${entity.name} · ${labelOf(RISK_CATEGORIES, risk.category)} · Créé le ${formatDate(risk.createdAt)}`}
      >
        <Link href="/risks" className="btn-secondary">
          Retour au registre
        </Link>
        {canManageActions ? (
          <Link href="#nouvelle-action" className="btn-primary">
            Nouvelle action
          </Link>
        ) : null}
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge className={RISK_LEVEL_BADGE[risk.level]}>
          Niveau {labelOf(RISK_LEVELS, risk.level)}
        </Badge>
        <Badge className={RISK_STATUS_BADGE[risk.status]}>{labelOf(RISK_STATUSES, risk.status)}</Badge>
        <Badge className="bg-slate-100 text-slate-600 ring-slate-200">
          Traitement : {labelOf(RISK_TREATMENTS, risk.treatment)}
        </Badge>
        <Badge className="bg-slate-900 text-white ring-slate-900">Score {risk.score}/25</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <div className="card-header">
              <h2 className="section-title">Informations du risque</h2>
            </div>
            <div className="p-5">
              <p className="text-sm leading-relaxed text-slate-600">
                {risk.description ?? "Aucune description fournie pour ce risque."}
              </p>
              <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                <Info label="Propriétaire">{risk.owner?.name ?? "Non assigné"}</Info>
                <Info label="Catégorie">{labelOf(RISK_CATEGORIES, risk.category)}</Info>
                <Info label="Échéance de revue">
                  <span className={overdue ? "font-semibold text-red-600" : undefined}>
                    {formatDate(risk.dueDate)}
                    {overdue ? " — en retard" : ""}
                  </span>
                </Info>
                <Info label="Dernière mise à jour">{formatDateTime(risk.updatedAt)}</Info>
                <Info label="Actions liées">{risk.actions.length}</Info>
                <Info label="Contrôles liés">{risk.controls.length}</Info>
              </dl>
            </div>
          </section>

          <section className="card">
            <div className="card-header flex items-center justify-between">
              <div>
                <h2 className="section-title">Plans d&apos;action</h2>
                <p className="muted mt-0.5">{risk.actions.length} action(s) associée(s)</p>
              </div>
              <Badge className="bg-indigo-50 text-indigo-700 ring-indigo-200">
                {risk.actions.filter((action) => action.status === "EN_COURS").length} en cours
              </Badge>
            </div>

            {risk.actions.length === 0 ? (
              <EmptyState
                title="Aucune action associée"
                description="Ajoutez une action corrective ou préventive pour traiter ce risque."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {risk.actions.map((action) => {
                  const actionOverdue = isOverdue(action.dueDate, action.status);
                  return (
                    <div key={action.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800">
                            <span className="mr-2 font-mono text-xs text-slate-400">{action.reference}</span>
                            {action.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {labelOf(ACTION_TYPES, action.type)} · {action.owner?.name ?? "Non assigné"} ·{" "}
                            <span className={actionOverdue ? "font-semibold text-red-600" : undefined}>
                              {formatDate(action.dueDate)}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={PRIORITY_BADGE[action.priority]}>
                            {labelOf(ACTION_PRIORITIES, action.priority)}
                          </Badge>
                          <Badge className={ACTION_STATUS_BADGE[action.status]}>
                            {labelOf(ACTION_STATUSES, action.status)}
                          </Badge>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="min-w-[120px] flex-1">
                          <ProgressBar
                            value={action.progress}
                            tone={action.progress === 100 ? "emerald" : actionOverdue ? "red" : "indigo"}
                          />
                        </div>
                        <span className="w-10 text-right text-xs font-semibold tabular-nums text-slate-500">
                          {action.progress}%
                        </span>
                      </div>

                      {canManageActions ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <form action={updateActionStatus} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={action.id} />
                            <input type="hidden" name="returnTo" value={`/risks/${risk.id}`} />
                            <select
                              name="status"
                              defaultValue={action.status}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                              aria-label="Statut de l'action"
                            >
                              {ACTION_STATUSES.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                            <button type="submit" className="btn-secondary btn-sm">
                              Statut
                            </button>
                          </form>
                          <form action={updateActionProgress} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={action.id} />
                            <input type="hidden" name="returnTo" value={`/risks/${risk.id}`} />
                            <input
                              type="number"
                              name="progress"
                              min={0}
                              max={100}
                              defaultValue={action.progress}
                              className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                              aria-label="Avancement de l'action"
                            />
                            <button type="submit" className="btn-secondary btn-sm">
                              Avancement
                            </button>
                          </form>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            {canManageActions ? (
              <div className="border-t border-slate-100 p-5" id="nouvelle-action">
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                    + Ajouter une action
                  </summary>
                  <div className="mt-4">
                    <ActionForm
                      users={users}
                      risks={[{ id: risk.id, reference: risk.reference, title: risk.title }]}
                      requirements={requirementOptions}
                      defaultRiskId={risk.id}
                      returnTo={`/risks/${risk.id}`}
                    />
                  </div>
                </details>
              </div>
            ) : null}
          </section>

          <section className="card">
            <div className="card-header flex items-center justify-between">
              <div>
                <h2 className="section-title">Contrôles existants</h2>
                <p className="muted mt-0.5">Mesures de maîtrise déjà identifiées</p>
              </div>
              <Badge className="bg-slate-100 text-slate-600 ring-slate-200">{risk.controls.length}</Badge>
            </div>

            {risk.controls.length === 0 ? (
              <EmptyState title="Aucun contrôle documenté" description="Ajoutez les mesures de maîtrise existantes." />
            ) : (
              <div className="divide-y divide-slate-100">
                {risk.controls.map((control) => (
                  <div key={control.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{control.name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {control.reference} · {labelOf(CONTROL_TYPES, control.type)}
                      </p>
                      {control.description ? (
                        <p className="mt-1 text-xs text-slate-500">{control.description}</p>
                      ) : null}
                    </div>
                    <Badge className={CONTROL_STATUS_BADGE[control.status]}>
                      {labelOf(CONTROL_STATUSES, control.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            {canUpdateRisk ? (
              <div className="border-t border-slate-100 p-5">
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                    + Ajouter un contrôle
                  </summary>
                  <div className="mt-4">
                    <ControlForm riskId={risk.id} />
                  </div>
                </details>
              </div>
            ) : null}
          </section>

          {canUpdateRisk ? (
            <details className="card">
              <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-700">
                Modifier les informations du risque
              </summary>
              <div className="border-t border-slate-100 p-5">
                <RiskForm
                  risk={{
                    id: risk.id,
                    title: risk.title,
                    description: risk.description,
                    category: risk.category,
                    probability: risk.probability,
                    impact: risk.impact,
                    status: risk.status,
                    treatment: risk.treatment,
                    ownerId: risk.ownerId,
                    dueDate: toDateInput(risk.dueDate),
                  }}
                  owners={users}
                />
              </div>
            </details>
          ) : null}
        </div>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="section-title">Évaluation</h2>
            <p className="muted mt-0.5">Criticité intrinsèque du risque</p>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Probabilité</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{risk.probability}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Impact</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{risk.impact}</p>
              </div>
              <div className="rounded-lg bg-slate-900 p-3 text-white">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Score</p>
                <p className="mt-1 text-2xl font-bold">{risk.score}</p>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Niveau de criticité</span>
                <Badge className={RISK_LEVEL_BADGE[risk.level]}>{labelOf(RISK_LEVELS, risk.level)}</Badge>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${
                    risk.level === "CRITIQUE"
                      ? "bg-red-500"
                      : risk.level === "ELEVE"
                        ? "bg-orange-400"
                        : risk.level === "MODERE"
                          ? "bg-amber-300"
                          : "bg-emerald-400"
                  }`}
                  style={{ width: `${(risk.score / 25) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                {risk.probability} × {risk.impact} = {risk.score} sur 25
              </p>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="section-title">Conformité liée</h2>
            <p className="muted mt-0.5">Exigences rattachées à ce risque</p>

            {risk.assessments.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Aucune exigence n&apos;est rattachée à ce risque. Le lien peut être créé depuis une
                évaluation de conformité.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {risk.assessments.map((assessment) => (
                  <Link
                    key={assessment.id}
                    href={`/compliance/${assessment.requirement.framework.id}`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        {assessment.requirement.framework.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {assessment.requirement.reference} · {assessment.requirement.title}
                      </p>
                    </div>
                    <Badge className={COMPLIANCE_BADGE[assessment.status]}>
                      {labelOf(COMPLIANCE_STATUSES, assessment.status)}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="section-title">Historique du risque</h2>
                <p className="muted mt-0.5">Dernières opérations tracées</p>
              </div>
              <Link href="/audit" className="text-xs font-semibold text-indigo-600 hover:underline">
                Journal
              </Link>
            </div>

            {auditLogs.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">Aucune opération enregistrée pour ce risque.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {auditLogs.map((entry) => (
                  <li key={entry.id} className="border-l-2 border-slate-200 pl-3">
                    <div className="flex items-center gap-2">
                      <Badge className={AUDIT_ACTION_BADGE[entry.action] ?? "bg-slate-100 text-slate-600 ring-slate-200"}>
                        {labelOf(AUDIT_ACTIONS, entry.action)}
                      </Badge>
                      <span className="text-[11px] text-slate-400">{formatDateTime(entry.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{entry.summary}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">Par {entry.actorName}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {canDeleteRisk ? (
            <section className="card border-red-100 p-5">
              <h2 className="text-sm font-semibold text-red-700">Zone sensible</h2>
              <p className="mt-1 text-xs text-slate-500">
                La suppression retire définitivement le risque, ses liens de conformité et dissocie
                ses actions et contrôles.
              </p>
              <div className="mt-3">
                <DeleteRiskButton id={risk.id} />
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm text-slate-700">{children}</dd>
    </div>
  );
}
