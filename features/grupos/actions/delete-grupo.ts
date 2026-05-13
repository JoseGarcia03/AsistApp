"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type DeleteGrupoResult = { success: true } | { success: false; error: string };

/**
 * Soft-delete de un grupo.
 * Bloqueado si tiene asignaciones o matrículas activas.
 */
export async function deleteGrupoAction(
  grupoId: string,
): Promise<DeleteGrupoResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "grupos.delete")) {
    return { success: false, error: "Sin permiso para eliminar grupos" };
  }

  if (!/^[a-f\d]{24}$/i.test(grupoId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.group.findUnique({
    where: { id: grupoId, deletedAt: null },
    select: {
      id: true,
      name: true,
      institutionId: true,
      _count: {
        select: {
          assignments: { where: { active: true } },
          enrollments: { where: { status: "ACTIVE" } },
        },
      },
    },
  });
  if (!target) return { success: false, error: "Grupo no encontrado" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  // Bloquear si hay dependencias activas
  const tieneAsignaciones = target._count.assignments > 0;
  const tieneMatriculas = target._count.enrollments > 0;

  if (tieneAsignaciones || tieneMatriculas) {
    const partes: string[] = [];
    if (tieneAsignaciones)
      partes.push(`${target._count.assignments} asignación(es) activa(s)`);
    if (tieneMatriculas)
      partes.push(`${target._count.enrollments} matrícula(s) activa(s)`);

    return {
      success: false,
      error: `No se puede eliminar porque tiene ${partes.join(" y ")}. Resuélvelas primero.`,
    };
  }

  try {
    await prisma.group.update({
      where: { id: grupoId },
      data: { deletedAt: new Date() },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "DELETE",
      model: "Group",
      recordId: grupoId,
      before: { id: target.id, name: target.name },
    });

    revalidatePath("/grupos");
    return { success: true };
  } catch (error) {
    console.error("Error al eliminar grupo:", error);
    return { success: false, error: "No se pudo eliminar el grupo." };
  }
}
