import RoleBadge from "@/components/ui/role-badge";
import StatusBadge from "@/components/ui/status-badge";
import UsuarioRowMenu from "./usuario-row-menu";
import { UsuarioConInstitucion } from "../../../lib/helpers/types";
import { ActorLike } from "@/lib/permissions";

interface UsuariosCardsProps {
  usuarios: UsuarioConInstitucion[];
  currentUser: ActorLike;
}

export default function UsuariosCards({
  usuarios,
  currentUser,
}: UsuariosCardsProps) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {usuarios.map((usuario) => (
        <li
          key={usuario.id}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 truncate text-sm font-medium text-text-default">
              {usuario.name} {usuario.lastname}
            </h3>
            <div className="flex shrink-0 items-center gap-1">
              <RoleBadge role={usuario.role} />
              <UsuarioRowMenu currentUser={currentUser} usuario={usuario} />
            </div>
          </div>

          <p className="selectable mt-1 truncate text-sm text-text-secondary">
            {usuario.email}
          </p>

          <div className="my-3 h-px bg-border-subtle" />

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
            <span className="selectable">Doc: {usuario.document}</span>
            <span className="text-text-disabled">·</span>
            <StatusBadge active={usuario.active} />
            <span className="text-text-disabled">·</span>
            <span>
              {usuario.lastLoginAt
                ? new Date(usuario.lastLoginAt).toLocaleDateString("es-CO")
                : "Nunca conectado"}
            </span>
          </div>

          {usuario.institution && (
            <p className="mt-2 truncate text-xs text-text-muted">
              {usuario.institution.name}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
