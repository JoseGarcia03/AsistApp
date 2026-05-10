"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";

export default function UsuariosHeaderActions() {
  const searchParams = useSearchParams();

  // Construye una URL que preserve los filtros actuales y abra el modal
  const buildHref = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("nuevo", "true");
    return `?${params.toString()}`;
  };

  return (
    <div className="flex gap-2">
      <Link href={buildHref()} className="btn-primary">
        <Plus size={16} aria-hidden="true" />
        <span>Nuevo usuario</span>
      </Link>
    </div>
  );
}
