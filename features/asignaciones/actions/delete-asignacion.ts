"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type DeleteAsignacionResult =
  | { success: true }
  | { success: false; error: string };

export async function deleteAsignacionAction(
  asignacionId: string,
): Promise<DeleteAsignacionResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asignaciones.delete")) {
    return { success: false, error: "Sin permiso para eliminar asignaciones" };
  }

  if (!/^[a-f\d]{24}$/i.test(asignacionId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.assignment.findUnique({
    where: { id: asignacionId, deletedAt: null },
    select: {
      id: true,
      institutionId: true,
      _count: { select: { attendances: true } },
    },
  });
  if (!target) return { success: false, error: "Asignación no encontrada" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  if (target._count.attendances > 0) {
    return {
      success: false,
      error:
        "No se puede eliminar porque tiene asistencias registradas. Desactívala en su lugar.",
    };
  }

  try {
    await prisma.assignment.update({
      where: { id: asignacionId },
      data: { deletedAt: new Date(), active: false },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "DELETE",
      model: "Assignment",
      recordId: asignacionId,
      before: target,
    });

    revalidatePath("/asignaciones");
    return { success: true };
  } catch (error) {
    console.error("Error al eliminar asignación:", error);
    return { success: false, error: "No se pudo eliminar la asignación" };
  }
}
