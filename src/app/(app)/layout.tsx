import { getRolePermissions } from "@/lib/access";
import { getActiveEntity, requireUser } from "@/lib/auth";
import { getNotificationCount } from "@/lib/notifications";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { Sidebar } from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [permissions, entity] = await Promise.all([
    getRolePermissions(user.role),
    getActiveEntity(user),
  ]);

  const canSwitchEntity = permissions.has(PERMISSIONS.ENTITY_MANAGE);
  const [entities, notificationCount] = await Promise.all([
    canSwitchEntity
      ? prisma.entity.findMany({
          where: { active: true },
          select: { id: true, code: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    entity ? getNotificationCount(entity.id) : Promise.resolve(0),
  ]);

  return (
    <div className="min-h-screen">
      <Sidebar
        user={user}
        entity={entity}
        entities={entities}
        permissions={[...permissions]}
        notificationCount={notificationCount}
      />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
