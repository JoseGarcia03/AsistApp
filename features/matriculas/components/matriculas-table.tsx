import { type ActorLike } from "@/lib/permissions";
import type { MatriculaConRelaciones } from "@/features/matriculas/types";
import MatriculaRowMenu from "./matricula-row-menu";
import MatriculaStatusBadge from "./matricula-status-badge";

interface MatriculasTableProps {
  matriculas: MatriculaConRelaciones[];
  currentUser: ActorLike;
  isSuperAdmin: boolean;
}

export default function MatriculasTable({
  matriculas,
  currentUser,
  isSuperAdmin,
}: MatriculasTableProps) {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Alumno</th>
          <th>Documento</th>
          <th>Ano</th>
          <th>Grupo</th>
          {isSuperAdmin && <th>Institucion</th>}
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {matriculas.map((matricula) => (
          <tr key={matricula.id}>
            <td>
              {matricula.student.name} {matricula.student.lastname}
            </td>
            <td className="selectable">{matricula.student.document}</td>
            <td>{matricula.schoolYear.name}</td>
            <td>{matricula.group.name}</td>
            {isSuperAdmin && <td>{matricula.institution?.name ?? "-"}</td>}
            <td>
              <MatriculaStatusBadge status={matricula.status} />
            </td>
            <td className="w-10">
              <MatriculaRowMenu currentUser={currentUser} matricula={matricula} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
