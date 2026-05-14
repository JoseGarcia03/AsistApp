"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helpers/resolve-institution-id";
import { auditLog } from "@/lib/helpers/audit-log";
import {
  matriculaCreateSchema,
  type MatriculaCreateInput,
} from "@/lib/schemas/matricula-form-schema";

export type MatriculaBulkError = {
  studentId: string;
  reason: string;
};

type CreateMatriculaResult =
  | {
      success: true;
      successCount: number;
      errors: MatriculaBulkError[];
    }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export async function createMatriculaAction(
  input: MatriculaCreateInput,
): Promise<CreateMatriculaResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "matriculas.create")) {
    return { success: false, error: "Sin permiso para matricular alumnos" };
  }

  const parsed = matriculaCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos invalidos",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const resolved = resolveInstitutionIdForCreate({
    actor,
    requested: parsed.data.institutionId,
    allowSuperAdminGlobal: false,
  });
  if (!resolved.ok || !resolved.institutionId) {
    return {
      success: false,
      error: resolved.ok ? "Institucion invalida" : resolved.error,
      fieldErrors: resolved.ok ? undefined : resolved.fieldErrors,
    };
  }

  const finalInstitutionId = resolved.institutionId;

  const [group, schoolYear] = await Promise.all([
    prisma.group.findUnique({
      where: { id: parsed.data.groupId, deletedAt: null },
      select: { id: true, name: true, active: true, institutionId: true },
    }),
    prisma.schoolYear.findUnique({
      where: { id: parsed.data.schoolYearId, deletedAt: null },
      select: { id: true, name: true, institutionId: true },
    }),
  ]);

  if (!group) {
    return {
      success: false,
      error: "Grupo no encontrado",
      fieldErrors: { groupId: ["Grupo invalido"] },
    };
  }

  if (!group.active) {
    return {
      success: false,
      error: "No puedes matricular en un grupo inactivo",
      fieldErrors: { groupId: ["El grupo esta inactivo"] },
    };
  }

  if (!schoolYear) {
    return {
      success: false,
      error: "Ano escolar no encontrado",
      fieldErrors: { schoolYearId: ["Ano escolar invalido"] },
    };
  }

  if (
    group.institutionId !== finalInstitutionId ||
    schoolYear.institutionId !== finalInstitutionId
  ) {
    return {
      success: false,
      error: "El grupo y el ano escolar deben pertenecer a la misma institucion",
    };
  }

  const uniqueStudentIds = Array.from(new Set(parsed.data.studentIds));

  const [students, existingEnrollments] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: uniqueStudentIds } },
      select: {
        id: true,
        role: true,
        active: true,
        deletedAt: true,
        institutionId: true,
      },
    }),
    prisma.enrollment.findMany({
      where: {
        studentId: { in: uniqueStudentIds },
        schoolYearId: parsed.data.schoolYearId,
      },
      select: {
        studentId: true,
        group: { select: { name: true } },
      },
    }),
  ]);

  const studentsById = new Map(students.map((student) => [student.id, student]));
  const existingByStudentId = new Map(
    existingEnrollments.map((item) => [item.studentId, item]),
  );

  const errors: MatriculaBulkError[] = [];
  let successCount = 0;

  for (const studentId of uniqueStudentIds) {
    const student = studentsById.get(studentId);

    if (!student) {
      errors.push({ studentId, reason: "Alumno no encontrado" });
      continue;
    }

    if (student.deletedAt) {
      errors.push({ studentId, reason: "El alumno esta eliminado" });
      continue;
    }

    if (student.role !== "ESTUDIANTE") {
      errors.push({ studentId, reason: "El usuario seleccionado no es un alumno" });
      continue;
    }

    if (student.institutionId !== finalInstitutionId) {
      errors.push({ studentId, reason: "El alumno no pertenece a la institucion" });
      continue;
    }

    if (!student.active) {
      errors.push({ studentId, reason: "El alumno esta inactivo" });
      continue;
    }

    const existing = existingByStudentId.get(studentId);
    if (existing) {
      errors.push({
        studentId,
        reason: `El alumno ya esta matriculado en ${existing.group.name} este ano`,
      });
      continue;
    }

    try {
      const created = await prisma.enrollment.create({
        data: {
          institutionId: finalInstitutionId,
          schoolYearId: parsed.data.schoolYearId,
          studentId,
          groupId: parsed.data.groupId,
          status: "ACTIVE",
        },
      });

      await auditLog({
        userId: actor.id,
        institutionId: finalInstitutionId,
        action: "CREATE",
        model: "Enrollment",
        recordId: created.id,
        after: created,
      });

      successCount += 1;
    } catch (error) {
      console.error("Error al crear matricula:", error);
      errors.push({
        studentId,
        reason: "No se pudo matricular por un conflicto de datos",
      });
    }
  }

  if (successCount > 0) {
    revalidatePath("/matriculas");
    revalidatePath(`/grupos/${group.id}`);
    revalidatePath("/grupos");
  }

  return {
    success: true,
    successCount,
    errors,
  };
}
