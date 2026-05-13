"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type DeleteMateriaResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Soft-delete de una materia.
 * Bloqueado si tiene asignaciones activas.
 */
export async function deleteMateriaAction(
  materiaId: string,
): Promise<DeleteMateriaResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "materias.delete")) {
    return { success: false, error: "Sin permiso para eliminar materias" };
  }

  if (!/^[a-f\d]{24}$/i.test(materiaId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.subject.findUnique({
    where: { id: materiaId, deletedAt: null },
    select: {
      id: true,
      name: true,
      code: true,
      institutionId: true,
      _count: {
        select: {
          assignments: { where: { active: true } },
        },
      },
    },
  });
  if (!target) return { success: false, error: "Materia no encontrada" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  // Bloquear si hay asignaciones activas
  if (target._count.assignments > 0) {
    return {
      success: false,
      error: `No se puede eliminar porque tiene ${target._count.assignments} asignación(es) activa(s). Resuélvelas primero.`,
    };
  }

  try {
    await prisma.subject.update({
      where: { id: materiaId },
      data: { deletedAt: new Date() },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "DELETE",
      model: "Subject",
      recordId: materiaId,
      before: { id: target.id, name: target.name, code: target.code },
    });

    revalidatePath("/materias");
    return { success: true };
  } catch (error) {
    console.error("Error al eliminar materia:", error);
    return { success: false, error: "No se pudo eliminar la materia." };
  }
}
