import Link from "next/link";
import { redirect } from "next/navigation";
import { Fragment } from "react";

import { savePermissions } from "@/app/actions/permissions";
import { updateUser } from "@/app/actions/users";
import { UserForm } from "@/components/UserForm";
import { Badge, PageHeader } from "@/components/ui";
import { getRolePermissions } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { ROLES, ROLE_BADGE, labelOf } from "@/lib/constants";
import { ALL_PERMISSIONS, PERMISSION_GROUPS, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { initials } from "@/lib/utils";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; erreur?: string }>;
}) {
  const params = await searchParams;
  const actor = await requireUser();
  const actorPermissions = await getRolePermissions(actor.role);
  const canManageUsers = actorPermissions.has(PERMISSIONS.USER_MANAGE);
  const canManagePermissions = actorPermissions.has(PERMISSIONS.PERMISSION_MANAGE);

  if (!canManageUsers && !canManagePermissions) redirect("/?refus=1");

  const [users, entities, rolePermissionSets] = await Promise.all([
    canManageUsers
      ? prisma.user.findMany({
          include: { entity: { select: { name: true } } },
          orderBy: [{ active: "desc" }, { name: "asc" }],
        })
      : Promise.resolve([]),
    canManageUsers
      ? prisma.entity.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } })
      : Promise.resolve([]),
    canManagePermissions
      ? Promise.all(ROLES.map((role) => getRolePermissions(role.value)))
      : Promise.resolve([]),
  ]);

  return (
    <div>
      <PageHeader
        title="Paramètres"
        subtitle="Gérez les utilisateurs, leurs rattachements et la matrice des permissions par rôle."
      >
        <Link href="/entities" className="btn-secondary">
          Gérer les entités
        </Link>
      </PageHeader>

      {params.saved ? (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Les modifications ont bien été enregistrées.
        </div>
      ) : null}
      {params.erreur === "self" ? (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Vous ne pouvez pas retirer vos propres droits d&apos;administration ni désactiver votre compte.
        </div>
      ) : null}
      {params.erreur === "lastadmin" ? (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Le dernier administrateur actif ne peut pas être rétrogradé ou désactivé.
        </div>
      ) : null}

      {canManageUsers ? (
        <>
          <details className="card mb-6">
            <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-700">
              + Créer un utilisateur
            </summary>
            <div className="border-t border-slate-100 p-5">
              <UserForm entities={entities} />
            </div>
          </details>

          <section className="card mb-6 overflow-hidden">
            <div className="card-header">
              <h2 className="section-title">Utilisateurs</h2>
              <p className="muted mt-0.5">{users.length} compte(s) · rôles et rattachements</p>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[980px]">
                <thead>
                  <tr>
                    <th>Utilisateur</th>
                    <th>Email</th>
                    <th>Rôle</th>
                    <th>Entité</th>
                    <th>Actif</th>
                    <th className="text-right">Enregistrer</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">
                            {initials(user.name)}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-800">
                              {user.name}
                              {user.id === actor.id ? (
                                <span className="ml-2 text-[10px] font-semibold uppercase text-indigo-500">Vous</span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              <Badge className={ROLE_BADGE[user.role] ?? "bg-slate-100 text-slate-600 ring-slate-200"}>
                                {labelOf(ROLES, user.role)}
                              </Badge>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">{user.email}</td>
                      <td>
                        <form action={updateUser} id={`user-form-${user.id}`} className="contents">
                          <input type="hidden" name="id" value={user.id} />
                          <select name="role" defaultValue={user.role} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
                            {ROLES.map((role) => (
                              <option key={role.value} value={role.value}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                        </form>
                      </td>
                      <td>
                        <select
                          form={`user-form-${user.id}`}
                          name="entityId"
                          defaultValue={user.entityId ?? ""}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="">Aucune</option>
                          {entities.map((entity) => (
                            <option key={entity.id} value={entity.id}>
                              {entity.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <label className="flex items-center gap-2 text-xs text-slate-600">
                          <input
                            form={`user-form-${user.id}`}
                            type="checkbox"
                            name="active"
                            defaultChecked={user.active}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                          Actif
                        </label>
                      </td>
                      <td className="text-right">
                        <button form={`user-form-${user.id}`} type="submit" className="btn-secondary btn-sm">
                          Enregistrer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      {canManagePermissions ? (
        <form action={savePermissions} className="card overflow-hidden">
          <div className="card-header">
            <h2 className="section-title">Permissions par rôle</h2>
            <p className="muted mt-0.5">
              Cochez les droits accordés. Les actions sensibles sont contrôlées côté serveur, pas seulement dans l&apos;interface.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="table-base min-w-[820px]">
              <thead>
                <tr>
                  <th>Permission</th>
                  {ROLES.map((role) => (
                    <th key={role.value} className="text-center">
                      {role.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_GROUPS.map((group) => (
                  <Fragment key={group.title}>
                    <tr className="bg-slate-50">
                      <td colSpan={ROLES.length + 1}>
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{group.title}</p>
                        {group.description ? <p className="mt-0.5 text-[11px] text-slate-400">{group.description}</p> : null}
                      </td>
                    </tr>
                    {group.permissions.map((permission) => (
                      <tr key={permission.value}>
                        <td>
                          <p className="text-sm font-medium text-slate-700">{permission.label}</p>
                          <p className="font-mono text-[10px] text-slate-400">{permission.value}</p>
                        </td>
                        {ROLES.map((role, index) => (
                          <td key={role.value} className="text-center">
                            <input
                              type="checkbox"
                              name={`perm:${role.value}:${permission.value}`}
                              defaultChecked={rolePermissionSets[index]?.has(permission.value)}
                              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              aria-label={`${permission.label} — ${role.label}`}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
            <p className="text-xs text-slate-400">{ALL_PERMISSIONS.length} permissions configurables.</p>
            <button type="submit" className="btn-primary">
              Enregistrer les permissions
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
