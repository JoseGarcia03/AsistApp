"use server";

import { revalidatePath } from "next/cache";
import {
  grupoUpdateSchema,
  type GrupoUpdateInput,
} from "@/lib/schemas/grupo-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";

type UpdateGrupoResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function updateGrupoAction(
  grupoId: string,
  input: GrupoUpdateInput,
): Promise<UpdateGrupoResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "grupos.edit")) {
    return { success: false, error: "Sin permiso para editar grupos" };
  }

  // 3. ID válido
  if (!/^[a-f\d]{24}$/i.test(grupoId)) {
    return { success: false, error: "ID inválido" };
  }

  // 4. Obtener grupo actual
  const target = await prisma.group.findUnique({
    where: { id: grupoId, deletedAt: null },
    select: {
      id: true,
      name: true,
      institutionId: true,
      directorId: true,
      active: true,
    },
  });
  if (!target) return { success: false, error: "Grupo no encontrado" };

  // 5. Scope
  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  // 6. Validar input
  const parsed = grupoUpdateSchema.safeParse(input);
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

  // 7. Nombre único si cambió.
  // El pre-check NO filtra por deletedAt: el constraint de BD aplica
  // a todos los registros, así que detectamos también colisiones con soft-deleted.
  if (parsed.data.name.toLowerCase() !== target.name.toLowerCase()) {
    const existing = await prisma.group.findFirst({
      where: {
        institutionId: target.institutionId,
        name: { equals: parsed.data.name, mode: "insensitive" },
        NOT: { id: grupoId },
      },
      select: { id: true, deletedAt: true },
    });
    if (existing) {
      const msg = existing.deletedAt
        ? "Ya existe un grupo eliminado con ese nombre en esta institución"
        : "Ya existe un grupo con ese nombre en esta institución";
      return {
        success: false,
        error: "Ya existe un grupo con ese nombre",
        fieldErrors: { name: [msg] },
      };
    }
  }

  // 8. Validar director si viene
  const directorId = parsed.data.directorId || null;
  if (directorId) {
    const director = await prisma.user.findUnique({
      where: { id: directorId },
      select: { role: true, institutionId: true, active: true },
    });
    if (
      !director ||
      director.role !== "PROFESOR" ||
      director.institutionId !== target.institutionId ||
      !director.active
    ) {
      return {
        success: false,
        error: "El director debe ser un profesor activo de la institución",
        fieldErrors: { directorId: ["Profesor inválido"] },
      };
    }
  }

  // 9. Actualizar
  try {
    const updated = await prisma.group.update({
      where: { id: grupoId },
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        directorId,
      },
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
    return { success: true };
  } catch (error) {
    console.error("Error al actualizar grupo:", error);
    return { success: false, error: "No se pudo actualizar el grupo." };
  }
}
