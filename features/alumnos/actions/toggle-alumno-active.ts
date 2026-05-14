"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can, canEditUser } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type ToggleAlumnoResult =
  | { success: true; active: boolean }
  | { success: false; error: string };

export async function toggleAlumnoActive(
  alumnoId: string,
): Promise<ToggleAlumnoResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "alumnos.edit")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(alumnoId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.user.findUnique({
    where: { id: alumnoId, deletedAt: null, role: "ESTUDIANTE" },
    select: { id: true, name: true, active: true, institutionId: true, role: true },
  });

  if (!target) return { success: false, error: "Alumno no encontrado" };

  if (actor.id === target.id) {
    return { success: false, error: "No podés desactivar tu propio usuario" };
  }

  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  const next = !target.active;

  try {
    const updated = await prisma.user.update({
      where: { id: alumnoId },
      data: { active: next },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "User",
      recordId: alumnoId,
      before: target,
      after: updated,
    });

    revalidatePath("/alumnos");
    return { success: true, active: next };
  } catch (error) {
    console.error("Error al cambiar estado del alumno:", error);
    return { success: false, error: "No se pudo cambiar el estado" };
  }
}
