"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2 } from "lucide-react";
import InstitutionRegisterForm from "@/features/instituciones/components/institucion-register-form";

export default function RegistroPage() {
  const [success, setSuccess] = useState(false);

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-subtle px-4">
        <div className="w-full max-w-2xl rounded-2xl border border-[#e8e8e5] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-full bg-primary-50 p-2 text-primary-600">
              <Building2 size={20} />
            </div>
            <h1 className="text-lg font-semibold text-text-default">
              Institución creada
            </h1>
          </div>

          <p className="text-sm text-text-secondary">
            La institución y tu cuenta de administrador fueron creadas
            exitosamente. Ahora podés iniciar sesión con tu correo electrónico y
            la contraseña que elegiste.
          </p>

          <Link
            href="/login"
            className="btn-primary mt-6 flex w-full justify-center"
            style={{ height: "38px" }}
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-subtle px-4 py-8">
      <div className="w-full max-w-2xl rounded-2xl border border-[#e8e8e5] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-full bg-primary-50 p-2 text-primary-600">
            <Building2 size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-text-default">
              Registro de institución
            </h1>
            <p className="mt-0.5 text-xs text-text-secondary">
              Solicitá el alta de tu colegio y creá tu cuenta de administrador
            </p>
          </div>
        </div>

        <InstitutionRegisterForm onSuccess={() => setSuccess(true)} />

        <p className="mt-5 text-center text-xs text-text-muted">
          ¿Ya tenés una cuenta?{" "}
          <Link href="/login" className="text-primary-600 hover:underline">
            Iniciá sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
