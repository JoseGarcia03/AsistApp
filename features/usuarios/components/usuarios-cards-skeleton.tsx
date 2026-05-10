import Skeleton from "@/components/ui/skeleton";

export default function UsuariosCardsSkeleton() {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <li
          key={i}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          {/* Línea 1: nombre + rol badge */}
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          {/* Línea 2: email */}
          <Skeleton className="mt-1 h-4 w-48" />
          {/* Separador */}
          <div className="my-3 h-px bg-border-subtle" />
          {/* Línea 3: info compacta */}
          <div className="flex items-center gap-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-14 rounded-full" />
            <Skeleton className="h-3 w-20" />
          </div>
        </li>
      ))}
    </ul>
  );
}
