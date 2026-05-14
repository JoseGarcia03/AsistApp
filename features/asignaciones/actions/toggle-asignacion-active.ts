"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type ToggleAsignacionResult =
  | { success: true; active: boolean }
  | { success: false; error: string };

export async function toggleAsignacionActive(
  asignacionId: string,
): Promise<ToggleAsignacionResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asignaciones.edit")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(asignacionId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.assignment.findUnique({
    where: { id: asignacionId, deletedAt: null },
    select: { id: true, active: true, institutionId: true },
  });
  if (!target) return { success: false, error: "Asignación no encontrada" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const next = !target.active;

  try {
    const updated = await prisma.assignment.update({
      where: { id: asignacionId },
      data: { active: next },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "Assignment",
      recordId: asignacionId,
      before: target,
      after: updated,
    });

    revalidatePath("/asignaciones");
    return { success: true, active: next };
  } catch (error) {
    console.error("Error al cambiar estado de la asignación:", error);
    return { success: false, error: "No se pudo cambiar el estado" };
  }
}
