import z from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "El correo electrónico es requerido")
    .check(z.email("Ingrese un correo electrónico válido")),
  password: z
    .string()
    .min(1, "La contraseña es requerida")
    .min(8, "La contraseña debe tener mínimo 8 caracteres"),
});

export type LoginSchema = z.infer<typeof loginSchema>;
