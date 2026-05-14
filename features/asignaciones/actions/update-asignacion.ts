"use server";

import { revalidatePath } from "next/cache";
import {
  asignacionUpdateSchema,
  type AsignacionUpdateInput,
} from "@/lib/schemas/asignacion-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";

type UpdateAsignacionResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function updateAsignacionAction(
  asignacionId: string,
  input: AsignacionUpdateInput,
): Promise<UpdateAsignacionResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asignaciones.edit")) {
    return { success: false, error: "Sin permiso para editar asignaciones" };
  }

  if (!/^[a-f\d]{24}$/i.test(asignacionId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.assignment.findUnique({
    where: { id: asignacionId, deletedAt: null },
    select: { id: true, active: true, institutionId: true },
  });
  if (!target) return { success: false, error: "Asignación no encontrada" };

  if (target.active === false) {
    return {
      success: false,
      error: "No se puede editar una asignación desactivada",
    };
  }

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const parsed = asignacionUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<
        string,
        string[]
      >,
    };
  }

  const teacher = await prisma.user.findUnique({
    where: { id: parsed.data.teacherId, deletedAt: null },
    select: { id: true, role: true, institutionId: true, active: true },
  });

  if (!teacher || !teacher.active || teacher.role !== "PROFESOR") {
    return { success: false, error: "Debes seleccionar un profesor activo" };
  }

  if (teacher.institutionId !== target.institutionId) {
    return { success: false, error: "El profesor no pertenece a la institución" };
  }

  const duplicateBase = await prisma.assignment.findFirst({
    where: {
      id: { not: asignacionId },
      institutionId: target.institutionId,
      schoolYearId: parsed.data.schoolYearId,
      groupId: parsed.data.groupId,
      subjectId: parsed.data.subjectId,
      isSubstitute: false,
      deletedAt: null,
    },
    select: { id: true },
  });

  if (!parsed.data.isSubstitute && duplicateBase) {
    return {
      success: false,
      error: "Ya existe un titular para ese grupo, materia y año",
      fieldErrors: { groupId: ["Ya existe un titular para esta combinación"] },
    };
  }

  if (parsed.data.isSubstitute) {
    const base = await prisma.assignment.findUnique({
      where: { id: parsed.data.substitutingFor!, deletedAt: null },
      select: {
        id: true,
        institutionId: true,
        schoolYearId: true,
        groupId: true,
        subjectId: true,
        teacherId: true,
        isSubstitute: true,
      },
    });

    if (!base || base.isSubstitute) {
      return { success: false, error: "La asignación titular seleccionada no es válida" };
    }

    if (
      base.institutionId !== target.institutionId ||
      base.schoolYearId !== parsed.data.schoolYearId ||
      base.groupId !== parsed.data.groupId ||
      base.subjectId !== parsed.data.subjectId
    ) {
      return { success: false, error: "La suplencia debe coincidir con grupo, materia y año del titular" };
    }

    if (base.teacherId === parsed.data.teacherId) {
      return { success: false, error: "El suplente no puede ser el mismo titular" };
    }
  }

  try {
    const updated = await prisma.assignment.update({
      where: { id: asignacionId },
      data: {
        schoolYearId: parsed.data.schoolYearId,
        groupId: parsed.data.groupId,
        subjectId: parsed.data.subjectId,
        teacherId: parsed.data.teacherId,
        isSubstitute: parsed.data.isSubstitute,
        substitutingFor: parsed.data.isSubstitute
          ? parsed.data.substitutingFor
          : null,
        substituteFrom: parsed.data.isSubstitute
          ? parsed.data.substituteFrom
          : null,
        substituteTo: parsed.data.isSubstitute ? parsed.data.substituteTo : null,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "Assignment",
      recordId: asignacionId,
      before: target,
      after: updated,
    });

    revalidatePath("/asignaciones");
    return { success: true };
  } catch (error) {
    console.error("Error al actualizar asignación:", error);
    return { success: false, error: "No se pudo actualizar la asignación" };
  }
}
