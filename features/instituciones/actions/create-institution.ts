"use server";

import { revalidatePath } from "next/cache";
import {
  institutionCreateSchema,
  type InstitutionCreateInput,
} from "@/lib/schemas/institution-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";
import { slugify } from "@/lib/helpers/slugify";

export type CreateInstitutionResult =
  | { success: true; institutionId: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createInstitutionAction(
  input: InstitutionCreateInput,
): Promise<CreateInstitutionResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "instituciones.manage")) {
    return { success: false, error: "Sin permiso para crear instituciones" };
  }

  // 3. Validar input
  const validation = institutionCreateSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: "Datos inválidos",
      fieldErrors: validation.error.flatten().fieldErrors as Record<
        string,
        string[]
      >,
    };
  }

  const data = validation.data;

  // 4. Resolver slug
  const slug = data.slug || slugify(data.name);

  // 5. Verificar unicidad del slug
  const existing = await prisma.institution.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) {
    return {
      success: false,
      error: "El slug ya está en uso",
      fieldErrors: { slug: ["Ya existe una institución con este slug"] },
    };
  }

  // 6. Crear institución
  try {
    const institution = await prisma.institution.create({
      data: {
        name: data.name,
        slug,
        email: data.email || null,
        phone: data.phone || null,
        active: true,
      },
    });

    // 7. Audit log
    await auditLog({
      userId: actor.id,
      institutionId: institution.id,
      action: "CREATE",
      model: "Institution",
      recordId: institution.id,
      after: institution,
    });

    revalidatePath("/instituciones");

    return { success: true, institutionId: institution.id };
  } catch (error) {
    console.error("Error al crear institución:", error);
    return {
      success: false,
      error: "No se pudo crear la institución. Intenta nuevamente.",
    };
  }
}
