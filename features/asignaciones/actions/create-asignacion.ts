"use server";

import { revalidatePath } from "next/cache";
import {
  asignacionCreateSchema,
  type AsignacionCreateInput,
} from "@/lib/schemas/asignacion-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helpers/resolve-institution-id";

type CreateAsignacionResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createAsignacionAction(
  input: AsignacionCreateInput,
): Promise<CreateAsignacionResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asignaciones.create")) {
    return { success: false, error: "Sin permiso para crear asignaciones" };
  }

  const parsed = asignacionCreateSchema.safeParse(input);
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

  const resolved = resolveInstitutionIdForCreate({
    actor,
    requested: parsed.data.institutionId,
    allowSuperAdminGlobal: false,
  });
  if (!resolved.ok) {
    return {
      success: false,
      error: resolved.error,
      fieldErrors: resolved.fieldErrors,
    };
  }

  if (!resolved.institutionId) {
    return { success: false, error: "Institución inválida" };
  }

  const finalInstitutionId = resolved.institutionId;

  const [schoolYear, group, subject, teacher] = await Promise.all([
    prisma.schoolYear.findUnique({
      where: { id: parsed.data.schoolYearId, deletedAt: null },
      select: { id: true, institutionId: true, active: true },
    }),
    prisma.group.findUnique({
      where: { id: parsed.data.groupId, deletedAt: null },
      select: { id: true, institutionId: true, active: true },
    }),
    prisma.subject.findUnique({
      where: { id: parsed.data.subjectId, deletedAt: null },
      select: { id: true, institutionId: true, active: true },
    }),
    prisma.user.findUnique({
      where: { id: parsed.data.teacherId, deletedAt: null },
      select: { id: true, institutionId: true, active: true, role: true },
    }),
  ]);

  if (!schoolYear || !group || !subject || !teacher) {
    return { success: false, error: "Datos relacionados inválidos" };
  }

  if (
    schoolYear.institutionId !== finalInstitutionId ||
    group.institutionId !== finalInstitutionId ||
    subject.institutionId !== finalInstitutionId ||
    teacher.institutionId !== finalInstitutionId
  ) {
    return {
      success: false,
      error: "Todos los datos deben ser de la misma institución",
    };
  }

  if (
    !schoolYear.active ||
    !group.active ||
    !subject.active ||
    !teacher.active
  ) {
    return { success: false, error: "Solo puedes asignar registros activos" };
  }

  if (teacher.role !== "PROFESOR") {
    return {
      success: false,
      error: "La asignación solo puede hacerse a profesores",
    };
  }

  const duplicateBase = await prisma.assignment.findFirst({
    where: {
      institutionId: finalInstitutionId,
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
      fieldErrors: {
        groupId: ["Ya existe un titular para esta combinación"],
      },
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
      return {
        success: false,
        error: "La asignación titular seleccionada no es válida",
      };
    }

    if (
      base.institutionId !== finalInstitutionId ||
      base.schoolYearId !== parsed.data.schoolYearId ||
      base.groupId !== parsed.data.groupId ||
      base.subjectId !== parsed.data.subjectId
    ) {
      return {
        success: false,
        error:
          "La suplencia debe coincidir con grupo, materia y año del titular",
      };
    }

    if (base.teacherId === parsed.data.teacherId) {
      return {
        success: false,
        error: "El suplente no puede ser el mismo titular",
      };
    }
  }

  try {
    const created = await prisma.assignment.create({
      data: {
        institutionId: finalInstitutionId,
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
        substituteTo: parsed.data.isSubstitute
          ? parsed.data.substituteTo
          : null,
        deletedAt: null,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: finalInstitutionId,
      action: "CREATE",
      model: "Assignment",
      recordId: created.id,
      after: created,
    });

    revalidatePath("/asignaciones");
    return { success: true };
  } catch (error) {
    console.error("Error al crear asignación:", error);
    return { success: false, error: "No se pudo crear la asignación" };
  }
}
