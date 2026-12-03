import type { Prisma } from "@prisma/client";
import Link from "next/link";

import {
  AUDIT_ACTION_BADGE,
  AUDIT_ACTIONS,
  AUDIT_TARGETS,
  labelOf,
} from "@/lib/constants";
import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

import { Badge, EmptyState, PageHeader } from "@/components/ui";

type AuditSearchParams = {
  q?: string;
  action?: string;
  target?: string;
};

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<AuditSearchParams>;
}) {
  const params = await searchParams;
  const { entity } = await requireEntityContext(PERMISSIONS.AUDIT_VIEW);
  const q = (params.q ?? "").trim();
  const action = AUDIT_ACTIONS.some((option) => option.value === params.action) ? params.action : undefined;
  const target = AUDIT_TARGETS.some((option) => option.value === params.target) ? params.target : undefined;

  const where: Prisma.AuditLogWhereInput = {
    OR: [{ entityId: entity.id }, { entityId: null }],
  };
  if (action) where.action = action;
  if (target) where.targetType = target;
  if (q) {
    where.AND = [
      {
        OR: [
          { summary: { contains: q } },
          { actorName: { contains: q } },
          { targetId: { contains: q } },
        ],
      },
    ];
  }

  const logs = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 250,
  });

  const filtered = Boolean(q || action || target);

  return (
    <div>
      <PageHeader
        title="Journal d'audit"
        subtitle={`Traçabilité des opérations réalisées sur ${entity.name} et au niveau transverse.`}
      >
        <Link href="/audit" className="btn-secondary">
          Réinitialiser
        </Link>
      </PageHeader>

      <div className="card mb-6 p-4">
        <form method="GET" className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]">
          <div>
            <label htmlFor="q" className="sr-only">
              Rechercher
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              className="input"
              placeholder="Rechercher un acteur, une opération, un identifiant…"
            />
          </div>
          <select name="action" defaultValue={action ?? ""} className="input" aria-label="Filtrer par action">
            <option value="">Toutes les actions</option>
            {AUDIT_ACTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select name="target" defaultValue={target ?? ""} className="input" aria-label="Filtrer par objet">
            <option value="">Tous les objets</option>
            {AUDIT_TARGETS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-secondary">
            Filtrer
          </button>
        </form>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span>
          <strong className="font-semibold text-slate-700">{logs.length}</strong> entrée(s)
          {filtered ? " correspondant aux filtres" : " affichée(s)"}
        </span>
        <span className="text-slate-300">·</span>
        <span>Les 250 opérations les plus récentes sont conservées.</span>
      </div>

      <div className="card overflow-hidden">
        {logs.length === 0 ? (
          <EmptyState
            title="Aucune opération enregistrée"
            description={
              filtered
                ? "Aucune entrée ne correspond à ces critères. Réinitialisez les filtres pour voir tout l'historique."
                : "Les créations, modifications, imports et évaluations apparaîtront ici."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[1000px]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Action</th>
                  <th>Objet</th>
                  <th>Acteur</th>
                  <th>Description</th>
                  <th>Identifiant</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(log.createdAt)}</td>
                    <td>
                      <Badge className={AUDIT_ACTION_BADGE[log.action] ?? "bg-slate-100 text-slate-600 ring-slate-200"}>
                        {labelOf(AUDIT_ACTIONS, log.action)}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-600">
                      {labelOf(AUDIT_TARGETS, log.targetType)}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-600">{log.actorName}</td>
                    <td className="max-w-[380px] text-sm text-slate-700">{log.summary}</td>
                    <td className="max-w-[180px] truncate font-mono text-[10px] text-slate-400" title={log.targetId ?? undefined}>
                      {log.targetId ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
