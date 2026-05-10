import RoleBadge from "@/components/ui/role-badge";
import { UsuarioConInstitucion } from "../types";
import StatusBadge from "@/components/ui/status-badge";
import UsuarioRowMenu from "./usuario-row-menu";
import { ActorLike } from "@/lib/permissions";

interface UsuariosTableProps {
  usuarios: UsuarioConInstitucion[];
  currentUser: ActorLike;
}

export default function UsuariosTable({
  usuarios,
  currentUser,
}: UsuariosTableProps) {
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
          <th></th>
        </tr>
      </thead>
      <tbody>
        {usuarios.map((usuario) => (
          <tr key={usuario.id}>
            <td>
              {usuario.name} {usuario.lastname}
            </td>
            <td className="selectable">{usuario.email}</td>
            <td className="selectable">{usuario.document}</td>
            <td>
              <RoleBadge role={usuario.role} />
            </td>
            <td>{usuario.institution?.name ?? "—"}</td>
            <td>
              <StatusBadge active={usuario.active} />
            </td>
            <td>
              {usuario.lastLoginAt
                ? new Date(usuario.lastLoginAt).toLocaleDateString("es-CO")
                : "Nunca"}
            </td>
            <td className="w-10">
              <UsuarioRowMenu currentUser={currentUser} usuario={usuario} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
