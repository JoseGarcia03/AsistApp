"use server";

import { revalidatePath } from "next/cache";
import {
  materiaCreateSchema,
  type MateriaCreateInput,
} from "@/lib/schemas/materia-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helpers/resolve-institution-id";

type CreateMateriaResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createMateriaAction(
  input: MateriaCreateInput,
): Promise<CreateMateriaResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "materias.create")) {
    return { success: false, error: "Sin permiso para crear materias" };
  }

  // 3. Validar input (Zod normaliza code a mayúsculas)
  const parsed = materiaCreateSchema.safeParse(input);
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
  const existingByName = await prisma.subject.findFirst({
    where: {
      institutionId: finalInstitutionId,
      name: { equals: parsed.data.name, mode: "insensitive" },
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

  // 6. Código único condicional (solo si se provee).
  // Mismo razonamiento: no filtramos por deletedAt para evitar colisión silenciosa.
  if (parsed.data.code) {
    const existingByCode = await prisma.subject.findFirst({
      where: {
        institutionId: finalInstitutionId,
        code: parsed.data.code,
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

  // 7. Crear
  try {
    const created = await prisma.subject.create({
      data: {
        name: parsed.data.name,
        code: parsed.data.code ?? null,
        description: parsed.data.description ?? null,
        institutionId: finalInstitutionId,
        deletedAt: null,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: finalInstitutionId,
      action: "CREATE",
      model: "Subject",
      recordId: created.id,
      after: created,
    });

    revalidatePath("/materias");
    return { success: true };
  } catch (error) {
    console.error("Error al crear materia:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error desconocido",
    };
  }
}
