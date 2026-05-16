import Skeleton from "@/components/ui/skeleton";

export default function InstitucionesCardsSkeleton() {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <li
          key={i}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          {/* Línea 1: nombre + status badge */}
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          {/* Línea 2: slug */}
          <Skeleton className="mt-1 h-3 w-28" />
          {/* Separador */}
          <div className="my-3 h-px bg-border-subtle" />
          {/* Línea 3: email + teléfono */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-3 w-3" /> {/* bullet */}
            <Skeleton className="h-3 w-24" />
          </div>
          {/* Línea 4: admin + usuarios */}
          <Skeleton className="mt-2 h-3 w-44" />
          {/* Línea 5: fecha creación */}
          <Skeleton className="mt-1 h-3 w-20" />
        </li>
      ))}
    </ul>
  );
}
