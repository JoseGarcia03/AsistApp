"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type ToggleResult =
  | { success: true; active: boolean }
  | { success: false; error: string };

export async function toggleInstitutionActive(
  institutionId: string,
): Promise<ToggleResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "instituciones.manage")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(institutionId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.institution.findUnique({
    where: { id: institutionId },
    select: { id: true, name: true, active: true },
  });

  if (!target) return { success: false, error: "Institución no encontrada" };

  const nuevoEstado = !target.active;

  try {
    const updated = await prisma.institution.update({
      where: { id: institutionId },
      data: { active: nuevoEstado },
      select: { id: true, name: true, active: true },
    });

    await auditLog({
      userId: actor.id,
      institutionId: institutionId,
      action: "UPDATE",
      model: "Institution",
      recordId: institutionId,
      before: target,
      after: updated,
    });

    revalidatePath("/instituciones");

    return { success: true, active: nuevoEstado };
  } catch (error) {
    console.error("Error al cambiar estado de la institución:", error);
    return { success: false, error: "No se pudo actualizar la institución." };
  }
}
