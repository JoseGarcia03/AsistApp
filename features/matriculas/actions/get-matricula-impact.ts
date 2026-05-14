"use server";

import { prisma } from "@/lib/db/prisma";
import { canAny } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";

export type MatriculaImpact = {
  id: string;
  studentName: string;
  groupName: string;
  schoolYearName: string;
  status: string;
  asistencias: number;
};

type GetMatriculaImpactResult =
  | { success: true; impacto: MatriculaImpact }
  | { success: false; error: string };

export async function getMatriculaImpact(
  matriculaId: string,
): Promise<GetMatriculaImpactResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (
    !canAny(actor.role, [
      "matriculas.edit",
      "matriculas.withdraw",
      "matriculas.view",
    ])
  ) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(matriculaId)) {
    return { success: false, error: "ID invalido" };
  }

  const target = await prisma.enrollment.findUnique({
    where: { id: matriculaId },
    select: {
      id: true,
      institutionId: true,
      studentId: true,
      groupId: true,
      schoolYearId: true,
      status: true,
      student: { select: { name: true, lastname: true } },
      group: { select: { name: true } },
      schoolYear: { select: { name: true } },
    },
  });

  if (!target) {
    return { success: false, error: "Matricula no encontrada" };
  }

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const asistencias = await prisma.attendance.count({
    where: {
      studentId: target.studentId,
      assignment: {
        groupId: target.groupId,
        schoolYearId: target.schoolYearId,
      },
    },
  });

  return {
    success: true,
    impacto: {
      id: target.id,
      studentName: `${target.student.name} ${target.student.lastname}`,
      groupName: target.group.name,
      schoolYearName: target.schoolYear.name,
      status: target.status,
      asistencias,
    },
  };
}
