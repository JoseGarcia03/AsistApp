import Skeleton from "@/components/ui/skeleton";

export default function InstitucionesTableSkeleton() {
  return (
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
        {Array.from({ length: 6 }).map((_, i) => (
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
  );
}
