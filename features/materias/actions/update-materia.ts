"use server";

import { revalidatePath } from "next/cache";
import {
  materiaUpdateSchema,
  type MateriaUpdateInput,
} from "@/lib/schemas/materia-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";

type UpdateMateriaResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function updateMateriaAction(
  materiaId: string,
  input: MateriaUpdateInput,
): Promise<UpdateMateriaResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "materias.edit")) {
    return { success: false, error: "Sin permiso para editar materias" };
  }

  // 3. ID válido
  if (!/^[a-f\d]{24}$/i.test(materiaId)) {
    return { success: false, error: "ID inválido" };
  }

  // 4. Obtener materia actual
  const target = await prisma.subject.findUnique({
    where: { id: materiaId, deletedAt: null },
    select: {
      id: true,
      name: true,
      code: true,
      description: true,
      institutionId: true,
      active: true,
    },
  });
  if (!target) return { success: false, error: "Materia no encontrada" };

  // 5. Scope
  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  // 6. Validar input
  const parsed = materiaUpdateSchema.safeParse(input);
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
    const existingByName = await prisma.subject.findFirst({
      where: {
        institutionId: target.institutionId,
        name: { equals: parsed.data.name, mode: "insensitive" },
        NOT: { id: materiaId },
      },
      select: { id: true, deletedAt: true },
    });
    if (existingByName) {
      const msg = existingByName.deletedAt
        ? "Ya existe una materia eliminada con ese nombre en esta institución"
        : "Ya existe una materia con ese nombre en esta institución";
      return {
        success: false,
        error: "Ya existe una materia con ese nombre",
        fieldErrors: { name: [msg] },
      };
    }
  }

  // 8. Código único condicional (si se provee y cambió).
  const newCode = parsed.data.code ?? null;
  if (newCode && newCode !== target.code) {
    const existingByCode = await prisma.subject.findFirst({
      where: {
        institutionId: target.institutionId,
        code: newCode,
        NOT: { id: materiaId },
      },
      select: { id: true, deletedAt: true },
    });
    if (existingByCode) {
      const msg = existingByCode.deletedAt
        ? "Ya existe una materia eliminada con ese código en esta institución"
        : "Ya existe una materia con ese código en esta institución";
      return {
        success: false,
        error: "Ya existe una materia con ese código",
        fieldErrors: { code: [msg] },
      };
    }
  }

  // 9. Actualizar
  try {
    const updated = await prisma.subject.update({
      where: { id: materiaId },
      data: {
        name: parsed.data.name,
        code: newCode,
        description: parsed.data.description ?? null,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "Subject",
      recordId: materiaId,
      before: target,
      after: updated,
    });

    revalidatePath("/materias");
    return { success: true };
  } catch (error) {
    console.error("Error al actualizar materia:", error);
    return { success: false, error: "No se pudo actualizar la materia." };
  }
}
