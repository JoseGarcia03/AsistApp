"use server";

import { headers } from "next/headers";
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

export type CreateUsuarioResult =
  | { success: true; password: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createUsuarioAction(
  input: UsuarioCreateInput,
): Promise<CreateUsuarioResult> {
  // 1. Validar sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return { success: false, error: "No autenticado" };
  }

  const creatorRole = session.user.role as Role;
  const creatorInstitutionId = session.user.institutionId ?? null;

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
  let finalInstitutionId: string | null;

  if (creatorRole === "SUPER_ADMIN") {
    // SUPER_ADMIN puede elegir institución (o ninguna si crea otro SUPER_ADMIN)
    if (data.role === "SUPER_ADMIN") {
      finalInstitutionId = null;
    } else {
      if (!data.institutionId) {
        return {
          success: false,
          error: "La institución es requerida",
          fieldErrors: { institutionId: ["Debe seleccionar una institución"] },
        };
      }
      finalInstitutionId = data.institutionId;
    }
  } else {
    // ADMIN/COORDINADOR: forzado a su propia institución (ignora lo que mandó el cliente)
    if (!creatorInstitutionId) {
      return {
        success: false,
        error: "Tu cuenta no tiene institución asignada",
      };
    }
    finalInstitutionId = creatorInstitutionId;
  }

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
    await auth.api.signUpEmail({
      body: {
        email: data.email,
        password: temporaryPassword,
        name: data.name,
        lastname: data.lastname,
        document: data.document,
      },
    });

    // 8. Ubicar el usuario recién creado
    const createdUser = await prisma.user.findFirst({
      where: { email: data.email },
      select: { id: true },
      orderBy: { createdAt: "desc" }, // el más reciente, por si acaso
    });

    if (!createdUser) {
      return {
        success: false,
        error: "Usuario creado pero no encontrado para actualizar campos",
      };
    }

    // 9. Actualizar role, institución y emailVerified
    await prisma.user.update({
      where: { id: createdUser.id },
      data: {
        role: data.role,
        institutionId: finalInstitutionId,
        emailVerified: true,
      },
    });

    // 10. Revalidar cache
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
