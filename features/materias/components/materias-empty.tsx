import { BookOpen } from "lucide-react";
import Link from "next/link";

interface MateriasEmptyProps {
  hasFilters: boolean;
}

export default function MateriasEmpty({ hasFilters }: MateriasEmptyProps) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <BookOpen className="h-10 w-10 text-text-muted" />
        <div>
          <p className="text-sm font-medium text-text-default">
            Sin resultados
          </p>
          <p className="text-sm text-text-secondary">
            No se encontraron materias con los filtros actuales.
          </p>
        </div>
        <Link href="/materias" className="btn-secondary text-sm">
          Limpiar filtros
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <BookOpen className="h-10 w-10 text-text-muted" />
      <div>
        <p className="text-sm font-medium text-text-default">No hay materias</p>
        <p className="text-sm text-text-secondary">
          Crea la primera materia para comenzar.
        </p>
      </div>
      <Link href="?nuevo=true" className="btn-primary text-sm">
        <span>Crear materia</span>
      </Link>
    </div>
  );
}
