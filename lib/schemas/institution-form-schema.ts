import { z } from "zod";

/**
 * Schema para el registro autogestionado de una institución + primer ADMIN.
 * Se usa en la página pública /registro (sin sesión requerida).
 */
export const institutionRegisterSchema = z
  .object({
    // ── Institución ──
    name: z
      .string()
      .trim()
      .min(3, "El nombre debe tener al menos 3 caracteres")
      .max(100, "El nombre no puede superar los 100 caracteres"),

    slug: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .refine((val) => !val || val.length >= 3, {
        message: "El slug debe tener al menos 2 caracteres",
      })
      .refine((val) => !val || val.length <= 50, {
        message: "El slug no puede superar los 50 caracteres",
      })
      .refine((val) => !val || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val), {
        message:
          "El slug solo puede contener letras minúsculas, números y guiones",
      }),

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

    // ── Primer ADMIN ──
    adminName: z
      .string()
      .trim()
      .min(2, "El nombre debe tener al menos 2 caracteres")
      .max(50, "El nombre no puede superar los 50 caracteres"),

    adminLastname: z
      .string()
      .trim()
      .min(2, "El apellido debe tener al menos 2 caracteres")
      .max(50, "El apellido no puede superar los 50 caracteres"),

    adminEmail: z
      .string()
      .trim()
      .toLowerCase()
      .check(z.email("Ingrese un correo electrónico válido")),

    adminDocument: z
      .string()
      .trim()
      .regex(/^\d+$/, "El documento solo puede contener números")
      .min(6, "El documento debe tener al menos 6 dígitos")
      .max(12, "El documento no puede superar los 12 dígitos"),

    adminPassword: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres")
      .max(128, "La contraseña no puede superar los 128 caracteres"),

    adminPasswordConfirmation: z.string(),

    // ── Código de registro ──
    registrationCode: z.string().min(1, "El código de registro es requerido"),
  })
  .refine((data) => data.adminPassword === data.adminPasswordConfirmation, {
    message: "Las contraseñas no coinciden",
    path: ["adminPasswordConfirmation"],
  });

export type InstitutionRegisterInput = z.infer<
  typeof institutionRegisterSchema
>;

// Crear internamente la institucion
export const institutionCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .max(100, "El nombre no puede superar los 100 caracteres"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .refine((val) => !val || val.length >= 3, {
      message: "El slug debe tener al menos 2 caracteres",
    })
    .refine((val) => !val || val.length <= 50, {
      message: "El slug no puede superar los 50 caracteres",
    })
    .refine((val) => !val || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val), {
      message:
        "El slug solo puede contener letras minúsculas, números y guiones",
    }),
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
});

export type InstitutionCreateInput = z.infer<typeof institutionCreateSchema>;

export const institutionUpdateSchema = z.object({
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

export type InstitutionUpdateInput = z.infer<typeof institutionUpdateSchema>;
