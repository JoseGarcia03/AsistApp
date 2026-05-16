import Skeleton from "@/components/ui/skeleton";

export default function MatriculaFormSkeleton() {
  return (
    <div className="space-y-5 py-4">
      {/* Institución (solo super admin) */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" /> {/* Label */}
        <Skeleton className="h-9 w-full" /> {/* Input */}
      </div>

      {/* Año escolar */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" /> {/* Label */}
        <Skeleton className="h-9 w-full" /> {/* Input */}
      </div>

      {/* Grupo */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" /> {/* Label */}
        <Skeleton className="h-9 w-full" /> {/* Input */}
      </div>

      {/* Alumnos disponibles: buscador + lista */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-36" /> {/* Label */}
        <Skeleton className="h-9 w-full" /> {/* Search input */}
        <Skeleton className="h-4 w-48" /> {/* Counter */}
        <div className="space-y-1 rounded-md border border-border-default p-2">
          <Skeleton className="h-8 w-full" /> {/* Student row */}
          <Skeleton className="h-8 w-full" /> {/* Student row */}
          <Skeleton className="h-8 w-full" /> {/* Student row */}
        </div>
      </div>

      {/* Botones de acción */}
      <div className="flex justify-end gap-3 pt-2">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-28" />
      </div>
    </div>
  );
}
