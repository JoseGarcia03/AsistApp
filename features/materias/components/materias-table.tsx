import StatusBadge from "@/components/ui/status-badge";
import MateriaRowMenu from "./materia-row-menu";
import { ActorLike } from "@/lib/permissions";
import type { MateriaConRelaciones } from "../types";

interface MateriasTableProps {
  materias: MateriaConRelaciones[];
  currentUser: ActorLike;
  isSuperAdmin: boolean;
}

export default function MateriasTable({
  materias,
  currentUser,
  isSuperAdmin,
}: MateriasTableProps) {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th className="w-32">Código</th>
          <th>Descripción</th>
          {isSuperAdmin && <th>Institución</th>}
          <th className="w-28">Asignaciones</th>
          <th className="w-24">Estado</th>
          <th className="w-10"></th>
        </tr>
      </thead>
      <tbody>
        {materias.map((materia) => (
          <tr key={materia.id}>
            <td className="font-medium whitespace-nowrap">{materia.name}</td>
            <td className="text-text-secondary whitespace-nowrap">
              {materia.code ?? <span className="text-text-disabled">—</span>}
            </td>
            <td className="text-text-secondary max-w-xs truncate">
              {materia.description ?? (
                <span className="text-text-disabled">—</span>
              )}
            </td>
            {isSuperAdmin && (
              <td className="text-text-secondary">
                {materia.institution?.name ?? "—"}
              </td>
            )}
            <td className="text-text-secondary text-center">
              {materia._count.assignments}
            </td>
            <td>
              <StatusBadge active={materia.active} />
            </td>
            <td className="w-10">
              <MateriaRowMenu currentUser={currentUser} materia={materia} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
