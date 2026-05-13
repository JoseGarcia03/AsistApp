import { Users2 } from "lucide-react";
import Link from "next/link";

interface GruposEmptyProps {
  hasFilters: boolean;
}

export default function GruposEmpty({ hasFilters }: GruposEmptyProps) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <Users2 className="h-10 w-10 text-text-muted" />
        <div>
          <p className="text-sm font-medium text-text-default">
            Sin resultados
          </p>
          <p className="text-sm text-text-secondary">
            No se encontraron grupos con los filtros actuales.
          </p>
        </div>
        <Link href="/grupos" className="btn-secondary text-sm">
          Limpiar filtros
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <Users2 className="h-10 w-10 text-text-muted" />
      <div>
        <p className="text-sm font-medium text-text-default">No hay grupos</p>
        <p className="text-sm text-text-secondary">
          Crea el primer grupo para comenzar.
        </p>
      </div>
      <Link href="?nuevo=true" className="btn-primary text-sm">
        <span>Crear grupo</span>
      </Link>
    </div>
  );
}
