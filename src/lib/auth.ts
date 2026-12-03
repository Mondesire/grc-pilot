import "server-only";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { hasPermission } from "@/lib/access";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "grc_session";
const SESSION_DURATION_DAYS = 7;
export const ENTITY_COOKIE = "grc_entity";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  entityId: string | null;
  entityName: string | null;
};

export type ActiveEntity = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
};

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_DAYS * 86400000);

  await prisma.session.create({ data: { token, userId, expiresAt } });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  store.delete(ENTITY_COOKIE);
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }

  store.delete(SESSION_COOKIE);
  store.delete(ENTITY_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: { include: { entity: true } } },
  });

  if (!session || session.expiresAt.getTime() < Date.now() || !session.user.active) return null;

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
    entityId: session.user.entityId,
    entityName: session.user.entity?.name ?? null,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function getActiveEntity(user: SessionUser): Promise<ActiveEntity | null> {
  const canSwitch =
    user.role === "ADMIN" || (await hasPermission(user.role, PERMISSIONS.ENTITY_MANAGE));
  const store = await cookies();
  const requested = canSwitch ? store.get(ENTITY_COOKIE)?.value : undefined;

  if (requested) {
    const entity = await prisma.entity.findFirst({
      where: { id: requested, active: true },
      select: { id: true, code: true, name: true, description: true, active: true },
    });
    if (entity) return entity;
  }

  if (user.entityId) {
    const entity = await prisma.entity.findFirst({
      where: { id: user.entityId, active: true },
      select: { id: true, code: true, name: true, description: true, active: true },
    });
    if (entity) return entity;
  }

  return prisma.entity.findFirst({
    where: { active: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, code: true, name: true, description: true, active: true },
  });
}
