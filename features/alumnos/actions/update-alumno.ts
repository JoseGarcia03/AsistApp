"use server";

import { revalidatePath } from "next/cache";
import {
  alumnoUpdateSchema,
  type AlumnoUpdateInput,
} from "@/lib/schemas/alumno-form-schema";
import { can, canEditUser } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForUpdate } from "@/lib/helpers/resolve-institution-id";

export type AlumnoForEdit = {
  id: string;
  name: string;
  lastname: string;
  email: string;
  document: string;
  active: boolean;
  institutionId: string | null;
};

type GetResult =
  | { success: true; alumno: AlumnoForEdit }
  | { success: false; error: string };

type UpdateResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function getAlumnoForEdit(alumnoId: string): Promise<GetResult> {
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
      email: true,
      document: true,
      role: true,
      active: true,
      institutionId: true,
    },
  });

  if (!target) return { success: false, error: "Alumno no encontrado" };

  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  const { role: _role, ...alumno } = target;
  return { success: true, alumno };
}

export async function updateAlumnoAction(
  alumnoId: string,
  input: AlumnoUpdateInput,
): Promise<UpdateResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "alumnos.edit")) {
    return { success: false, error: "Sin permiso para editar alumnos" };
  }

  if (!/^[a-f\d]{24}$/i.test(alumnoId)) {
    return { success: false, error: "ID inválido" };
  }

  const parsed = alumnoUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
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

  const finalInstitutionId = resolveInstitutionIdForUpdate({
    actor,
    requested: parsed.data.institutionId,
    current: target.institutionId,
  });

  if (actor.role === "SUPER_ADMIN" && finalInstitutionId !== null && finalInstitutionId !== target.institutionId) {
    const exists = await prisma.institution.findUnique({
      where: { id: finalInstitutionId },
      select: { id: true },
    });
    if (!exists) {
      return {
        success: false,
        error: "La institución seleccionada no existe",
        fieldErrors: { institutionId: ["Institución no encontrada"] },
      };
    }
  }

  try {
    const updated = await prisma.user.update({
      where: { id: alumnoId },
      data: {
        name: parsed.data.name,
        lastname: parsed.data.lastname,
        institutionId: finalInstitutionId,
      },
      select: {
        id: true,
        name: true,
        lastname: true,
        role: true,
        active: true,
        institutionId: true,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: finalInstitutionId,
      action: "UPDATE",
      model: "User",
      recordId: alumnoId,
      before: target,
      after: updated,
    });

    revalidatePath("/alumnos");
    return { success: true };
  } catch (error) {
    console.error("Error al actualizar alumno:", error);
    return { success: false, error: "No se pudo actualizar el alumno. Intenta nuevamente." };
  }
}
