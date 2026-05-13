"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type ToggleGrupoResult =
  | { success: true; active: boolean }
  | { success: false; error: string };

export async function toggleGrupoActive(
  grupoId: string,
): Promise<ToggleGrupoResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "grupos.edit")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(grupoId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.group.findUnique({
    where: { id: grupoId, deletedAt: null },
    select: { id: true, name: true, active: true, institutionId: true },
  });
  if (!target) return { success: false, error: "Grupo no encontrado" };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  const nuevoEstado = !target.active;

  try {
    const updated = await prisma.group.update({
      where: { id: grupoId },
      data: { active: nuevoEstado },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "Group",
      recordId: grupoId,
      before: target,
      after: updated,
    });

    revalidatePath("/grupos");
    return { success: true, active: nuevoEstado };
  } catch (error) {
    console.error("Error al cambiar estado del grupo:", error);
    return { success: false, error: "No se pudo actualizar el grupo." };
  }
}
