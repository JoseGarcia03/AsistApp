"use server";

import { revalidatePath } from "next/cache";
import {
  grupoCreateSchema,
  type GrupoCreateInput,
} from "@/lib/schemas/grupo-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helpers/resolve-institution-id";

type CreateGrupoResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createGrupoAction(
  input: GrupoCreateInput,
): Promise<CreateGrupoResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "grupos.create")) {
    return { success: false, error: "Sin permiso para crear grupos" };
  }

  // 3. Validar input
  const parsed = grupoCreateSchema.safeParse(input);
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

  // 5. Nombre único en la institución.
  // El constraint @@unique([institutionId, name]) aplica a TODOS los registros
  // (incluso soft-deleted), así que el pre-check NO filtra por deletedAt.
  const existing = await prisma.group.findFirst({
    where: {
      institutionId: finalInstitutionId,
      name: { equals: parsed.data.name, mode: "insensitive" },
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

  // 6. Validar director (debe ser PROFESOR activo de la misma institución)
  const directorId = parsed.data.directorId || null;
  if (directorId) {
    const director = await prisma.user.findUnique({
      where: { id: directorId },
      select: { role: true, institutionId: true, active: true },
    });
    if (
      !director ||
      director.role !== "PROFESOR" ||
      director.institutionId !== finalInstitutionId ||
      !director.active
    ) {
      return {
        success: false,
        error: "El director debe ser un profesor activo de la institución",
        fieldErrors: { directorId: ["Profesor inválido"] },
      };
    }
  }

  // 7. Crear
  try {
    const created = await prisma.group.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        directorId,
        institutionId: finalInstitutionId,
        deletedAt: null,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: finalInstitutionId,
      action: "CREATE",
      model: "Group",
      recordId: created.id,
      after: created,
    });

    revalidatePath("/grupos");
    return { success: true };
  } catch (error) {
    console.error("Error al crear grupo:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error desconocido",
    };
  }
}
