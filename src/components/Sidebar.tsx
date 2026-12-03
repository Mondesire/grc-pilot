"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { logoutAction } from "@/app/actions/auth";
import { switchEntityAction } from "@/app/actions/entities";
import type { ActiveEntity, SessionUser } from "@/lib/auth";
import { APP_NAME, APP_SUBTITLE, labelOf, ROLES } from "@/lib/constants";
import { PERMISSIONS } from "@/lib/permissions";
import { cn, initials } from "@/lib/utils";

type EntityOption = Pick<ActiveEntity, "id" | "code" | "name">;

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  permission?: string;
  badge?: number;
};

const icons = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z" />
    </svg>
  ),
  risks: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    </svg>
  ),
  compliance: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.5 11 15l4.5-5M12 3l7 3v5.5c0 4.4-2.8 8.2-7 9.5-4.2-1.3-7-5.1-7-9.5V6l7-3Z" />
    </svg>
  ),
  actions: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m9 5 10 7-10 7V5Z" />
    </svg>
  ),
  notifications: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0" />
    </svg>
  ),
  audit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm1 5h6M9 12h6M9 16h4" />
    </svg>
  ),
  entities: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 20V9l8-5 8 5v11M9 20v-6h6v6M9 10h.01M15 10h.01" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8-3.5a7.7 7.7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a8 8 0 0 0-2-1.2L15.1 3h-4l-.4 2.6a8 8 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7.7 7.7 0 0 0 4 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a8 8 0 0 0 2 1.2l.4 2.6h4l.4-2.6a8 8 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />
    </svg>
  ),
};

export function Sidebar({
  user,
  entity,
  entities,
  permissions,
  notificationCount,
}: {
  user: SessionUser;
  entity: ActiveEntity | null;
  entities: EntityOption[];
  permissions: string[];
  notificationCount: number;
}) {
  const pathname = usePathname();
  const can = (permission: string) => permissions.includes(permission);
  const canSwitchEntity = can(PERMISSIONS.ENTITY_MANAGE);

  const nav: NavItem[] = [
    { href: "/", label: "Tableau de bord", icon: icons.dashboard },
    { href: "/risks", label: "Registre des risques", icon: icons.risks, permission: PERMISSIONS.RISK_VIEW },
    { href: "/compliance", label: "Conformité", icon: icons.compliance, permission: PERMISSIONS.COMPLIANCE_VIEW },
    { href: "/actions", label: "Plans d'action", icon: icons.actions, permission: PERMISSIONS.ACTION_VIEW },
    {
      href: "/notifications",
      label: "Échéances",
      icon: icons.notifications,
      badge: notificationCount,
    },
    { href: "/audit", label: "Journal d'audit", icon: icons.audit, permission: PERMISSIONS.AUDIT_VIEW },
    { href: "/entities", label: "Entités", icon: icons.entities, permission: PERMISSIONS.ENTITY_MANAGE },
  ];

  if (can(PERMISSIONS.USER_MANAGE) || can(PERMISSIONS.PERMISSION_MANAGE)) {
    nav.push({ href: "/settings", label: "Paramètres", icon: icons.settings });
  }

  const visibleNav = nav.filter((item) => !item.permission || can(item.permission));

  return (
    <aside className="border-b border-slate-800 bg-slate-900 text-slate-300 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-3 px-5 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-900/30">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5.5c0 4.4-2.8 8.2-7 9.5-4.2-1.3-7-5.1-7-9.5V6l7-3Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">{APP_NAME}</p>
          <p className="truncate text-[11px] text-slate-400">{APP_SUBTITLE}</p>
        </div>
      </div>

      <div className="px-3 pb-2">
        {entity ? (
          canSwitchEntity && entities.length > 1 ? (
            <form action={switchEntityAction}>
              <label htmlFor="active-entity" className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Entité active
              </label>
              <select
                id="active-entity"
                name="entityId"
                defaultValue={entity.id}
                onChange={(event) => event.currentTarget.form?.requestSubmit()}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-white outline-none transition focus:border-indigo-400"
              >
                {entities.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.code} — {option.name}
                  </option>
                ))}
              </select>
              <noscript>
                <button type="submit" className="mt-2 w-full rounded-lg bg-slate-800 px-2 py-1.5 text-xs text-white">
                  Changer d&apos;entité
                </button>
              </noscript>
            </form>
          ) : (
            <div className="rounded-lg border border-slate-800 bg-slate-800/60 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Entité active</p>
              <p className="mt-0.5 truncate text-xs font-medium text-slate-200">{entity.name}</p>
            </div>
          )
        ) : (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
            Aucune entité active
          </div>
        )}
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-2 lg:flex-col lg:overflow-visible lg:px-3">
        {visibleNav.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-indigo-500/15 text-white ring-1 ring-inset ring-indigo-400/30"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white",
              )}
            >
              {item.icon}
              <span className="whitespace-nowrap">{item.label}</span>
              {item.badge ? (
                <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-800 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-700 text-xs font-bold text-white">
            {initials(user.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{user.name}</p>
            <p className="truncate text-[10px] text-slate-400">{labelOf(ROLES, user.role)}</p>
          </div>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            title="Se déconnecter"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17l5-5-5-5M20 12H9M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6" />
            </svg>
            <span className="sr-only">Se déconnecter</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
