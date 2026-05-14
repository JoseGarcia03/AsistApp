"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type DeleteAnioResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Soft-delete de un año escolar.
 * Bloqueado si tiene CUALQUIER assignment o enrollment asociado
 * (no solo activas): el año escolar es la unidad de archivo histórico
 * y eliminarlo huerfanaría las matrículas pasadas.
 */
export async function deleteAnioAction(
  anioId: string,
): Promise<DeleteAnioResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "anios.delete")) {
    return {
      success: false,
      error: "Sin permiso para eliminar años escolares",
    };
  }

  if (!/^[a-f\d]{24}$/i.test(anioId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.schoolYear.findUnique({
    where: { id: anioId, deletedAt: null },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      institutionId: true,
      _count: {
        select: {
          assignments: true,
          enrollments: true,
        },
      },
    },
  });
  if (!target) return { success: false, error: "Año escolar no encontrado" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const totalDeps = target._count.assignments + target._count.enrollments;
  if (totalDeps > 0) {
    const partes: string[] = [];
    if (target._count.assignments > 0) {
      partes.push(`${target._count.assignments} asignación(es)`);
    }
    if (target._count.enrollments > 0) {
      partes.push(`${target._count.enrollments} matrícula(s)`);
    }
    return {
      success: false,
      error: `No se puede eliminar porque tiene ${partes.join(" y ")} asociadas.`,
    };
  }

  try {
    await prisma.schoolYear.update({
      where: { id: anioId },
      data: { deletedAt: new Date() },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "DELETE",
      model: "SchoolYear",
      recordId: anioId,
      before: {
        id: target.id,
        name: target.name,
        startDate: target.startDate,
        endDate: target.endDate,
      },
    });

    revalidatePath("/anos-escolares");
    return { success: true };
  } catch (error) {
    console.error("Error al eliminar año escolar:", error);
    return { success: false, error: "No se pudo eliminar el año escolar." };
  }
}
