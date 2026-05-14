"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { auditLog } from "@/lib/helpers/audit-log";
import {
  matriculaUpdateSchema,
  type MatriculaUpdateInput,
} from "@/lib/schemas/matricula-form-schema";

type UpdateMatriculaResult =
  | { success: true }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export async function updateMatriculaAction(
  matriculaId: string,
  input: MatriculaUpdateInput,
): Promise<UpdateMatriculaResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "matriculas.edit")) {
    return { success: false, error: "Sin permiso para transferir matriculas" };
  }

  if (!/^[a-f\d]{24}$/i.test(matriculaId)) {
    return { success: false, error: "ID invalido" };
  }

  const parsed = matriculaUpdateSchema.safeParse(input);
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
    return {
      success: false,
      error: "No puedes transferir una matricula retirada",
    };
  }

  if (parsed.data.groupId === target.groupId) {
    return {
      success: false,
      error: "Debes seleccionar un grupo diferente",
      fieldErrors: { groupId: ["Selecciona un grupo distinto"] },
    };
  }

  const nextGroup = await prisma.group.findUnique({
    where: { id: parsed.data.groupId, deletedAt: null },
    select: { id: true, name: true, active: true, institutionId: true },
  });

  if (!nextGroup) {
    return {
      success: false,
      error: "Grupo no encontrado",
      fieldErrors: { groupId: ["Grupo invalido"] },
    };
  }

  if (!nextGroup.active) {
    return {
      success: false,
      error: "No puedes transferir a un grupo inactivo",
      fieldErrors: { groupId: ["El grupo esta inactivo"] },
    };
  }

  if (nextGroup.institutionId !== target.institutionId) {
    return {
      success: false,
      error: "El nuevo grupo debe pertenecer a la misma institucion",
      fieldErrors: { groupId: ["Grupo fuera de la institucion"] },
    };
  }

  try {
    const updated = await prisma.enrollment.update({
      where: { id: matriculaId },
      data: { groupId: parsed.data.groupId },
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
      },
    });

    revalidatePath("/matriculas");
    revalidatePath(`/grupos/${target.groupId}`);
    revalidatePath(`/grupos/${updated.groupId}`);
    revalidatePath("/grupos");

    return { success: true };
  } catch (error) {
    console.error("Error al transferir matricula:", error);
    return {
      success: false,
      error: "No se pudo transferir la matricula",
    };
  }
}
