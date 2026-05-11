"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { canEditUser } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type ToggleResult =
  | { success: true; active: boolean }
  | { success: false; error: string };

/**
 * Activa o desactiva un usuario.
 * Solo ADMIN o SUPER_ADMIN pueden ejecutarla, y nunca sobre sí mismos.
 */
export async function toggleUserActive(userId: string): Promise<ToggleResult> {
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
      active: true,
      institutionId: true,
    },
  });

  if (!target) return { success: false, error: "Usuario no encontrado" };

  // 4. No puede desactivarse a sí mismo
  if (actor.id === target.id) {
    return { success: false, error: "No podés desactivar tu propio usuario" };
  }

  // 5. Permiso
  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  // 6. Toggle
  const nuevoEstado = !target.active;

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { active: nuevoEstado },
      select: {
        id: true,
        name: true,
        lastname: true,
        email: true,
        document: true,
        role: true,
        active: true,
        institutionId: true,
      },
    });

    // 7. Audit log
    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "User",
      recordId: userId,
      before: target,
      after: updated,
    });

    revalidatePath("/usuarios");

    return { success: true, active: nuevoEstado };
  } catch (error) {
    console.error("Error al cambiar estado del usuario:", error);
    return { success: false, error: "No se pudo actualizar el usuario." };
  }
}
