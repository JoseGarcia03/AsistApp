"use server";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";

export type InstitutionImpact = {
  id: string;
  name: string;
  active: boolean;
  usuarios: number;
  grupos: number;
  materias: number;
  aniosEscolares: number;
};

type GetInstitutionImpactResult =
  | { success: true; impacto: InstitutionImpact }
  | { success: false; error: string };

export async function getInstitutionImpact(
  institutionId: string,
): Promise<GetInstitutionImpactResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "instituciones.manage")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(institutionId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.institution.findUnique({
    where: { id: institutionId },
    select: { id: true, name: true, active: true },
  });

  if (!target) return { success: false, error: "Institución no encontrada" };

  const [usuarios, grupos, materias, aniosEscolares] = await Promise.all([
    prisma.user.count({ where: { institutionId, deletedAt: null } }),
    prisma.group.count({ where: { institutionId, deletedAt: null } }),
    prisma.subject.count({ where: { institutionId, deletedAt: null } }),
    prisma.schoolYear.count({ where: { institutionId, deletedAt: null } }),
  ]);

  return {
    success: true,
    impacto: {
      id: target.id,
      name: target.name,
      active: target.active,
      usuarios,
      grupos,
      materias,
      aniosEscolares,
    },
  };
}
