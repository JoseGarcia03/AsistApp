import Link from "next/link";
import EmptyState from "@/components/ui/empty-state";
import { UserCheck } from "lucide-react";

interface MatriculasEmptyProps {
  hasFilters: boolean;
  createHref?: string;
  clearHref?: string;
}

export default function MatriculasEmpty({
  hasFilters,
  createHref = "?matricular=true",
  clearHref = "/matriculas",
}: MatriculasEmptyProps) {
  if (hasFilters) {
    return (
      <EmptyState
        icon={UserCheck}
        title="Sin resultados"
        description="No encontramos matriculas con los filtros seleccionados."
        action={
          <Link href={clearHref} className="btn-secondary text-sm">
            Limpiar filtros
          </Link>
        }
      />
    );
  }

  return (
    <EmptyState
      icon={UserCheck}
      title="No hay matriculas registradas"
      description="Matricula el primer alumno para comenzar."
      action={
        <Link href={createHref} className="btn-primary text-sm">
          Matricular alumnos
        </Link>
      }
    />
  );
}
