import Skeleton from "@/components/ui/skeleton";

export default function AsignacionesTableSkeleton() {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Año</th>
          <th>Grupo</th>
          <th>Materia</th>
          <th>Profesor</th>
          <th>Tipo</th>
          <th>Asistencias</th>
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 6 }).map((_, i) => (
          <tr key={i}>
            <td><Skeleton className="h-4 w-16" /></td>
            <td><Skeleton className="h-4 w-20" /></td>
            <td><Skeleton className="h-4 w-24" /></td>
            <td><Skeleton className="h-4 w-32" /></td>
            <td><Skeleton className="h-4 w-14" /></td>
            <td><Skeleton className="h-4 w-8" /></td>
            <td><Skeleton className="h-5 w-16 rounded-full" /></td>
            <td><Skeleton className="h-6 w-6 rounded" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
