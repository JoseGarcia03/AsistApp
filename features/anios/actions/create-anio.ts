"use server";

import { revalidatePath } from "next/cache";
import {
  anioCreateSchema,
  type AnioCreateInput,
} from "@/lib/schemas/anio-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helpers/resolve-institution-id";

type CreateAnioResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createAnioAction(
  input: AnioCreateInput,
): Promise<CreateAnioResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "anios.create")) {
    return { success: false, error: "Sin permiso para crear años escolares" };
  }

  // 3. Validar input
  const parsed = anioCreateSchema.safeParse(input);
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

  // 4. Resolver institutionId
  const resolved = resolveInstitutionIdForCreate({
    actor,
    requested: parsed.data.institutionId,
    allowSuperAdminGlobal: false,
  });
  if (!resolved.ok) {
    return {
      success: false,
      error: resolved.error,
      fieldErrors: resolved.fieldErrors,
    };
  }
  const finalInstitutionId = resolved.institutionId!;

  // 5. Nombre único.
  // El constraint @@unique([institutionId, name]) aplica a todos los registros,
  // incluyendo soft-deleted. El pre-check NO filtra por deletedAt.
  const existingByName = await prisma.schoolYear.findFirst({
    where: {
      institutionId: finalInstitutionId,
      name: { equals: parsed.data.name, mode: "insensitive" },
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

  // 6. Solapamiento de fechas contra años NO soft-deleted.
  // Dos rangos [a1,a2] y [b1,b2] se solapan si a1 <= b2 && b1 <= a2.
  const overlap = await prisma.schoolYear.findFirst({
    where: {
      institutionId: finalInstitutionId,
      deletedAt: null,
      startDate: { lte: parsed.data.endDate },
      endDate: { gte: parsed.data.startDate },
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

  // 7. Crear (siempre inactivo por defecto — la activación es explícita
  // para evitar desactivar otro año sin que el usuario lo confirme).
  try {
    const created = await prisma.schoolYear.create({
      data: {
        name: parsed.data.name,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        institutionId: finalInstitutionId,
        active: false,
        deletedAt: null,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: finalInstitutionId,
      action: "CREATE",
      model: "SchoolYear",
      recordId: created.id,
      after: created,
    });

    revalidatePath("/anos-escolares");
    return { success: true };
  } catch (error) {
    console.error("Error al crear año escolar:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error desconocido",
    };
  }
}
