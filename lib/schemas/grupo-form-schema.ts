import { z } from "zod";

// Convierte string vacío a undefined antes de validar.
// Así el .optional() aplica correctamente en Zod v4.
const optionalObjectId = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "ID inválido")
    .optional(),
);

const optionalText = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z.string().trim().max(200, "Máximo 200 caracteres").optional(),
);

export const grupoCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(50, "El nombre no puede superar los 50 caracteres"),

  description: optionalText,

  directorId: optionalObjectId,

  institutionId: optionalObjectId,
});

export type GrupoCreateInput = z.infer<typeof grupoCreateSchema>;

export const grupoUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(50, "El nombre no puede superar los 50 caracteres"),

  description: optionalText,

  directorId: optionalObjectId,
});

export type GrupoUpdateInput = z.infer<typeof grupoUpdateSchema>;
