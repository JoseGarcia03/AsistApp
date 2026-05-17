"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import InputField from "@/components/forms/input-field";
import { authClient } from "@/lib/auth/client";
import { feedback } from "@/lib/helpers/feedback-toast";
import { loginSchema, LoginSchema } from "@/lib/schemas/auth.schema";

export default function LoginForm() {
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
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
        rememberMe,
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

  const passwordRegistration = register("password");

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

      <div className="space-y-1">
        <label
          htmlFor={passwordRegistration.name}
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: 500,
            color: "var(--color-text-default)",
          }}
        >
          Contraseña
        </label>
        <div className="relative">
          <input
            id={passwordRegistration.name}
            {...passwordRegistration}
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={isPending}
            className="notion-input pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isPending}
            className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center text-text-muted hover:text-text-default disabled:opacity-50"
            style={{ width: "44px", height: "44px" }}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPassword ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password?.message && (
          <p
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-no-asistio-text)",
            }}
            role="alert"
          >
            {errors.password.message}
          </p>
        )}
      </div>

      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          disabled={isPending}
          className="h-4 w-4 rounded border-border-default"
          style={{ accentColor: "var(--color-primary-600)" }}
        />
        <span
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-text-default)",
          }}
        >
          Recordarme
        </span>
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
        style={{ height: "38px" }}
      >
        {isPending ? "Iniciando sesión..." : "Ingresar"}
      </button>

      <p
        className="text-center"
        style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-text-muted)",
        }}
      >
        ¿No tenés una institución?{" "}
        <Link href="/registro" className="text-primary-600 hover:underline">
          Registrate
        </Link>
      </p>
    </form>
  );
}
