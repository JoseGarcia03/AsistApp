"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { auditLog } from "@/lib/helpers/audit-log";
import {
  matriculaWithdrawSchema,
  type MatriculaWithdrawInput,
} from "@/lib/schemas/matricula-form-schema";

type WithdrawMatriculaResult =
  | { success: true }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export async function withdrawMatriculaAction(
  matriculaId: string,
  input: MatriculaWithdrawInput,
): Promise<WithdrawMatriculaResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "matriculas.withdraw")) {
    return { success: false, error: "Sin permiso para retirar matriculas" };
  }

  if (!/^[a-f\d]{24}$/i.test(matriculaId)) {
    return { success: false, error: "ID invalido" };
  }

  const parsed = matriculaWithdrawSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos invalidos",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const target = await prisma.enrollment.findUnique({
    where: { id: matriculaId },
    select: {
      id: true,
      institutionId: true,
      schoolYearId: true,
      studentId: true,
      groupId: true,
      status: true,
      observations: true,
      group: { select: { id: true, name: true } },
      schoolYear: { select: { id: true, name: true } },
      student: { select: { id: true, name: true, lastname: true } },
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

  if (target.status === "WITHDRAWN") {
    return { success: false, error: "La matricula ya esta retirada" };
  }

  try {
    const updated = await prisma.enrollment.update({
      where: { id: matriculaId },
      data: {
        status: "WITHDRAWN",
        observations: parsed.data.observations ?? null,
      },
      select: {
        id: true,
        institutionId: true,
        schoolYearId: true,
        studentId: true,
        groupId: true,
        status: true,
        observations: true,
        group: { select: { id: true, name: true } },
        schoolYear: { select: { id: true, name: true } },
        student: { select: { id: true, name: true, lastname: true } },
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "Enrollment",
      recordId: matriculaId,
      before: {
        id: target.id,
        studentId: target.studentId,
        studentName: `${target.student.name} ${target.student.lastname}`,
        schoolYearId: target.schoolYearId,
        schoolYearName: target.schoolYear.name,
        groupId: target.groupId,
        groupName: target.group.name,
        status: target.status,
        observations: target.observations,
      },
      after: {
        id: updated.id,
        studentId: updated.studentId,
        studentName: `${updated.student.name} ${updated.student.lastname}`,
        schoolYearId: updated.schoolYearId,
        schoolYearName: updated.schoolYear.name,
        groupId: updated.groupId,
        groupName: updated.group.name,
        status: updated.status,
        observations: updated.observations,
      },
    });

    revalidatePath("/matriculas");
    revalidatePath(`/grupos/${target.groupId}`);
    revalidatePath("/grupos");

    return { success: true };
  } catch (error) {
    console.error("Error al retirar matricula:", error);
    return { success: false, error: "No se pudo retirar la matricula" };
  }
}
