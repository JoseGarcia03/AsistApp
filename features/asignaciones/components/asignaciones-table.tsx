import StatusBadge from "@/components/ui/status-badge";
import { ActorLike } from "@/lib/permissions";
import type { AsignacionConRelaciones } from "../types";
import AsignacionRowMenu from "./asignacion-row-menu";

interface Props {
  asignaciones: AsignacionConRelaciones[];
  currentUser: ActorLike;
  isSuperAdmin: boolean;
}

export default function AsignacionesTable({
  asignaciones,
  currentUser,
  isSuperAdmin,
}: Props) {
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
          {isSuperAdmin && <th>Institución</th>}
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {asignaciones.map((asignacion) => (
          <tr key={asignacion.id}>
            <td>{asignacion.schoolYear.name}</td>
            <td>{asignacion.group.name}</td>
            <td>{asignacion.subject.name}</td>
            <td>{`${asignacion.teacher.name} ${asignacion.teacher.lastname}`}</td>
            <td>{asignacion.isSubstitute ? "Suplencia" : "Titular"}</td>
            <td>{asignacion._count.attendances}</td>
            {isSuperAdmin && <td>{asignacion.institution?.name ?? "—"}</td>}
            <td>
              <StatusBadge active={asignacion.active} />
            </td>
            <td className="w-10">
              <AsignacionRowMenu currentUser={currentUser} asignacion={asignacion} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
