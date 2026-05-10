"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/client/auth-client";
import { feedback } from "@/lib/instance/feedback-toast";

export default function LogoutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const handleLogout = async () => {
    setIsPending(true);
    const toastId = feedback.loading("Cerrando sesión...");

    try {
      await authClient.signOut();
      feedback.dismiss(toastId);
      router.push("/login");
    } catch {
      feedback.dismiss(toastId);
      feedback.error("Error al cerrar sesión. Intente nuevamente");
      setIsPending(false); // solo en error: en éxito, navegamos fuera
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isPending}
      aria-busy={isPending}
      className="sidebar-item-danger"
    >
      <LogOut size={16} aria-hidden="true" />
      <span>{isPending ? "Cerrando sesión..." : "Cerrar sesión"}</span>
    </button>
  );
}
