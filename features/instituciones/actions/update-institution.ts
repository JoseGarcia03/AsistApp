"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { z } from "zod";
import { can } from "@/lib/permissions";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";

// Schema de edición (name, email, phone, active)
const institutionUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .max(100, "El nombre no puede superar los 100 caracteres"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .check(z.email("Ingrese un correo electrónico válido"))
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .max(20, "El teléfono no puede superar los 20 caracteres")
    .optional()
    .or(z.literal("")),
  active: z.boolean(),
});

type InstitutionUpdateData = z.infer<typeof institutionUpdateSchema>;

// Tipo que devolvemos al dialog para precargar
export type InstitutionForEdit = {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  phone: string | null;
  active: boolean;
};

type GetResult =
  | { success: true; institution: InstitutionForEdit }
  | { success: false; error: string };

type UpdateResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

// ─── Obtener para editar ───
export async function getInstitutionForEdit(id: string): Promise<GetResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "instituciones.manage")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(id)) {
    return { success: false, error: "ID inválido" };
  }

  const institution = await prisma.institution.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      email: true,
      phone: true,
      active: true,
    },
  });

  if (!institution) {
    return { success: false, error: "Institución no encontrada" };
  }

  return { success: true, institution };
}

// ─── Actualizar ───
export async function updateInstitutionAction(
  id: string,
  data: InstitutionUpdateData,
): Promise<UpdateResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "instituciones.manage")) {
    return { success: false, error: "Sin permiso" };
  }

  if (!/^[a-f\d]{24}$/i.test(id)) {
    return { success: false, error: "ID inválido" };
  }

  const parsed = institutionUpdateSchema.safeParse(data);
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

  const target = await prisma.institution.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      email: true,
      phone: true,
      active: true,
    },
  });

  if (!target) return { success: false, error: "Institución no encontrada" };

  try {
    const updated = await prisma.institution.update({
      where: { id },
      data: {
        name: parsed.data.name,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        active: parsed.data.active,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        email: true,
        phone: true,
        active: true,
      },
    });

    await auditLog({
      userId: actor.id,
      institutionId: id,
      action: "UPDATE",
      model: "Institution",
      recordId: id,
      before: target,
      after: updated,
    });

    revalidatePath("/instituciones");
    return { success: true };
  } catch (error) {
    console.error("Error al actualizar institución:", error);
    return { success: false, error: "No se pudo actualizar la institución." };
  }
}
