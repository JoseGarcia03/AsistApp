"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";

export default function AsignacionesHeaderActions() {
  const searchParams = useSearchParams();

  const buildHref = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("nuevo", "true");
    return `?${params.toString()}`;
  };

  return (
    <Link href={buildHref()} className="btn-primary">
      <Plus size={16} aria-hidden="true" />
      <span>Nueva asignación</span>
    </Link>
  );
}
