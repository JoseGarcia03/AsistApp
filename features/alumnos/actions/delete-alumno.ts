"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can, canEditUser } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type DeleteAlumnoResult =
  | { success: true }
  | { success: false; error: string };

export async function deleteAlumnoAction(
  alumnoId: string,
): Promise<DeleteAlumnoResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "alumnos.delete")) {
    return { success: false, error: "Sin permiso para eliminar alumnos" };
  }

  if (!/^[a-f\d]{24}$/i.test(alumnoId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.user.findUnique({
    where: { id: alumnoId, deletedAt: null, role: "ESTUDIANTE" },
    select: {
      id: true,
      name: true,
      role: true,
      active: true,
      institutionId: true,
      _count: { select: { enrollments: true, attendances: true } },
    },
  });

  if (!target) return { success: false, error: "Alumno no encontrado" };

  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  if (target._count.enrollments > 0 || target._count.attendances > 0) {
    return {
      success: false,
      error: "No se puede eliminar porque tiene matrículas o asistencias registradas. Desactívalo en su lugar.",
    };
  }

  try {
    await prisma.user.update({
      where: { id: alumnoId },
      data: { deletedAt: new Date(), active: false },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "DELETE",
      model: "User",
      recordId: alumnoId,
      before: target,
    });

    revalidatePath("/alumnos");
    return { success: true };
  } catch (error) {
    console.error("Error al eliminar alumno:", error);
    return { success: false, error: "No se pudo eliminar el alumno" };
  }
}
