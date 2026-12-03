import Link from "next/link";

import { getRolePermissions } from "@/lib/access";
import { getActiveEntity, requireUser } from "@/lib/auth";
import {
  ACTION_STATUS_BADGE,
  ACTION_STATUSES,
  labelOf,
  RISK_LEVELS,
  RISK_LEVEL_BADGE,
  RISK_LEVEL_DOT,
  RISK_STATUSES,
} from "@/lib/constants";
import { PERMISSIONS, type Permission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatDate, isOverdue, percent } from "@/lib/utils";

import { RiskMatrix } from "@/components/RiskMatrix";
import { Badge, EmptyState, PageHeader, ProgressBar, StatCard } from "@/components/ui";

function complianceRate(assessments: Array<{ status: string; score: number }>): number {
  const applicable = assessments.filter(
    (assessment) => assessment.status !== "NON_EVALUE" && assessment.status !== "NON_APPLICABLE",
  );
  if (applicable.length === 0) return 0;
  return Math.round(applicable.reduce((sum, assessment) => sum + assessment.score, 0) / applicable.length);
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ refus?: string; entite?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const [permissions, entity] = await Promise.all([
    getRolePermissions(user.role),
    getActiveEntity(user),
  ]);
  const entityId = entity?.id ?? "";
  const can = (permission: Permission) => permissions.has(permission);

  const [risks, actions, frameworks] = await Promise.all([
    prisma.risk.findMany({
      where: { entityId },
      include: { owner: true },
      orderBy: { score: "desc" },
    }),
    prisma.action.findMany({
      where: { entityId },
      include: { owner: true, risk: { select: { id: true, reference: true, title: true } } },
      orderBy: [{ dueDate: "asc" }],
    }),
    prisma.framework.findMany({
      include: {
        requirements: {
          include: { assessments: { where: { entityId } } },
          orderBy: { reference: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const openRisks = risks.filter((risk) => risk.status !== "CLOS");
  const criticalRisks = openRisks.filter(
    (risk) => risk.level === "CRITIQUE" || risk.level === "ELEVE",
  );
  const overdueActions = actions.filter((action) => isOverdue(action.dueDate, action.status));
  const inProgressActions = actions.filter((action) => action.status === "EN_COURS");
  const finishedActions = actions.filter((action) => action.status === "TERMINEE");

  const allAssessments = frameworks.flatMap((framework) =>
    framework.requirements.flatMap((requirement) => requirement.assessments),
  );
  const globalRate = complianceRate(allAssessments);
  const nonConformities = allAssessments.filter(
    (assessment) => assessment.status === "NON_CONFORME",
  ).length;

  const topRisks = openRisks.slice(0, 5);
  const priorityActions = actions
    .filter((action) => action.status !== "TERMINEE" && action.status !== "ANNULEE")
    .slice(0, 5);

  const levelCounts = RISK_LEVELS.map((level) => ({
    ...level,
    count: openRisks.filter((risk) => risk.level === level.value).length,
  }));
  const maxLevelCount = Math.max(1, ...levelCounts.map((level) => level.count));

  const today = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div>
      <PageHeader
        title={`Bonjour, ${user.name.split(" ")[0]}`}
        subtitle={`${today.charAt(0).toUpperCase()}${today.slice(1)} — vue consolidée de ${entity?.name ?? "votre organisation"}.`}
      >
        {can(PERMISSIONS.RISK_CREATE) ? (
          <Link href="/risks/new" className="btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            Nouveau risque
          </Link>
        ) : null}
        {can(PERMISSIONS.ACTION_VIEW) ? (
          <Link href="/actions" className="btn-secondary">
            Voir les actions
          </Link>
        ) : null}
      </PageHeader>

      {params.refus ? (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Vous n&apos;avez pas les droits nécessaires pour accéder à cette page. Contactez un administrateur.
        </div>
      ) : null}
      {params.entite ? (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Aucune entité active n&apos;est disponible. Un administrateur doit créer ou réactiver une entité.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Risques actifs"
          value={openRisks.length}
          hint={`${risks.length} risques au registre`}
          accent="indigo"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            </svg>
          }
        />
        <StatCard
          label="Risques critiques / élevés"
          value={criticalRisks.length}
          hint={`${percent(criticalRisks.length, Math.max(1, openRisks.length))} % des risques actifs`}
          accent="red"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l9 16H3l9-16Zm0 6v4m0 3h.01" />
            </svg>
          }
        />
        <StatCard
          label="Taux de conformité"
          value={`${globalRate} %`}
          hint={`${nonConformities} non-conformité(s) relevée(s)`}
          accent="emerald"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.5 11 15l4.5-5M12 3l7 3v5.5c0 4.4-2.8 8.2-7 9.5-4.2-1.3-7-5.1-7-9.5V6l7-3Z" />
            </svg>
          }
        />
        <StatCard
          label="Actions en retard"
          value={overdueActions.length}
          hint={`${inProgressActions.length} en cours · ${finishedActions.length} terminées`}
          accent="amber"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" d="M12 7v5l3 2" />
            </svg>
          }
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="section-title">Matrice des risques</h2>
              <p className="muted mt-0.5">Risques ouverts par probabilité et impact</p>
            </div>
            <Link href="/risks" className="text-xs font-semibold text-indigo-600 hover:underline">
              Registre
            </Link>
          </div>
          <RiskMatrix risks={openRisks} />
        </section>

        <section className="card lg:col-span-2">
          <div className="card-header flex items-center justify-between">
            <div>
              <h2 className="section-title">Risques prioritaires</h2>
              <p className="muted mt-0.5">Les 5 risques ouverts les plus critiques</p>
            </div>
            <Link href="/risks" className="text-xs font-semibold text-indigo-600 hover:underline">
              Tout voir
            </Link>
          </div>
          {topRisks.length === 0 ? (
            <EmptyState title="Aucun risque ouvert" description="Ajoutez un premier risque au registre." />
          ) : (
            <div className="divide-y divide-slate-100">
              {topRisks.map((risk) => (
                <Link
                  key={risk.id}
                  href={`/risks/${risk.id}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50/70"
                >
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${RISK_LEVEL_DOT[risk.level]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{risk.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {risk.reference} · {risk.owner?.name ?? "Non assigné"} ·{" "}
                      {labelOf(RISK_STATUSES, risk.status)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden text-xs text-slate-400 sm:block">
                      P{risk.probability} × I{risk.impact}
                    </span>
                    <span className="text-sm font-bold tabular-nums text-slate-700">{risk.score}</span>
                    <Badge className={RISK_LEVEL_BADGE[risk.level]}>{labelOf(RISK_LEVELS, risk.level)}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="card-header flex items-center justify-between">
            <div>
              <h2 className="section-title">Actions à suivre</h2>
              <p className="muted mt-0.5">Échéances les plus proches et actions en retard</p>
            </div>
            <Link href="/actions" className="text-xs font-semibold text-indigo-600 hover:underline">
              Toutes les actions
            </Link>
          </div>
          {priorityActions.length === 0 ? (
            <EmptyState
              title="Aucune action ouverte"
              description="Créez un plan d'action depuis un risque ou depuis la page Actions."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {priorityActions.map((action) => {
                const overdue = isOverdue(action.dueDate, action.status);
                return (
                  <div key={action.id} className="flex items-start gap-3 px-5 py-3.5">
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                        overdue ? "bg-red-500" : action.status === "EN_COURS" ? "bg-blue-500" : "bg-slate-300"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{action.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {action.risk ? `${action.risk.reference} · ` : ""}
                        {action.owner?.name ?? "Non assigné"}
                        {overdue ? " · En retard" : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge className={ACTION_STATUS_BADGE[action.status]}>
                        {labelOf(ACTION_STATUSES, action.status)}
                      </Badge>
                      <span className={`text-xs ${overdue ? "font-semibold text-red-600" : "text-slate-400"}`}>
                        {formatDate(action.dueDate)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="section-title">Répartition par niveau</h2>
            <p className="muted mt-0.5">Risques ouverts</p>
            <div className="mt-4 space-y-3">
              {levelCounts.map((level) => (
                <div key={level.value}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">{level.label}</span>
                    <span className="font-semibold text-slate-800">{level.count}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        level.value === "CRITIQUE"
                          ? "bg-red-500"
                          : level.value === "ELEVE"
                            ? "bg-orange-400"
                            : level.value === "MODERE"
                              ? "bg-amber-300"
                              : "bg-emerald-400"
                      }`}
                      style={{ width: `${percent(level.count, maxLevelCount)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="section-title">Conformité</h2>
                <p className="muted mt-0.5">Par référentiel</p>
              </div>
              <Link href="/compliance" className="text-xs font-semibold text-indigo-600 hover:underline">
                Détail
              </Link>
            </div>
            <div className="mt-4 space-y-4">
              {frameworks.map((framework) => {
                const assessments = framework.requirements.flatMap(
                  (requirement) => requirement.assessments,
                );
                const rate = complianceRate(assessments);
                const conformes = assessments.filter(
                  (assessment) => assessment.status === "CONFORME",
                ).length;
                const gaps = assessments.filter(
                  (assessment) => assessment.status === "NON_CONFORME",
                ).length;
                return (
                  <div key={framework.id}>
                    <div className="flex items-center justify-between text-xs">
                      <Link href={`/compliance/${framework.id}`} className="font-semibold text-slate-700 hover:underline">
                        {framework.name}
                      </Link>
                      <span className="font-bold text-slate-900">{rate} %</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar
                        value={rate}
                        tone={rate >= 75 ? "emerald" : rate >= 50 ? "amber" : "red"}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {conformes} conformes · {gaps} écarts · {framework.requirements.length} exigences
                    </p>
                  </div>
                );
              })}
              {frameworks.length === 0 ? (
                <p className="text-sm text-slate-500">Aucun référentiel disponible.</p>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <p className="mt-8 text-center text-[11px] text-slate-400">
        Dernière mise à jour : {formatDate(new Date())} · GRC Pilot MVP · Données fictives
      </p>
    </div>
  );
}
