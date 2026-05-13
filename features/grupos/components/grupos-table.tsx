import StatusBadge from "@/components/ui/status-badge";
import GrupoRowMenu from "./grupo-row-menu";
import { ActorLike } from "@/lib/permissions";
import type { GrupoConRelaciones } from "../types";

interface GruposTableProps {
  grupos: GrupoConRelaciones[];
  currentUser: ActorLike;
  isSuperAdmin: boolean;
}

export default function GruposTable({
  grupos,
  currentUser,
  isSuperAdmin,
}: GruposTableProps) {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Descripción</th>
          <th>Director de curso</th>
          {isSuperAdmin && <th>Institución</th>}
          <th className="w-28">Asignaciones</th>
          <th className="w-24">Matrículas</th>
          <th className="w-24">Estado</th>
          <th className="w-10"></th>
        </tr>
      </thead>
      <tbody>
        {grupos.map((grupo) => (
          <tr key={grupo.id}>
            <td className="font-medium whitespace-nowrap">{grupo.name}</td>
            <td className="text-text-secondary max-w-xs truncate">
              {grupo.description ?? (
                <span className="text-text-disabled">—</span>
              )}
            </td>
            <td className="whitespace-nowrap">
              {grupo.director ? (
                `${grupo.director.name} ${grupo.director.lastname}`
              ) : (
                <span className="text-text-disabled">—</span>
              )}
            </td>
            {isSuperAdmin && (
              <td className="text-text-secondary">
                {grupo.institution?.name ?? "—"}
              </td>
            )}
            <td className="text-text-secondary text-center">
              {grupo._count.assignments}
            </td>
            <td className="text-text-secondary text-center">
              {grupo._count.enrollments}
            </td>
            <td>
              <StatusBadge active={grupo.active} />
            </td>
            <td className="w-10">
              <GrupoRowMenu currentUser={currentUser} grupo={grupo} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
