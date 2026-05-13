"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type ToggleMateriaResult =
  | { success: true; active: boolean }
  | { success: false; error: string };

export async function toggleMateriaActive(
  materiaId: string,
): Promise<ToggleMateriaResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "materias.edit")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(materiaId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.subject.findUnique({
    where: { id: materiaId, deletedAt: null },
    select: { id: true, name: true, active: true, institutionId: true },
  });
  if (!target) return { success: false, error: "Materia no encontrada" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const nuevoEstado = !target.active;

  try {
    const updated = await prisma.subject.update({
      where: { id: materiaId },
      data: { active: nuevoEstado },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "Subject",
      recordId: materiaId,
      before: target,
      after: updated,
    });

    revalidatePath("/materias");
    return { success: true, active: nuevoEstado };
  } catch (error) {
    console.error("Error al cambiar estado de la materia:", error);
    return { success: false, error: "No se pudo actualizar la materia." };
  }
}
