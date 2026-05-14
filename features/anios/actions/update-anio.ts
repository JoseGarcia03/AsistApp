"use server";

import { revalidatePath } from "next/cache";
import {
  anioUpdateSchema,
  type AnioUpdateInput,
} from "@/lib/schemas/anio-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";

type UpdateAnioResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function updateAnioAction(
  anioId: string,
  input: AnioUpdateInput,
): Promise<UpdateAnioResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "anios.edit")) {
    return { success: false, error: "Sin permiso para editar años escolares" };
  }

  // 3. ID válido
  if (!/^[a-f\d]{24}$/i.test(anioId)) {
    return { success: false, error: "ID inválido" };
  }

  // 4. Obtener año actual
  const target = await prisma.schoolYear.findUnique({
    where: { id: anioId, deletedAt: null },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      institutionId: true,
      active: true,
    },
  });
  if (!target) return { success: false, error: "Año escolar no encontrado" };

  // 5. Scope multi-tenant
  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== target.institutionId
  ) {
    return { success: false, error: "No autorizado" };
  }

  // 6. Validar input
  const parsed = anioUpdateSchema.safeParse(input);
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

  // 7. Nombre único si cambió. Pre-check NO filtra por deletedAt.
  if (parsed.data.name.toLowerCase() !== target.name.toLowerCase()) {
    const existingByName = await prisma.schoolYear.findFirst({
      where: {
        institutionId: target.institutionId,
        name: { equals: parsed.data.name, mode: "insensitive" },
        NOT: { id: anioId },
      },
      select: { id: true, deletedAt: true },
    });
    if (existingByName) {
      const msg = existingByName.deletedAt
        ? "Ya existe un año escolar eliminado con ese nombre en esta institución"
        : "Ya existe un año escolar con ese nombre en esta institución";
      return {
        success: false,
        error: "Ya existe un año escolar con ese nombre",
        fieldErrors: { name: [msg] },
      };
    }
  }

  // 8. Solapamiento de fechas (excluyendo el propio año).
  const overlap = await prisma.schoolYear.findFirst({
    where: {
      institutionId: target.institutionId,
      deletedAt: null,
      startDate: { lte: parsed.data.endDate },
      endDate: { gte: parsed.data.startDate },
      NOT: { id: anioId },
    },
    select: { id: true, name: true },
  });
  if (overlap) {
    const msg = `Las fechas se solapan con el año "${overlap.name}"`;
    return {
      success: false,
      error: msg,
      fieldErrors: { startDate: [msg], endDate: [msg] },
    };
  }

  // 9. Actualizar
  try {
    const updated = await prisma.schoolYear.update({
      where: { id: anioId },
      data: {
        name: parsed.data.name,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: target.institutionId,
      action: "UPDATE",
      model: "SchoolYear",
      recordId: anioId,
      before: target,
      after: updated,
    });

    revalidatePath("/anos-escolares");
    return { success: true };
  } catch (error) {
    console.error("Error al actualizar año escolar:", error);
    return { success: false, error: "No se pudo actualizar el año escolar." };
  }
}
