import Skeleton from "@/components/ui/skeleton";

export default function InstitucionesLoading() {
  return (
    <div className="flex h-full flex-col">
      {/* Header skeleton */}
      <header className="shrink-0 border-b border-(--color-border-subtle) px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0 space-y-1">
            <Skeleton className="h-5 w-44 sm:h-6 sm:w-52" />
            <Skeleton className="h-4 w-64 sm:h-4 sm:w-72" />
          </div>
        </div>
      </header>

      {/* Filters skeleton */}
      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Skeleton className="h-9 w-full sm:max-w-xs" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>

      {/* Table skeleton (desktop) */}
      <div className="hidden flex-1 overflow-auto lg:block">
        <table className="notion-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Slug</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Admin</th>
              <th>Usuarios</th>
              <th>Estado</th>
              <th>Creada</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }).map((_, i) => (
              <tr key={i}>
                <td>
                  <Skeleton className="h-4 w-32" />
                </td>
                <td>
                  <Skeleton className="h-4 w-28" />
                </td>
                <td>
                  <Skeleton className="h-4 w-36" />
                </td>
                <td>
                  <Skeleton className="h-4 w-24" />
                </td>
                <td>
                  <Skeleton className="h-4 w-28" />
                </td>
                <td>
                  <Skeleton className="h-4 w-8" />
                </td>
                <td>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </td>
                <td>
                  <Skeleton className="h-4 w-20" />
                </td>
                <td>
                  <Skeleton className="h-7 w-7" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards skeleton (mobile) */}
      <div className="flex-1 overflow-auto lg:hidden">
        <ul className="flex flex-col gap-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <li
              key={i}
              className="rounded-lg border border-border-default bg-bg-default p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-5 w-14 rounded-full" />
              </div>
              <Skeleton className="mt-1 h-3 w-28" />
              <div className="my-3 h-px bg-border-subtle" />
              <div className="flex gap-2">
                <Skeleton className="h-3 w-36" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="mt-2 h-3 w-44" />
              <Skeleton className="mt-1 h-3 w-20" />
            </li>
          ))}
        </ul>
      </div>

      {/* Pagination skeleton */}
      <div className="shrink-0 border-t border-border-subtle px-6 py-3">
        <Skeleton className="h-5 w-48" />
      </div>
    </div>
  );
}
