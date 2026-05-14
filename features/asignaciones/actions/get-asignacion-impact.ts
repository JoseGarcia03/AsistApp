"use server";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";

export type AsignacionImpact = {
  id: string;
  name: string;
  active: boolean;
  asistencias: number;
};

type GetAsignacionImpactResult =
  | { success: true; impacto: AsignacionImpact }
  | { success: false; error: string };

export async function getAsignacionImpact(
  asignacionId: string,
): Promise<GetAsignacionImpactResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!/^[a-f\d]{24}$/i.test(asignacionId)) {
    return { success: false, error: "ID inválido" };
  }

  const asignacion = await prisma.assignment.findUnique({
    where: { id: asignacionId, deletedAt: null },
    select: {
      id: true,
      active: true,
      institutionId: true,
      group: { select: { name: true } },
      subject: { select: { name: true } },
      schoolYear: { select: { name: true } },
      _count: { select: { attendances: true } },
    },
  });

  if (!asignacion) return { success: false, error: "Asignación no encontrada" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== asignacion.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  return {
    success: true,
    impacto: {
      id: asignacion.id,
      active: asignacion.active,
      asistencias: asignacion._count.attendances,
      name: `${asignacion.group.name} - ${asignacion.subject.name} (${asignacion.schoolYear.name})`,
    },
  };
}
