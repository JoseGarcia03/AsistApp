import Skeleton from "@/components/ui/skeleton";

export default function AsignacionFormSkeleton() {
  return (
    <div className="space-y-5 py-4">
      {/* Institución (solo super admin) */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" /> {/* Label */}
        <Skeleton className="h-9 w-full" /> {/* Input */}
      </div>

      {/* Fila: Año escolar y Grupo */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" /> {/* Label */}
          <Skeleton className="h-9 w-full" /> {/* Input */}
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-16" /> {/* Label */}
          <Skeleton className="h-9 w-full" /> {/* Input */}
        </div>
      </div>

      {/* Fila: Materia y Profesor */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-16" /> {/* Label */}
          <Skeleton className="h-9 w-full" /> {/* Input */}
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" /> {/* Label */}
          <Skeleton className="h-9 w-full" /> {/* Input */}
        </div>
      </div>

      {/* Checkbox de suplencia */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-4 rounded-sm" />
        <Skeleton className="h-4 w-24" />
      </div>

      {/* Botones de acción */}
      <div className="flex justify-end gap-3 pt-2">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-28" />
      </div>
    </div>
  );
}
