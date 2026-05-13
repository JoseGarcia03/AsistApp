"use server";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";

export type GrupoImpact = {
  id: string;
  name: string;
  active: boolean;
  asignaciones: number;
  matriculas: number;
};

type GetGrupoImpactResult =
  | { success: true; impacto: GrupoImpact }
  | { success: false; error: string };

export async function getGrupoImpact(
  grupoId: string,
): Promise<GetGrupoImpactResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!/^[a-f\d]{24}$/i.test(grupoId)) {
    return { success: false, error: "ID inválido" };
  }

  const grupo = await prisma.group.findUnique({
    where: { id: grupoId, deletedAt: null },
    select: {
      id: true,
      name: true,
      active: true,
      institutionId: true,
      _count: {
        select: {
          assignments: { where: { active: true } },
          enrollments: { where: { status: "ACTIVE" } },
        },
      },
    },
  });

  if (!grupo) return { success: false, error: "Grupo no encontrado" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== grupo.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  return {
    success: true,
    impacto: {
      id: grupo.id,
      name: grupo.name,
      active: grupo.active,
      asignaciones: grupo._count.assignments,
      matriculas: grupo._count.enrollments,
    },
  };
}
