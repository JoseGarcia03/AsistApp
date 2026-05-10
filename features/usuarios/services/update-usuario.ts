"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";

import { auth } from "@/lib/instance/auth-better";
import { prisma } from "@/lib/client/prisma";
import {
  usuarioUpdateSchema,
  type UsuarioUpdateInput,
} from "@/lib/schemas/usuario-form-schema";
import { can, canEditUser, type Permission } from "@/lib/constants/permissions";

// Tipo que devolvemos al dialog para precargar el form
export type UsuarioForEdit = {
  id: string;
  name: string;
  lastname: string;
  email: string;
  document: string;
  role: Role;
  active: boolean;
  institutionId: string | null;
};

type GetResult =
  | { success: true; usuario: UsuarioForEdit }
  | { success: false; error: string };

type UpdateResult =
  | { success: true }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

// ---------------------------------------------------------------------------
// 1) Obtener el usuario para editar
// ---------------------------------------------------------------------------

export async function getUsuarioForEdit(usuarioId: string): Promise<GetResult> {
  // a. Sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return { success: false, error: "No autenticado" };
  }

  // b. Validar formato de id (evita el error de Prisma con ObjectId mal formado)
  if (!/^[a-f\d]{24}$/i.test(usuarioId)) {
    return { success: false, error: "ID inválido" };
  }

  // c. Traer el usuario
  const target = await prisma.user.findUnique({
    where: { id: usuarioId, deletedAt: null },
    select: {
      id: true,
      name: true,
      lastname: true,
      email: true,
      document: true,
      role: true,
      active: true,
      institutionId: true,
    },
  });

  if (!target) {
    return { success: false, error: "Usuario no encontrado" };
  }

  // d. Permiso: solo se puede ver para editar lo que se puede editar
  const actor = {
    id: session.user.id,
    role: session.user.role as Role,
    institutionId: session.user.institutionId as string | null,
  };

  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  return { success: true, usuario: target };
}

// ---------------------------------------------------------------------------
// 2) Actualizar el usuario
// ---------------------------------------------------------------------------

export async function updateUsuarioAction(
  usuarioId: string,
  data: UsuarioUpdateInput,
): Promise<UpdateResult> {
  // a. Sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return { success: false, error: "No autenticado" };
  }

  // b. Validar id
  if (!/^[a-f\d]{24}$/i.test(usuarioId)) {
    return { success: false, error: "ID inválido" };
  }

  // c. Validar shape de la data
  const parsed = usuarioUpdateSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  // d. Traer el target con los campos necesarios para verificar permisos
  const target = await prisma.user.findUnique({
    where: { id: usuarioId, deletedAt: null },
    select: { id: true, role: true, institutionId: true, name: true },
  });

  if (!target) {
    return { success: false, error: "Usuario no encontrado" };
  }

  // e. Permiso (mismo helper que la UI)
  const actor = {
    id: session.user.id,
    role: session.user.role as Role,
    institutionId: session.user.institutionId as string | null,
  };

  if (!canEditUser(actor, target)) {
    return { success: false, error: "No autorizado" };
  }

  // f. Resolver institutionId con prioridad de seguridad:
  //    Solo SUPER_ADMIN puede cambiar institución. Para todos los demás,
  //    ignoramos lo que vino del cliente y mantenemos la actual.

  if (parsed.data.role !== target.role) {
    const permissionByRole: Record<UsuarioUpdateInput["role"], Permission> = {
      SUPER_ADMIN: "usuarios.create_admin",
      ADMIN: "usuarios.create_admin",
      COORDINADOR: "usuarios.create_coordinador",
      PROFESOR: "usuarios.create_profesor",
      ESTUDIANTE: "usuarios.create_profesor", // mismo nivel que profesor
    };

    const requiredPerm = permissionByRole[parsed.data.role];
    if (!can(actor.role, requiredPerm)) {
      return {
        success: false,
        error: `No tienes permiso para asignar el rol ${parsed.data.role}`,
        fieldErrors: {
          role: [`No puedes asignar el rol ${parsed.data.role}`],
        },
      };
    }
  }
  const isSuperAdmin = actor.role === "SUPER_ADMIN";
  const finalInstitutionId = isSuperAdmin
    ? (parsed.data.institutionId ?? null)
    : target.institutionId;

  // g. Si SUPER_ADMIN está cambiando la institución, validar que exista
  if (
    isSuperAdmin &&
    finalInstitutionId !== null &&
    finalInstitutionId !== target.institutionId
  ) {
    const exists = await prisma.institution.findUnique({
      where: { id: finalInstitutionId },
      select: { id: true },
    });
    if (!exists) {
      return {
        success: false,
        error: "La institución seleccionada no existe",
        fieldErrors: { institutionId: ["Institución no encontrada"] },
      };
    }
  }

  // h. Update
  try {
    await prisma.user.update({
      where: { id: usuarioId },
      data: {
        name: parsed.data.name,
        lastname: parsed.data.lastname,
        role: parsed.data.role,
        active: parsed.data.active,
        institutionId: finalInstitutionId,
      },
    });

    revalidatePath("/usuarios");
    return { success: true };
  } catch (error) {
    console.error("Error al actualizar usuario:", error);
    return {
      success: false,
      error: "No se pudo actualizar el usuario. Intenta nuevamente.",
    };
  }
}
