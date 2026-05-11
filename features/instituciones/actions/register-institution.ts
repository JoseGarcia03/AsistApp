"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth/server";
import {
  institutionRegisterSchema,
  type InstitutionRegisterInput,
} from "@/lib/schemas/institution-form-schema";
import { prisma } from "@/lib/db/prisma";
import { auditLog } from "@/lib/helpers/audit-log";
import { slugify } from "@/lib/helpers/slugify";

export type RegisterInstitutionResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function registerInstitutionAction(
  input: InstitutionRegisterInput,
): Promise<RegisterInstitutionResult> {
  // 1. Validar input con Zod
  const validation = institutionRegisterSchema.safeParse(input);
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

  const expectedCode = process.env.REGISTRATION_CODE;
  if (!expectedCode) {
    console.error("REGISTRATION_CODE no está definido en el entorno.");
    return {
      success: false,
      error: "Registro no habilitado temporalmente. Contacta a soporte.",
    };
  }

  if (data.registrationCode !== expectedCode) {
    return {
      success: false,
      error: "Código de registro inválido",
      fieldErrors: { registrationCode: ["El código de registro no es válido"] },
    };
  }

  // 2. Resolver slug (si no viene, se genera automáticamente)
  const slug = data.slug || slugify(data.name);

  // 3. Verificar que el slug no exista ya
  const existingInstitution = await prisma.institution.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (existingInstitution) {
    return {
      success: false,
      error: "El slug ya está en uso",
      fieldErrors: { slug: ["Ya existe una institución con este slug"] },
    };
  }

  // 4. Crear institución
  let institution;
  try {
    institution = await prisma.institution.create({
      data: {
        name: data.name,
        slug,
        email: data.email || null,
        phone: data.phone || null,
        active: true,
      },
    });
  } catch (error) {
    console.error("Error al crear institución:", error);
    return {
      success: false,
      error: "No se pudo crear la institución. Intenta nuevamente.",
    };
  }

  // 5. Crear el usuario ADMIN vía Better Auth
  try {
    await auth.api.signUpEmail({
      body: {
        email: data.adminEmail,
        password: data.adminPassword,
        name: data.adminName,
        lastname: data.adminLastname,
        document: data.adminDocument,
        role: "ADMIN",
        institutionId: institution.id,
        emailVerified: false,
        lastLoginAt: null,
        deletedAt: null,
      },
    });

    // 6. Buscar el usuario recién creado para auditarlo
    const createdAdmin = await prisma.user.findFirst({
      where: {
        email: data.adminEmail,
        institutionId: institution.id,
      },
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

    // 7. Audit logs
    await auditLog({
      userId: createdAdmin?.id ?? data.adminEmail,
      institutionId: institution.id,
      action: "CREATE",
      model: "Institution",
      recordId: institution.id,
      after: institution,
    });

    if (createdAdmin) {
      await auditLog({
        userId: createdAdmin.id,
        institutionId: institution.id,
        action: "CREATE",
        model: "User",
        recordId: createdAdmin.id,
        after: createdAdmin,
      });
    }

    revalidatePath("/instituciones");

    return { success: true };
  } catch (error) {
    console.error("Error al crear el administrador:", error);
    // La institución ya fue creada. No hacemos rollback automático (MongoDB),
    // pero informamos el error para que se pueda reintentar o contactar a soporte.
    return {
      success: false,
      error:
        "Institución creada, pero falló la creación del administrador. Intenta de nuevo o contacta a soporte.",
    };
  }
}
