"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type ToggleAnioResult =
  | {
      success: true;
      active: boolean;
      // Si se activó este año y había otro activo, queda registrado el reemplazo.
      replaced: { id: string; name: string } | null;
    }
  | { success: false; error: string };

export async function toggleAnioActive(
  anioId: string,
): Promise<ToggleAnioResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "anios.edit")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(anioId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.schoolYear.findUnique({
    where: { id: anioId, deletedAt: null },
    select: {
      id: true,
      name: true,
      active: true,
      institutionId: true,
    },
  });
  if (!target) return { success: false, error: "Año escolar no encontrado" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const nuevoEstado = !target.active;
  let replaced: { id: string; name: string } | null = null;

  try {
    // Si vamos a activar este año, desactivar primero el año activo actual
    // (si existe). MongoDB no soporta transacciones fácilmente en Prisma:
    // hacemos las dos updates en secuencia y aceptamos la mínima ventana
    // de inconsistencia (uso administrativo, baja concurrencia).
    if (nuevoEstado === true) {
      const currentActive = await prisma.schoolYear.findFirst({
        where: {
          institutionId: target.institutionId,
          deletedAt: null,
          active: true,
          NOT: { id: target.id },
        },
        select: { id: true, name: true },
      });

      if (currentActive) {
        const before = { ...currentActive, active: true };
        const updatedOld = await prisma.schoolYear.update({
          where: { id: currentActive.id },
          data: { active: false },
        });
        await auditLog({
          userId: actor.id,
          institutionId: target.institutionId,
          action: "UPDATE",
          model: "SchoolYear",
          recordId: currentActive.id,
          before,
          after: updatedOld,
        });
        replaced = currentActive;
      }
    }

    const updated = await prisma.schoolYear.update({
      where: { id: anioId },
      data: { active: nuevoEstado },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "SchoolYear",
      recordId: anioId,
      before: target,
      after: updated,
    });

    revalidatePath("/anos-escolares");
    return { success: true, active: nuevoEstado, replaced };
  } catch (error) {
    console.error("Error al cambiar estado del año escolar:", error);
    return {
      success: false,
      error: "No se pudo actualizar el año escolar.",
    };
  }
}
