import Skeleton from "@/components/ui/skeleton";

export default function MatriculasTableSkeleton() {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Alumno</th>
          <th>Documento</th>
          <th>Ano</th>
          <th>Grupo</th>
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 6 }).map((_, idx) => (
          <tr key={idx}>
            <td>
              <Skeleton className="h-4 w-40" />
            </td>
            <td>
              <Skeleton className="h-4 w-20" />
            </td>
            <td>
              <Skeleton className="h-4 w-20" />
            </td>
            <td>
              <Skeleton className="h-4 w-24" />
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
