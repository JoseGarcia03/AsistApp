import Skeleton from "@/components/ui/skeleton";

export default function InstitucionFormSkeleton() {
  return (
    <div className="space-y-5 py-4">
      {/* Nombre */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" /> {/* Label */}
        <Skeleton className="h-9 w-full" /> {/* Input */}
      </div>

      {/* Slug (disabled, readonly) */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-10" /> {/* Label */}
        <Skeleton className="h-9 w-full" /> {/* Input */}
        <Skeleton className="h-3 w-44" /> {/* Hint */}
      </div>

      {/* Fila: Email y Teléfono */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>

      {/* Estado (select) */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-9 w-full" />
      </div>

      {/* Botones de acción */}
      <div className="flex justify-end gap-3 pt-2">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-28" />
      </div>
    </div>
  );
}
