"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";

type DeleteInstitutionResult =
  | { success: true }
  | { success: false; error: string };

export async function deleteInstitutionAction(
  institutionId: string,
): Promise<DeleteInstitutionResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "instituciones.manage")) {
    return {
      success: false,
      error: "Sin permiso para eliminar instituciones",
    };
  }

  if (!/^[a-f\d]{24}$/i.test(institutionId)) {
    return { success: false, error: "ID inválido" };
  }

  const target = await prisma.institution.findUnique({
    where: { id: institutionId },
    select: { id: true, name: true, active: true },
  });

  if (!target) return { success: false, error: "Institución no encontrada" };

  // Check dependencies before allowing deletion
  const [usuarios, grupos, materias, aniosEscolares] = await Promise.all([
    prisma.user.count({ where: { institutionId, deletedAt: null } }),
    prisma.group.count({ where: { institutionId, deletedAt: null } }),
    prisma.subject.count({ where: { institutionId, deletedAt: null } }),
    prisma.schoolYear.count({ where: { institutionId, deletedAt: null } }),
  ]);

  if (usuarios > 0 || grupos > 0 || materias > 0 || aniosEscolares > 0) {
    return {
      success: false,
      error:
        "No se puede eliminar la institución porque tiene datos asociados. Desactívala en su lugar.",
    };
  }

  try {
    await prisma.institution.update({
      where: { id: institutionId },
      data: { deletedAt: new Date(), active: false },
    });

    await auditLog({
      userId: actor.id,
      institutionId: institutionId,
      action: "DELETE",
      model: "Institution",
      recordId: institutionId,
      before: {
        id: target.id,
        name: target.name,
        active: target.active,
      },
    });

    revalidatePath("/instituciones");
    return { success: true };
  } catch (error) {
    console.error("Error al eliminar institución:", error);
    return { success: false, error: "No se pudo eliminar la institución" };
  }
}
