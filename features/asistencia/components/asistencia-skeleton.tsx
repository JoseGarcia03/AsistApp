import Skeleton from "@/components/ui/skeleton";

interface AsistenciaSkeletonProps {
  variant: "panel" | "take-view";
  count?: number;
}

export default function AsistenciaSkeleton({
  variant,
  count,
}: AsistenciaSkeletonProps) {
  if (variant === "panel") {
    const items = count ?? 3;
    return (
      <div className="flex flex-col gap-3 p-4" role="status" aria-label="Cargando panel de asistencia">
        {Array.from({ length: items }).map((_, i) => (
          <div
            key={i}
            className="rounded-lg border border-border-default bg-bg-default p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-2/5" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-12" />
            </div>
          </div>
        ))}
        <span className="sr-only">Cargando...</span>
      </div>
    );
  }

  // take-view
  const items = count ?? 8;
  return (
    <div className="flex flex-col gap-2 p-4" role="status" aria-label="Cargando lista de estudiantes">
      {Array.from({ length: items }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-lg border border-border-default bg-bg-default p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <Skeleton className="h-4 w-2/5" />
          <div className="flex gap-1.5">
            {Array.from({ length: 5 }).map((_, j) => (
              <Skeleton key={j} className="h-8 w-16 rounded-full" />
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">Cargando...</span>
    </div>
  );
}
