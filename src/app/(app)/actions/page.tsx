import Link from "next/link";

import { updateActionStatus } from "@/app/actions/actions";
import { ActionForm } from "@/components/ActionForm";
import { Badge, EmptyState, PageHeader, ProgressBar, StatCard } from "@/components/ui";
import {
  ACTION_PRIORITIES,
  ACTION_STATUS_BADGE,
  ACTION_STATUSES,
  ACTION_TYPES,
  labelOf,
  PRIORITY_BADGE,
} from "@/lib/constants";
import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatDate, initials, isOverdue } from "@/lib/utils";


export default async function ActionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const { entity, permissions } = await requireEntityContext(PERMISSIONS.ACTION_VIEW);
  const statusFilter = ACTION_STATUSES.some((option) => option.value === params.status)
    ? params.status
    : undefined;

  const [actions, users, risks, frameworks] = await Promise.all([
    prisma.action.findMany({
      where: { entityId: entity.id },
      include: {
        owner: true,
        risk: { select: { id: true, reference: true, title: true } },
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.user.findMany({
      where: { active: true, OR: [{ entityId: entity.id }, { entityId: null }] },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.risk.findMany({
      where: { entityId: entity.id },
      select: { id: true, reference: true, title: true },
      orderBy: { score: "desc" },
    }),
    prisma.framework.findMany({
      include: { requirements: { orderBy: { reference: "asc" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const requirementOptions = frameworks.flatMap((framework) =>
    framework.requirements.map((requirement) => ({
      id: requirement.id,
      label: `${framework.name} — ${requirement.reference} · ${requirement.title}`,
    })),
  );

  const filteredActions = statusFilter
    ? actions.filter((action) => action.status === statusFilter)
    : actions;

  const openCount = actions.filter((action) => action.status === "A_FAIRE").length;
  const inProgressCount = actions.filter((action) => action.status === "EN_COURS").length;
  const overdueCount = actions.filter((action) => isOverdue(action.dueDate, action.status)).length;
  const completedCount = actions.filter((action) => action.status === "TERMINEE").length;
  const canManage = permissions.has(PERMISSIONS.ACTION_MANAGE);
  const canExport = permissions.has(PERMISSIONS.DATA_EXPORT);

  return (
    <div>
      <PageHeader
        title="Plans d'action"
        subtitle={`Pilotez les actions correctives et préventives de ${entity.name}, leurs responsables et leurs échéances.`}
      >
        {canExport ? (
          <a href="/api/export/actions" className="btn-secondary">
            Exporter PDF
          </a>
        ) : null}
        {canManage ? (
          <Link href="#new-action" className="btn-primary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            Nouvelle action
          </Link>
        ) : null}
      </PageHeader>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="À faire" value={openCount} accent="indigo" hint="Actions non démarrées" />
        <StatCard label="En cours" value={inProgressCount} accent="indigo" hint="Actions en exécution" />
        <StatCard label="En retard" value={overdueCount} accent="red" hint="Échéance dépassée" />
        <StatCard label="Terminées" value={completedCount} accent="emerald" hint="Actions clôturées" />
      </section>

      {canManage ? (
        <details id="new-action" className="card mt-6">
          <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-700">
            + Créer une nouvelle action
          </summary>
          <div className="border-t border-slate-100 p-5">
            <ActionForm
              users={users}
              risks={risks}
              requirements={requirementOptions}
              returnTo="/actions"
            />
          </div>
        </details>
      ) : null}

      <div className="card mt-6 overflow-hidden">
        <div className="card-header flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="section-title">Toutes les actions</h2>
            <p className="muted mt-0.5">
              {filteredActions.length} action(s){statusFilter ? " filtrée(s)" : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Link
              href="/actions"
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                !statusFilter
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Toutes ({actions.length})
            </Link>
            {ACTION_STATUSES.map((status) => {
              const count = actions.filter((action) => action.status === status.value).length;
              const active = statusFilter === status.value;
              return (
                <Link
                  key={status.value}
                  href={`/actions?status=${status.value}`}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {status.label} ({count})
                </Link>
              );
            })}
          </div>
        </div>

        {filteredActions.length === 0 ? (
          <EmptyState
            title="Aucune action"
            description="Créez une action corrective ou préventive pour traiter vos risques et écarts de conformité."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[1100px]">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Action</th>
                  <th>Priorité</th>
                  <th>Statut</th>
                  <th>Responsable</th>
                  <th>Échéance</th>
                  <th>Avancement</th>
                  {canManage ? <th>Mise à jour</th> : null}
                </tr>
              </thead>
              <tbody>
                {filteredActions.map((action) => {
                  const overdue = isOverdue(action.dueDate, action.status);
                  return (
                    <tr key={action.id} className={overdue ? "bg-red-50/30" : undefined}>
                      <td className="whitespace-nowrap font-mono text-xs text-slate-500">
                        {action.reference}
                      </td>
                      <td>
                        <p className="font-semibold text-slate-800">{action.title}</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {labelOf(ACTION_TYPES, action.type)}
                          {action.risk ? (
                            <>
                              {" · "}
                              <Link href={`/risks/${action.risk.id}`} className="text-indigo-600 hover:underline">
                                {action.risk.reference}
                              </Link>
                            </>
                          ) : null}
                        </p>
                      </td>
                      <td>
                        <Badge className={PRIORITY_BADGE[action.priority]}>
                          {labelOf(ACTION_PRIORITIES, action.priority)}
                        </Badge>
                      </td>
                      <td>
                        <Badge className={ACTION_STATUS_BADGE[action.status]}>
                          {labelOf(ACTION_STATUSES, action.status)}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                            {action.owner ? initials(action.owner.name) : "—"}
                          </span>
                          <span className="whitespace-nowrap text-xs text-slate-600">
                            {action.owner?.name ?? "Non assigné"}
                          </span>
                        </div>
                      </td>
                      <td
                        className={`whitespace-nowrap text-xs ${
                          overdue ? "font-semibold text-red-600" : "text-slate-500"
                        }`}
                      >
                        {formatDate(action.dueDate)}
                        {overdue ? " · retard" : ""}
                      </td>
                      <td>
                        <div className="flex w-36 items-center gap-2">
                          <div className="flex-1">
                            <ProgressBar
                              value={action.progress}
                              tone={action.progress === 100 ? "emerald" : overdue ? "red" : "indigo"}
                            />
                          </div>
                          <span className="w-8 text-right text-xs font-semibold tabular-nums text-slate-500">
                            {action.progress}%
                          </span>
                        </div>
                      </td>
                      {canManage ? (
                        <td>
                          <form action={updateActionStatus} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={action.id} />
                            <input type="hidden" name="returnTo" value="/actions" />
                            <select
                              name="status"
                              defaultValue={action.status}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                              aria-label="Changer le statut"
                            >
                              {ACTION_STATUSES.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                            <button type="submit" className="btn-secondary btn-sm">
                              OK
                            </button>
                          </form>
                        </td>
                      ) : null}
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
