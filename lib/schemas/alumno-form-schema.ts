import { z } from "zod";

export const alumnoCreateSchema = z.object({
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

  institutionId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "ID de institución inválido")
    .optional(),
});

export type AlumnoCreateInput = z.infer<typeof alumnoCreateSchema>;

export const alumnoUpdateSchema = z.object({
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

  institutionId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Institución inválida")
    .nullable()
    .optional(),
});

export type AlumnoUpdateInput = z.infer<typeof alumnoUpdateSchema>;
