"use client";

import Link from "next/link";
import { UserPlus } from "lucide-react";
import { useSearchParams } from "next/navigation";

export default function AlumnosHeaderActions() {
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
        <UserPlus size={16} aria-hidden="true" />
        <span>Nuevo alumno</span>
      </Link>
    </div>
  );
}
