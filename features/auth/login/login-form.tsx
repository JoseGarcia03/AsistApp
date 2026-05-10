"use client";

import InputField from "@/components/inputs/input-field";
import { authClient } from "@/lib/client/auth-client";
import { feedback } from "@/lib/instance/feedback-toast";
import { loginSchema, LoginSchema } from "@/lib/schemas/auth.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";

export default function LoginForm() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({ resolver: zodResolver(loginSchema) });

  const onSubmit = (data: LoginSchema) => {
    startTransition(async () => {
      const loading = feedback.loading("Iniciando sesión...");

      const { error } = await authClient.signIn.email({
        email: data.email,
        password: data.password,
      });

      feedback.dismiss(loading);

      if (error) {
        const messages: Record<string, string> = {
          INVALID_EMAIL_OR_PASSWORD:
            "Correo electrónico o contraseña incorrectos",
          USER_NOT_FOUND: "No existe una cuenta con este correo electrónico",
          TOO_MANY_REQUESTS: "Demasiados intentos fallidos. Intente más tarde",
        };

        feedback.error(
          messages[error.code ?? ""] ??
            "Error al iniciar sesión. Intente nuevamente",
        );
        return;
      }

      feedback.success("Bienvenido al sistema");
      router.refresh();
      router.push("/dashboard");
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <InputField
        disabled={isPending}
        label="Correo electrónico"
        type="email"
        placeholder="correo@instituto.com"
        autoComplete="email"
        registration={register("email")}
        error={errors.email}
      />
      <InputField
        disabled={isPending}
        label="Contraseña"
        type="password"
        placeholder="••••••••"
        autoComplete="current-password"
        registration={register("password")}
        error={errors.password}
      />

      <button
        type="submit"
        disabled={isPending}
        className="btn-primary mt-2 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
        style={{ height: "38px" }}
      >
        {isPending ? "Iniciando sesión..." : "Ingresar"}
      </button>
    </form>
  );
}
