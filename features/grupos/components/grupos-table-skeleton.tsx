import Skeleton from "@/components/ui/skeleton";

export default function GruposTableSkeleton() {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Descripción</th>
          <th>Director de curso</th>
          <th>Asignaciones</th>
          <th>Matrículas</th>
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 6 }).map((_, i) => (
          <tr key={i}>
            <td>
              <Skeleton className="h-4 w-24" />
            </td>
            <td>
              <Skeleton className="h-4 w-40" />
            </td>
            <td>
              <Skeleton className="h-4 w-32" />
            </td>
            <td>
              <Skeleton className="h-4 w-8" />
            </td>
            <td>
              <Skeleton className="h-4 w-8" />
            </td>
            <td>
              <Skeleton className="h-5 w-16 rounded-full" />
            </td>
            <td>
              <Skeleton className="h-6 w-6 rounded" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
