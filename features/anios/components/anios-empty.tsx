import { CalendarRange } from "lucide-react";
import Link from "next/link";

interface AniosEmptyProps {
  hasFilters: boolean;
}

export default function AniosEmpty({ hasFilters }: AniosEmptyProps) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <CalendarRange className="h-10 w-10 text-text-muted" />
        <div>
          <p className="text-sm font-medium text-text-default">
            Sin resultados
          </p>
          <p className="text-sm text-text-secondary">
            No se encontraron años escolares con los filtros actuales.
          </p>
        </div>
        <Link href="/anos-escolares" className="btn-secondary text-sm">
          Limpiar filtros
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <CalendarRange className="h-10 w-10 text-text-muted" />
      <div>
        <p className="text-sm font-medium text-text-default">
          No hay años escolares
        </p>
        <p className="text-sm text-text-secondary">
          Crea el primer año escolar para comenzar.
        </p>
      </div>
      <Link href="?nuevo=true" className="btn-primary text-sm">
        <span>Crear año escolar</span>
      </Link>
    </div>
  );
}
