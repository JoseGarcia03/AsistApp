import { z } from "zod";

// Convierte string vacío a undefined antes de validar (Zod v4 + RHF).
const optionalObjectId = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "ID inválido")
    .optional(),
);

// Acepta Date o string "YYYY-MM-DD" del <input type="date"> y devuelve Date.
const dateField = (label: string) =>
  z.preprocess(
    (val) => {
      if (val instanceof Date) return val;
      if (typeof val === "string" && val.trim() !== "") {
        return new Date(val);
      }
      return val;
    },
    z.date({ message: `${label} inválida` }),
  );

const nameField = z
  .string()
  .trim()
  .min(2, "El nombre debe tener al menos 2 caracteres")
  .max(30, "El nombre no puede superar los 30 caracteres");

export const anioCreateSchema = z
  .object({
    name: nameField,
    startDate: dateField("Fecha de inicio"),
    endDate: dateField("Fecha de fin"),
    institutionId: optionalObjectId,
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "La fecha de fin debe ser posterior a la de inicio",
    path: ["endDate"],
  });

export type AnioCreateInput = z.infer<typeof anioCreateSchema>;

export const anioUpdateSchema = z
  .object({
    name: nameField,
    startDate: dateField("Fecha de inicio"),
    endDate: dateField("Fecha de fin"),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "La fecha de fin debe ser posterior a la de inicio",
    path: ["endDate"],
  });

export type AnioUpdateInput = z.infer<typeof anioUpdateSchema>;
