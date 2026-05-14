"use server";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";

export type AnioImpact = {
  id: string;
  name: string;
  active: boolean;
  // Conteos totales (NO solo activos): el año escolar es la unidad de
  // archivo histórico; eliminar/desactivar afecta a todo lo asociado.
  assignments: number;
  enrollments: number;
  // Año activo actual de la misma institución (excluyendo el target).
  // Si se está activando un año y ya hay otro activo, este es el que
  // será reemplazado en el toggle.
  currentActive: { id: string; name: string } | null;
};

type GetAnioImpactResult =
  | { success: true; impacto: AnioImpact }
  | { success: false; error: string };

export async function getAnioImpact(
  anioId: string,
): Promise<GetAnioImpactResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!/^[a-f\d]{24}$/i.test(anioId)) {
    return { success: false, error: "ID inválido" };
  }

  const anio = await prisma.schoolYear.findUnique({
    where: { id: anioId, deletedAt: null },
    select: {
      id: true,
      name: true,
      active: true,
      institutionId: true,
      _count: {
        select: {
          assignments: true,
          enrollments: true,
        },
      },
    },
  });

  if (!anio) return { success: false, error: "Año escolar no encontrado" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== anio.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const currentActive = await prisma.schoolYear.findFirst({
    where: {
      institutionId: anio.institutionId,
      deletedAt: null,
      active: true,
      NOT: { id: anio.id },
    },
    select: { id: true, name: true },
  });

  return {
    success: true,
    impacto: {
      id: anio.id,
      name: anio.name,
      active: anio.active,
      assignments: anio._count.assignments,
      enrollments: anio._count.enrollments,
      currentActive,
    },
  };
}
