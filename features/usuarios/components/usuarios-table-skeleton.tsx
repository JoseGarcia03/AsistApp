import Skeleton from "@/components/ui/skeleton";

export default function UsuariosTableSkeleton() {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Email</th>
          <th>Documento</th>
          <th>Rol</th>
          <th>Institución</th>
          <th>Estado</th>
          <th>Última conexión</th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 6 }).map((_, i) => (
          <tr key={i}>
            <td>
              <Skeleton className="h-4 w-32" />
            </td>
            <td>
              <Skeleton className="h-4 w-48" />
            </td>
            <td>
              <Skeleton className="h-4 w-20" />
            </td>
            <td>
              <Skeleton className="h-5 w-20 rounded-full" />
            </td>
            <td>
              <Skeleton className="h-4 w-40" />
            </td>
            <td>
              <Skeleton className="h-5 w-16 rounded-full" />
            </td>
            <td>
              <Skeleton className="h-4 w-24" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
