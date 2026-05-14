import StatusBadge from "@/components/ui/status-badge";
import AnioRowMenu from "./anio-row-menu";
import { ActorLike } from "@/lib/permissions";
import type { AnioConRelaciones } from "../types";

interface AniosTableProps {
  anios: AnioConRelaciones[];
  currentUser: ActorLike;
  isSuperAdmin: boolean;
}

const dateFmt = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatDate(d: Date | string): string {
  return dateFmt.format(new Date(d));
}

export default function AniosTable({
  anios,
  currentUser,
  isSuperAdmin,
}: AniosTableProps) {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th className="w-36">Inicio</th>
          <th className="w-36">Fin</th>
          {isSuperAdmin && <th>Institución</th>}
          <th className="w-28">Asignaciones</th>
          <th className="w-28">Matrículas</th>
          <th className="w-24">Estado</th>
          <th className="w-10"></th>
        </tr>
      </thead>
      <tbody>
        {anios.map((anio) => (
          <tr key={anio.id}>
            <td className="font-medium whitespace-nowrap">{anio.name}</td>
            <td className="text-text-secondary whitespace-nowrap">
              {formatDate(anio.startDate)}
            </td>
            <td className="text-text-secondary whitespace-nowrap">
              {formatDate(anio.endDate)}
            </td>
            {isSuperAdmin && (
              <td className="text-text-secondary">
                {anio.institution?.name ?? "—"}
              </td>
            )}
            <td className="text-text-secondary text-center">
              {anio._count.assignments}
            </td>
            <td className="text-text-secondary text-center">
              {anio._count.enrollments}
            </td>
            <td>
              <StatusBadge active={anio.active} />
            </td>
            <td className="w-10">
              <AnioRowMenu currentUser={currentUser} anio={anio} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
