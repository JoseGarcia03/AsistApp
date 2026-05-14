"use server";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { canEditUser } from "@/lib/permissions";

export type AlumnoImpact = {
  id: string;
  name: string;
  active: boolean;
  matriculas: number;
  asistencias: number;
  matriculasActivas: number;
};

type GetAlumnoImpactResult =
  | { success: true; impacto: AlumnoImpact }
  | { success: false; error: string };

export async function getAlumnoImpact(
  alumnoId: string,
): Promise<GetAlumnoImpactResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!/^[a-f\d]{24}$/i.test(alumnoId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.user.findUnique({
    where: { id: alumnoId, deletedAt: null, role: "ESTUDIANTE" },
    select: {
      id: true,
      name: true,
      lastname: true,
      role: true,
      active: true,
      institutionId: true,
    },
  });

  if (!target) return { success: false, error: "Alumno no encontrado" };

  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  const [matriculas, asistencias, matriculasActivas] = await Promise.all([
    prisma.enrollment.count({ where: { studentId: alumnoId } }),
    prisma.attendance.count({ where: { studentId: alumnoId } }),
    prisma.enrollment.count({ where: { studentId: alumnoId, status: "ACTIVE" } }),
  ]);

  return {
    success: true,
    impacto: {
      id: target.id,
      name: `${target.name} ${target.lastname}`,
      active: target.active,
      matriculas,
      asistencias,
      matriculasActivas,
    },
  };
}
