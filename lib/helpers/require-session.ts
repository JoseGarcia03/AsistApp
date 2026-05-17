// lib/helper/require-session.ts
import "server-only";

import { headers } from "next/headers";
import type { Role } from "@prisma/client";

import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

/**
 * Representa al usuario que dispara una acción del lado del servidor.
 * Es el shape mínimo que necesitan los helpers de permisos, scope, audit log, etc.
 *
 * Lo usamos en TODA la capa de server actions y route handlers para no
 * armar el objeto a mano cada vez.
 */
export interface ActorContext {
  id: string;
  role: Role;
  institutionId: string | null;
}

/**
 * Excepción lanzada cuando se requiere sesión y no hay ninguna.
 *
 * Usar en los puntos de entrada (server actions / route handlers) que
 * decidan si propagar el error o convertirlo en un return tipado.
 */
export class UnauthenticatedError extends Error {
  constructor() {
    super("No autenticado");
    this.name = "UnauthenticatedError";
  }
}

/**
 * Devuelve el actor de la sesión actual, o lanza si no hay sesión.
 *
 * Pensado para server actions que prefieren un control de flujo simple:
 *
 *   const actor = await requireActor();   // si no hay sesión, throws
 *
 * Si la action prefiere un patrón sin throws (devolver { success: false }),
 * usar `getActor()` en su lugar.
 */
export async function requireActor(): Promise<ActorContext> {
  const actor = await getActor();
  if (!actor) throw new UnauthenticatedError();
  return actor;
}

/**
 * Devuelve el actor de la sesión actual, o `null` si no hay sesión.
 *
 * Útil para server actions que retornan resultados tipados:
 *
 *   const actor = await getActor();
 *   if (!actor) return { success: false, error: "No autenticado" };
 */
export async function getActor(): Promise<ActorContext | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;

  let institutionId = (session.user.institutionId as string | null) ?? null;

  // Fallback: Better Auth additionalFields may not be included in session.
  // Query Prisma directly to get the real institutionId.
  if (!institutionId && session.user.id) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { institutionId: true },
    });
    institutionId = dbUser?.institutionId ?? null;
  }

  return {
    id: session.user.id,
    role: session.user.role as Role,
    institutionId,
  };
}
