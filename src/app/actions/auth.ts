"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import { logAudit } from "@/lib/audit";
import { createSession, destroySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type LoginState = { error: string } | null;

export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Veuillez renseigner votre email et votre mot de passe." };
  }

  const user = await prisma.user.findUnique({ where: { email }, include: { entity: true } });
  if (!user) {
    return { error: "Identifiants incorrects." };
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return { error: "Identifiants incorrects." };
  }

  if (!user.active) {
    return { error: "Ce compte est désactivé. Contactez un administrateur." };
  }

  await createSession(user.id);

  await logAudit({
    entityId: user.entityId,
    actor: { id: user.id, name: user.name },
    action: "LOGIN",
    targetType: "USER",
    targetId: user.id,
    summary: `Connexion de ${user.name}`,
  });

  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
