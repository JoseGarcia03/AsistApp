"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import Sidebar from "./sidebar";
import { auth } from "@/lib/auth/server";

type Session = typeof auth.$Infer.Session;

interface SidebarShellProps {
  session: Session;
  institutionName?: string | null;
}

export default function SidebarShell({
  session,
  institutionName,
}: SidebarShellProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Cerrar el sidebar al cambiar de ruta
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Bloquear scroll del body cuando está abierto
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Botón hamburguesa — solo mobile */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-30 p-2 rounded-md bg-white border border-[#E8E8E5] text-[#37352F] hover:bg-[#FBFBFA] transition-colors shadow-sm"
        aria-label="Abrir menú"
      >
        <Menu size={18} />
      </button>

      {/* Sidebar desktop — siempre visible */}
      <div className="hidden lg:block">
        <Sidebar session={session} institutionName={institutionName} />
      </div>

      {/* Overlay — solo mobile cuando está abierto */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/40"
          aria-hidden="true"
        />
      )}

      {/* Sidebar mobile — drawer deslizable */}
      <div
        className={`lg:hidden fixed inset-y-0 left-0 z-50 transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="relative h-full">
          <Sidebar
            session={session}
            institutionName={institutionName}
            onNavigate={() => setOpen(false)}
          />
          <button
            onClick={() => setOpen(false)}
            className="absolute top-3 right-3 p-1.5 rounded-md text-[#9B9A97] hover:bg-[#37352F]/5 transition-colors"
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </>
  );
}
