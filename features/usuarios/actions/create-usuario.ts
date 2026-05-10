"use server";

import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { auth } from "@/lib/instance/auth-better";
import {
  usuarioCreateSchema,
  type UsuarioCreateInput,
} from "@/lib/schemas/usuario-form-schema";
import { can } from "@/lib/constants/permissions";
import { prisma } from "@/lib/client/prisma";
import { generateTemporaryPassword } from "@/lib/helper/generate-password";
import { auditLog } from "@/lib/helper/audit-log";
import { getActor } from "@/lib/helper/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helper/resolve-institution-id";

export type CreateUsuarioResult =
  | { success: true; password: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createUsuarioAction(
  input: UsuarioCreateInput,
): Promise<CreateUsuarioResult> {
  // 1. Validar sesión
  const actor = await getActor();
  if (!actor) {
    return { success: false, error: "No autenticado" };
  }

  const creatorRole = actor.role as Role;
  const creatorInstitutionId = actor.institutionId ?? null;

  // 2. Validar input con Zod
  const validation = usuarioCreateSchema.safeParse(input);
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

  // 3. Validar permiso según rol que se intenta crear
  const permissionByRole: Record<typeof data.role, string> = {
    SUPER_ADMIN: "usuarios.create_admin",
    ADMIN: "usuarios.create_admin",
    COORDINADOR: "usuarios.create_coordinador",
    PROFESOR: "usuarios.create_profesor",
  };

  const requiredPermission = permissionByRole[data.role];
  if (!can(creatorRole, requiredPermission as never)) {
    return {
      success: false,
      error: `No tienes permiso para crear usuarios con rol ${data.role}`,
    };
  }

  // 4. Resolver institutionId
  // SUPER_ADMIN puede crear otro SUPER_ADMIN sin institución
  const allowGlobal = data.role === "SUPER_ADMIN";

  const resolved = resolveInstitutionIdForCreate({
    actor,
    requested: data.institutionId,
    allowSuperAdminGlobal: allowGlobal,
  });

  if (!resolved.ok) {
    return {
      success: false,
      error: resolved.error,
      fieldErrors: resolved.fieldErrors,
    };
  }

  const finalInstitutionId = resolved.institutionId;

  // 5. Verificar que email y documento no existan ya en esa institución
  const existingUser = await prisma.user.findFirst({
    where: {
      institutionId: finalInstitutionId,
      OR: [{ email: data.email }, { document: data.document }],
    },
    select: { email: true, document: true },
  });

  if (existingUser) {
    const fieldErrors: Record<string, string[]> = {};
    if (existingUser.email === data.email) {
      fieldErrors.email = ["Ya existe un usuario con este email"];
    }
    if (existingUser.document === data.document) {
      fieldErrors.document = ["Ya existe un usuario con este documento"];
    }
    return {
      success: false,
      error: "El usuario ya existe",
      fieldErrors,
    };
  }

  // 6. Generar password temporal
  const temporaryPassword = generateTemporaryPassword();

  // 7. Crear usuario vía Better Auth
  try {
    // Better Auth creará el User y el Account atómicamente
    const user = await auth.api.signUpEmail({
      body: {
        email: data.email,
        password: temporaryPassword,
        name: data.name,
        lastname: data.lastname,
        document: data.document,
        role: data.role,
        institutionId: finalInstitutionId,
        emailVerified: false,
        // Forzamos valores iniciales si los necesitas explícitamente
        lastLoginAt: null,
        deletedAt: null,
      },
    });

    if (!user) {
      throw new Error("Error en el registro de Better Auth");
    }

    // Traer el user recién creado para auditarlo con shape limpio
    const createdUser = await prisma.user.findFirst({
      where: { email: data.email, institutionId: finalInstitutionId },
      select: {
        id: true,
        name: true,
        lastname: true,
        email: true,
        document: true,
        role: true,
        active: true,
        institutionId: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    if (createdUser) {
      await auditLog({
        userId: actor.id,
        institutionId: finalInstitutionId,
        action: "CREATE",
        model: "User",
        recordId: createdUser.id,
        after: createdUser,
      });
    }

    revalidatePath("/usuarios");

    return { success: true, password: temporaryPassword };
  } catch (error) {
    console.error("Error al crear usuario:", error);
    return {
      success: false,
      error: "No se pudo crear el usuario. Intenta nuevamente.",
    };
  }
}
