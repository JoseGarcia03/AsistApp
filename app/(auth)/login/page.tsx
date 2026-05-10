import LoginContainer from "@/features/auth/login/login-container";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Iniciar Sesión",
  description:
    "Accede al panel de control de AsistApp para gestionar la asistencia escolar de forma segura.",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <LoginContainer />
    </div>
  );
}
