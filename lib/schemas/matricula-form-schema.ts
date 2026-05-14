import { z } from "zod";

const requiredObjectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "ID invalido");

const optionalObjectId = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "ID invalido")
    .optional(),
);

const optionalObservation = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z.string().trim().max(500, "Maximo 500 caracteres").optional(),
);

export const matriculaCreateSchema = z
  .object({
    groupId: requiredObjectId,
    schoolYearId: requiredObjectId,
    studentIds: z
      .array(requiredObjectId)
      .min(1, "Debes seleccionar al menos un alumno"),
    institutionId: optionalObjectId,
  })
  .superRefine((data, ctx) => {
    const uniqueCount = new Set(data.studentIds).size;
    if (uniqueCount !== data.studentIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["studentIds"],
        message: "No puedes repetir alumnos en la misma matricula",
      });
    }
  });

export type MatriculaCreateInput = z.infer<typeof matriculaCreateSchema>;

export const matriculaUpdateSchema = z.object({
  groupId: requiredObjectId,
});

export type MatriculaUpdateInput = z.infer<typeof matriculaUpdateSchema>;

export const matriculaWithdrawSchema = z.object({
  observations: optionalObservation,
});

export type MatriculaWithdrawInput = z.infer<typeof matriculaWithdrawSchema>;
