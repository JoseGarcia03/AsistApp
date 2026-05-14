import { z } from "zod";

const optionalObjectId = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "ID inválido")
    .optional(),
);

const requiredObjectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "ID inválido");

const optionalDate = z.preprocess(
  (val) => {
    if (val === "" || val === null || val === undefined) return undefined;
    if (val instanceof Date) return val;
    if (typeof val === "string") return new Date(val);
    return val;
  },
  z.date({ message: "Fecha inválida" }).optional(),
);

export const asignacionCreateSchema = z
  .object({
    schoolYearId: requiredObjectId,
    groupId: requiredObjectId,
    subjectId: requiredObjectId,
    teacherId: requiredObjectId,
    institutionId: optionalObjectId,
    isSubstitute: z.boolean().default(false),
    substitutingFor: optionalObjectId,
    substituteFrom: optionalDate,
    substituteTo: optionalDate,
  })
  .superRefine((data, ctx) => {
    if (!data.isSubstitute) return;

    if (!data.substitutingFor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["substitutingFor"],
        message: "Debes seleccionar la asignación titular",
      });
    }

    if (!data.substituteFrom || !data.substituteTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["substituteFrom"],
        message: "La suplencia requiere fecha inicio y fin",
      });
      return;
    }

    if (data.substituteTo < data.substituteFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["substituteTo"],
        message: "La fecha fin debe ser igual o posterior a inicio",
      });
    }
  });

export type AsignacionCreateInput = z.infer<typeof asignacionCreateSchema>;

export const asignacionUpdateSchema = z
  .object({
    schoolYearId: requiredObjectId,
    groupId: requiredObjectId,
    subjectId: requiredObjectId,
    teacherId: requiredObjectId,
    isSubstitute: z.boolean().default(false),
    substitutingFor: optionalObjectId,
    substituteFrom: optionalDate,
    substituteTo: optionalDate,
  })
  .superRefine((data, ctx) => {
    if (!data.isSubstitute) return;

    if (!data.substitutingFor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["substitutingFor"],
        message: "Debes seleccionar la asignación titular",
      });
    }

    if (!data.substituteFrom || !data.substituteTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["substituteFrom"],
        message: "La suplencia requiere fecha inicio y fin",
      });
      return;
    }

    if (data.substituteTo < data.substituteFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["substituteTo"],
        message: "La fecha fin debe ser igual o posterior a inicio",
      });
    }
  });

export type AsignacionUpdateInput = z.infer<typeof asignacionUpdateSchema>;
