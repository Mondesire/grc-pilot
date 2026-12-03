import Link from "next/link";

import { switchEntityAction, updateEntity } from "@/app/actions/entities";
import { EntityForm } from "@/components/EntityForm";
import { Badge, PageHeader } from "@/components/ui";
import { getActiveEntity } from "@/lib/auth";
import { requirePermission } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

export default async function EntitiesPage() {
  const user = await requirePermission(PERMISSIONS.ENTITY_MANAGE);
  const [entities, activeEntity] = await Promise.all([
    prisma.entity.findMany({
      include: { _count: { select: { users: true, risks: true, actions: true } } },
      orderBy: [{ active: "desc" }, { name: "asc" }],
    }),
    getActiveEntity(user),
  ]);

  return (
    <div>
      <PageHeader
        title="Entités"
        subtitle="Gérez les périmètres organisationnels et basculez d'une entité à l'autre. Les données sont isolées par entité."
      >
        <Link href="#new-entity" className="btn-primary">
          Nouvelle entité
        </Link>
      </PageHeader>

      <details id="new-entity" className="card mb-6">
        <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-700">
          + Créer une nouvelle entité
        </summary>
        <div className="border-t border-slate-100 p-5">
          <EntityForm />
        </div>
      </details>

      <div className="grid gap-4 lg:grid-cols-2">
        {entities.map((entity) => (
          <section key={entity.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{entity.name}</h2>
                  <Badge className="bg-slate-100 text-slate-600 ring-slate-200">{entity.code}</Badge>
                  {entity.active ? (
                    <Badge className="bg-emerald-100 text-emerald-700 ring-emerald-200">Active</Badge>
                  ) : (
                    <Badge className="bg-slate-100 text-slate-500 ring-slate-200">Inactive</Badge>
                  )}
                  {activeEntity?.id === entity.id ? (
                    <Badge className="bg-indigo-100 text-indigo-700 ring-indigo-200">Entité courante</Badge>
                  ) : null}
                </div>
                <p className="mt-1 max-w-xl text-sm text-slate-500">
                  {entity.description ?? "Aucune description."}
                </p>
              </div>
              {entity.active && activeEntity?.id !== entity.id ? (
                <form action={switchEntityAction}>
                  <input type="hidden" name="entityId" value={entity.id} />
                  <button type="submit" className="btn-secondary btn-sm">
                    Activer
                  </button>
                </form>
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-lg font-bold text-slate-900">{entity._count.users}</p>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Utilisateurs</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-lg font-bold text-slate-900">{entity._count.risks}</p>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Risques</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <p className="text-lg font-bold text-slate-900">{entity._count.actions}</p>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Actions</p>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-slate-400">Créée le {formatDateTime(entity.createdAt)}</p>

            <details className="mt-4 border-t border-slate-100 pt-3">
              <summary className="cursor-pointer text-xs font-semibold text-indigo-600 hover:text-indigo-800">
                Modifier cette entité
              </summary>
              <form action={updateEntity} className="mt-3 space-y-3">
                <input type="hidden" name="id" value={entity.id} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`entity-name-${entity.id}`} className="label">
                      Nom
                    </label>
                    <input
                      id={`entity-name-${entity.id}`}
                      name="name"
                      defaultValue={entity.name}
                      required
                      className="input"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-sm text-slate-600">
                      <input type="checkbox" name="active" defaultChecked={entity.active} className="h-4 w-4 rounded border-slate-300" />
                      Entité active
                    </label>
                  </div>
                </div>
                <div>
                  <label htmlFor={`entity-description-${entity.id}`} className="label">
                    Description
                  </label>
                  <textarea
                    id={`entity-description-${entity.id}`}
                    name="description"
                    rows={2}
                    defaultValue={entity.description ?? ""}
                    className="input"
                  />
                </div>
                <button type="submit" className="btn-secondary btn-sm">
                  Enregistrer
                </button>
              </form>
            </details>
          </section>
        ))}
      </div>
    </div>
  );
}
