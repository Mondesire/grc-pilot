import type { Prisma } from "@prisma/client";
import Link from "next/link";

import {
  labelOf,
  RISK_CATEGORIES,
  RISK_LEVEL_BADGE,
  RISK_LEVELS,
  RISK_STATUS_BADGE,
  RISK_STATUSES,
} from "@/lib/constants";
import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatDate, initials, isOverdue } from "@/lib/utils";

import { ImportForm } from "@/components/ImportForm";
import { Badge, EmptyState, PageHeader } from "@/components/ui";


type RisksSearchParams = {
  q?: string;
  level?: string;
  status?: string;
};

export default async function RisksPage({
  searchParams,
}: {
  searchParams: Promise<RisksSearchParams>;
}) {
  const params = await searchParams;
  const { entity, permissions } = await requireEntityContext(PERMISSIONS.RISK_VIEW);
  const q = (params.q ?? "").trim();
  const level = RISK_LEVELS.some((option) => option.value === params.level) ? params.level : undefined;
  const status = RISK_STATUSES.some((option) => option.value === params.status)
    ? params.status
    : undefined;

  const where: Prisma.RiskWhereInput = { entityId: entity.id };
  if (q) {
    where.OR = [{ title: { contains: q } }, { reference: { contains: q } }];
  }
  if (level) where.level = level;
  if (status) where.status = status;

  const risks = await prisma.risk.findMany({
    where,
    include: {
      owner: true,
      _count: { select: { actions: true, controls: true } },
    },
    orderBy: [{ score: "desc" }, { reference: "asc" }],
  });

  const filtered = Boolean(q || level || status);
  const canCreate = permissions.has(PERMISSIONS.RISK_CREATE);
  const canImport = permissions.has(PERMISSIONS.DATA_IMPORT);
  const canExport = permissions.has(PERMISSIONS.DATA_EXPORT);

  return (
    <div>
      <PageHeader
        title="Registre des risques"
        subtitle={`${risks.length} risque(s) ${filtered ? "correspondant aux filtres" : "au registre"} · ${entity.name}`}
      >
        {canImport ? (
          <Link href="#import-risks" className="btn-secondary">
            Importer Excel
          </Link>
        ) : null}
        {canExport ? (
          <a href="/api/export/risks" className="btn-secondary">
            Exporter PDF
          </a>
        ) : null}
        {canCreate ? (
          <Link href="/risks/new" className="btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            Nouveau risque
          </Link>
        ) : null}
      </PageHeader>

      {canImport ? (
        <details id="import-risks" className="card mb-6">
          <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-700">
            Importer des risques depuis Excel
          </summary>
          <div className="border-t border-slate-100 p-5">
            <ImportForm />
          </div>
        </details>
      ) : null}

      <div className="card mb-6 p-4">
        <form method="GET" className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_12rem_auto_auto]">
          <div>
            <label htmlFor="q" className="sr-only">
              Rechercher
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              className="input"
              placeholder="Rechercher par intitulé ou référence…"
            />
          </div>
          <select name="level" defaultValue={level ?? ""} className="input" aria-label="Filtrer par niveau">
            <option value="">Tous les niveaux</option>
            {RISK_LEVELS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={status ?? ""} className="input" aria-label="Filtrer par statut">
            <option value="">Tous les statuts</option>
            {RISK_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-secondary">
            Filtrer
          </button>
          <Link href="/risks" className="btn-secondary">
            Réinitialiser
          </Link>
        </form>
      </div>

      <div className="card overflow-hidden">
        {risks.length === 0 ? (
          <EmptyState
            title="Aucun risque trouvé"
            description={
              filtered
                ? "Modifiez vos critères de recherche ou réinitialisez les filtres."
                : "Commencez par identifier un premier risque pour alimenter votre registre."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[1050px]">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Risque</th>
                  <th>Catégorie</th>
                  <th className="text-center">P</th>
                  <th className="text-center">I</th>
                  <th className="text-center">Score</th>
                  <th>Niveau</th>
                  <th>Statut</th>
                  <th>Propriétaire</th>
                  <th>Échéance</th>
                </tr>
              </thead>
              <tbody>
                {risks.map((risk) => {
                  const overdue = isOverdue(risk.dueDate, risk.status === "CLOS" ? "TERMINEE" : risk.status);
                  return (
                    <tr key={risk.id}>
                      <td className="whitespace-nowrap font-mono text-xs text-slate-500">{risk.reference}</td>
                      <td>
                        <Link href={`/risks/${risk.id}`} className="font-semibold text-slate-800 hover:text-indigo-700 hover:underline">
                          {risk.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {risk._count.actions} action(s) · {risk._count.controls} contrôle(s)
                        </p>
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">
                        {labelOf(RISK_CATEGORIES, risk.category)}
                      </td>
                      <td className="text-center tabular-nums text-slate-600">{risk.probability}</td>
                      <td className="text-center tabular-nums text-slate-600">{risk.impact}</td>
                      <td className="text-center">
                        <span className="font-bold tabular-nums text-slate-900">{risk.score}</span>
                        <span className="text-xs text-slate-400">/25</span>
                      </td>
                      <td>
                        <Badge className={RISK_LEVEL_BADGE[risk.level]}>{labelOf(RISK_LEVELS, risk.level)}</Badge>
                      </td>
                      <td>
                        <Badge className={RISK_STATUS_BADGE[risk.status]}>{labelOf(RISK_STATUSES, risk.status)}</Badge>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                            {risk.owner ? initials(risk.owner.name) : "—"}
                          </span>
                          <span className="whitespace-nowrap text-xs text-slate-600">
                            {risk.owner?.name ?? "Non assigné"}
                          </span>
                        </div>
                      </td>
                      <td className={`whitespace-nowrap text-xs ${overdue ? "font-semibold text-red-600" : "text-slate-500"}`}>
                        {formatDate(risk.dueDate)}
                        {overdue ? " · retard" : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
