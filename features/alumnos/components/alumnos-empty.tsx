import { GraduationCap } from "lucide-react";

interface Props {
  hasFilters: boolean;
}

export default function AlumnosEmpty({ hasFilters }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-subtle text-text-muted">
        <GraduationCap size={24} />
      </div>
      <div>
        <p className="text-sm font-medium text-text-default">
          {hasFilters ? "Sin resultados" : "No hay alumnos registrados"}
        </p>
        <p className="mt-1 text-xs text-text-muted">
          {hasFilters
            ? "Probá ajustando los filtros de búsqueda."
            : "Creá el primer alumno con el botón de arriba."}
        </p>
      </div>
    </div>
  );
}
