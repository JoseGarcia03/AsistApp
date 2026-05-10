import { z } from "zod";

/**
 * Schema base del form de creación de usuario.
 * Usado en cliente para validar antes de enviar.
 */
export const usuarioCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(50, "El nombre no puede superar los 50 caracteres"),

  lastname: z
    .string()
    .trim()
    .min(2, "El apellido debe tener al menos 2 caracteres")
    .max(50, "El apellido no puede superar los 50 caracteres"),

  email: z.string().trim().toLowerCase().email("Formato de email inválido"),

  document: z
    .string()
    .trim()
    .regex(/^\d+$/, "El documento solo puede contener números")
    .min(6, "El documento debe tener al menos 6 dígitos")
    .max(12, "El documento no puede superar los 12 dígitos"),

  role: z.enum(["SUPER_ADMIN", "ADMIN", "COORDINADOR", "PROFESOR"], {
    message: "Rol inválido",
  }),

  institutionId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "ID de institución inválido")
    .optional(),
});

/**
 * Tipo TypeScript inferido del schema.
 * Se usa para tipar el estado del form.
 */
export type UsuarioCreateInput = z.infer<typeof usuarioCreateSchema>;

export const usuarioUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(50, "El nombre no puede exceder 50 caracteres"),

  lastname: z
    .string()
    .trim()
    .min(2, "El apellido debe tener al menos 2 caracteres")
    .max(50, "El apellido no puede exceder 50 caracteres"),

  role: z.enum(
    ["SUPER_ADMIN", "ADMIN", "COORDINADOR", "PROFESOR", "ESTUDIANTE"],
    {
      message: "Rol inválido",
    },
  ),

  active: z.boolean(),

  // Solo SUPER_ADMIN podrá enviar este campo. El backend lo va a ignorar
  // si el actor no es SUPER_ADMIN (defensa en profundidad).
  institutionId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Institución inválida")
    .nullable()
    .optional(),
});

export type UsuarioUpdateInput = z.infer<typeof usuarioUpdateSchema>;
