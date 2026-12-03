import Link from "next/link";

import { Badge, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { getActiveEntity, requireUser } from "@/lib/auth";
import { NOTIFICATION_KIND_LABELS } from "@/lib/constants";
import { getNotifications } from "@/lib/notifications";
import { formatDate } from "@/lib/utils";

export default async function NotificationsPage() {
  const user = await requireUser();
  const entity = await getActiveEntity(user);
  const notifications = entity ? await getNotifications(entity.id) : [];
  const overdue = notifications.filter((item) => item.severity === "overdue");
  const soon = notifications.filter((item) => item.severity === "soon");

  return (
    <div>
      <PageHeader
        title="Échéances & alertes"
        subtitle={
          entity
            ? `Actions à traiter et revues à planifier pour ${entity.name}.`
            : "Aucune entité active n'est disponible."
        }
      />

      {!entity ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">Aucune entité active</p>
          <p className="mt-1 text-sm text-slate-500">
            Un administrateur doit créer ou réactiver une entité pour afficher les échéances.
          </p>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            <StatCard label="En retard" value={overdue.length} accent="red" hint="Échéances dépassées ou écarts ouverts" />
            <StatCard label="À venir" value={soon.length} accent="amber" hint="Échéances dans les 14 prochains jours" />
            <StatCard label="Total" value={notifications.length} accent="indigo" hint="Alertes à traiter" />
          </section>

          {notifications.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="Aucune alerte"
                description="Aucune action ni revue de risque n'est en retard ou à échéance dans les 14 prochains jours."
              />
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              <NotificationGroup
                title="À traiter en priorité"
                description="Échéances dépassées et écarts de conformité ouverts"
                items={overdue}
                tone="red"
              />
              <NotificationGroup
                title="Échéances à venir"
                description="Actions et revues à planifier dans les 14 prochains jours"
                items={soon}
                tone="amber"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function NotificationGroup({
  title,
  description,
  items,
  tone,
}: {
  title: string;
  description: string;
  items: Awaited<ReturnType<typeof getNotifications>>;
  tone: "red" | "amber";
}) {
  if (items.length === 0) return null;

  return (
    <section className="card overflow-hidden">
      <div className="card-header">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${tone === "red" ? "bg-red-500" : "bg-amber-400"}`} />
          <h2 className="section-title">{title}</h2>
          <Badge className={tone === "red" ? "bg-red-100 text-red-700 ring-red-200" : "bg-amber-100 text-amber-800 ring-amber-200"}>
            {items.length}
          </Badge>
        </div>
        <p className="muted mt-0.5">{description}</p>
      </div>

      <div className="divide-y divide-slate-100">
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 transition hover:bg-slate-50/70"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800">{item.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Badge className="bg-slate-100 text-slate-600 ring-slate-200">
                {NOTIFICATION_KIND_LABELS[item.kind] ?? item.kind}
              </Badge>
              <span className={`text-xs ${tone === "red" ? "font-semibold text-red-600" : "text-slate-500"}`}>
                {formatDate(item.dueDate)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
