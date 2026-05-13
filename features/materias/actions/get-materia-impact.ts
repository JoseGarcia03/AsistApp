"use server";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";

export type MateriaImpact = {
  id: string;
  name: string;
  active: boolean;
  asignaciones: number;
};

type GetMateriaImpactResult =
  | { success: true; impacto: MateriaImpact }
  | { success: false; error: string };

export async function getMateriaImpact(
  materiaId: string,
): Promise<GetMateriaImpactResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!/^[a-f\d]{24}$/i.test(materiaId)) {
    return { success: false, error: "ID inválido" };
  }

  const materia = await prisma.subject.findUnique({
    where: { id: materiaId, deletedAt: null },
    select: {
      id: true,
      name: true,
      active: true,
      institutionId: true,
      _count: {
        select: {
          assignments: { where: { active: true } },
        },
      },
    },
  });

  if (!materia) return { success: false, error: "Materia no encontrada" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== materia.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  return {
    success: true,
    impacto: {
      id: materia.id,
      name: materia.name,
      active: materia.active,
      asignaciones: materia._count.assignments,
    },
  };
}
