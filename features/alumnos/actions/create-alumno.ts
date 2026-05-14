"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth/server";
import {
  alumnoCreateSchema,
  type AlumnoCreateInput,
} from "@/lib/schemas/alumno-form-schema";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { generateTemporaryPassword } from "@/lib/helpers/generate-password";
import { auditLog } from "@/lib/helpers/audit-log";
import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helpers/resolve-institution-id";

type CreateAlumnoResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createAlumnoAction(
  input: AlumnoCreateInput,
): Promise<CreateAlumnoResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "alumnos.create")) {
    return { success: false, error: "Sin permiso para crear alumnos" };
  }

  const parsed = alumnoCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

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

  if (!resolved.institutionId) {
    return { success: false, error: "Institución requerida" };
  }

  const finalInstitutionId = resolved.institutionId;

  const existing = await prisma.user.findFirst({
    where: {
      institutionId: finalInstitutionId,
      OR: [{ email: parsed.data.email }, { document: parsed.data.document }],
    },
    select: { email: true, document: true },
  });

  if (existing) {
    const fieldErrors: Record<string, string[]> = {};
    if (existing.email === parsed.data.email) {
      fieldErrors.email = ["Ya existe un alumno con este email"];
    }
    if (existing.document === parsed.data.document) {
      fieldErrors.document = ["Ya existe un alumno con este documento"];
    }
    return { success: false, error: "El alumno ya existe", fieldErrors };
  }

  const temporaryPassword = generateTemporaryPassword();

  try {
    const user = await auth.api.signUpEmail({
      body: {
        email: parsed.data.email,
        password: temporaryPassword,
        name: parsed.data.name,
        lastname: parsed.data.lastname,
        document: parsed.data.document,
        role: "ESTUDIANTE",
        institutionId: finalInstitutionId,
        emailVerified: false,
        lastLoginAt: null,
        deletedAt: null,
      },
    });

    if (!user) throw new Error("Error en el registro de Better Auth");

    const created = await prisma.user.findFirst({
      where: { email: parsed.data.email, institutionId: finalInstitutionId },
      select: {
        id: true,
        name: true,
        lastname: true,
        email: true,
        document: true,
        role: true,
        active: true,
        institutionId: true,
        createdAt: true,
      },
    });

    if (created) {
      await auditLog({
        userId: actor.id,
        institutionId: finalInstitutionId,
        action: "CREATE",
        model: "User",
        recordId: created.id,
        after: created,
      });
    }

    revalidatePath("/alumnos");
    return { success: true };
  } catch (error) {
    console.error("Error al crear alumno:", error);
    return { success: false, error: "No se pudo crear el alumno. Intenta nuevamente." };
  }
}
