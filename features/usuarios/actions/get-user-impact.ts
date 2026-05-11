"use server";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { canEditUser } from "@/lib/permissions";

export type UserImpact = {
  asignaturas: number;
  grupos: number;
  active: boolean;
  name: string;
};

type GetUserImpactResult =
  | { success: true; impacto: UserImpact }
  | { success: false; error: string };

/**
 * Devuelve cuántas asignaturas activas y grupos activos tiene un usuario.
 * Solo quien puede editar al usuario puede consultar este impacto.
 */
export async function getUserImpact(
  userId: string,
): Promise<GetUserImpactResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Validar formato de ID
  if (!/^[a-f\d]{24}$/i.test(userId)) {
    return { success: false, error: "ID inválido" };
  }

  // 3. Obtener target
  const target = await prisma.user.findUnique({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      name: true,
      lastname: true,
      role: true,
      institutionId: true,
      active: true,
    },
  });

  if (!target) return { success: false, error: "Usuario no encontrado" };

  // 4. Permiso (mismo helper de edición)
  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  // 5. Contar dependencias activas
  const [asignaturas, grupos] = await Promise.all([
    prisma.assignment.count({
      where: { teacherId: userId, active: true },
    }),
    prisma.group.count({
      where: { directorId: userId, active: true },
    }),
  ]);

  return {
    success: true,
    impacto: {
      asignaturas,
      grupos,
      active: target.active,
      name: target.name,
    },
  };
}
