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

// Mnemónico corto de la materia (ej: MAT, FIS, LEN, BIO).
// Normaliza a mayúsculas. Solo letras y guiones, 2 a 6 caracteres.
const optionalCode = z.preprocess(
  (val) => {
    if (typeof val !== "string") return val;
    const trimmed = val.trim().toUpperCase();
    return trimmed === "" ? undefined : trimmed;
  },
  z
    .string()
    .regex(
      /^[A-Z-]{2,6}$/,
      "El código debe tener 2 a 6 letras (mayúsculas o guiones)",
    )
    .optional(),
);

export const materiaCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(60, "El nombre no puede superar los 60 caracteres"),

  code: optionalCode,

  description: optionalText,

  institutionId: optionalObjectId,
});

export type MateriaCreateInput = z.infer<typeof materiaCreateSchema>;

export const materiaUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(60, "El nombre no puede superar los 60 caracteres"),

  code: optionalCode,

  description: optionalText,
});

export type MateriaUpdateInput = z.infer<typeof materiaUpdateSchema>;
