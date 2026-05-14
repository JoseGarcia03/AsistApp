import StatusBadge from "@/components/ui/status-badge";
import { ActorLike } from "@/lib/permissions";
import type { AlumnoConRelaciones } from "../types";
import AlumnoRowMenu from "./alumno-row-menu";

interface Props {
  alumnos: AlumnoConRelaciones[];
  currentUser: ActorLike;
  isSuperAdmin: boolean;
}

export default function AlumnosTable({ alumnos, currentUser, isSuperAdmin }: Props) {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Documento</th>
          <th>Email</th>
          <th>Matrículas</th>
          {isSuperAdmin && <th>Institución</th>}
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {alumnos.map((alumno) => (
          <tr key={alumno.id}>
            <td>{alumno.name} {alumno.lastname}</td>
            <td className="selectable">{alumno.document}</td>
            <td className="selectable">{alumno.email}</td>
            <td>{alumno._count.enrollments}</td>
            {isSuperAdmin && <td>{alumno.institution?.name ?? "—"}</td>}
            <td>
              <StatusBadge active={alumno.active} />
            </td>
            <td className="w-10">
              <AlumnoRowMenu currentUser={currentUser} alumno={alumno} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
