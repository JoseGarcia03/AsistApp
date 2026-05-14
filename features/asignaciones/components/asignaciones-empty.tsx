import Link from "next/link";
import { Link2 } from "lucide-react";

interface Props {
  hasFilters: boolean;
}

export default function AsignacionesEmpty({ hasFilters }: Props) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <Link2 className="h-10 w-10 text-text-muted" />
        <p className="text-sm text-text-secondary">No se encontraron asignaciones con los filtros.</p>
        <Link href="/asignaciones" className="btn-secondary text-sm">
          Limpiar filtros
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <Link2 className="h-10 w-10 text-text-muted" />
      <p className="text-sm text-text-secondary">Crea la primera asignación para comenzar.</p>
      <Link href="?nuevo=true" className="btn-primary text-sm">
        Nueva asignación
      </Link>
    </div>
  );
}
