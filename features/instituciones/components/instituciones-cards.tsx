import StatusBadge from "@/components/ui/status-badge";
import { InstitutionRow } from "../types";
import InstitucionRowMenu from "./institucion-row-menu";

interface InstitucionesCardsProps {
  instituciones: InstitutionRow[];
}

export default function InstitucionesCards({
  instituciones,
}: InstitucionesCardsProps) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {instituciones.map((inst) => {
        const admin = inst.users[0] ?? null;

        return (
          <li
            key={inst.id}
            className="rounded-lg border border-border-default bg-bg-default p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 truncate text-sm font-medium text-text-default">
                {inst.name}
              </h3>
              <div className="flex shrink-0 items-center gap-1">
                <StatusBadge active={inst.active} />
                <InstitucionRowMenu institucion={inst} />
              </div>
            </div>

            <p className="selectable mt-1 truncate text-sm text-text-secondary">
              {inst.slug}
            </p>

            <div className="my-3 h-px bg-border-subtle" />

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
              <span className="selectable">
                {inst.email ?? (
                  <span className="text-text-disabled">Sin email</span>
                )}
              </span>
              <span className="text-text-disabled">·</span>
              <span className="selectable">
                {inst.phone ?? (
                  <span className="text-text-disabled">Sin teléfono</span>
                )}
              </span>
            </div>

            <p className="mt-2 text-xs text-text-muted">
              Admin: {admin ? `${admin.name} ${admin.lastname}` : "Sin admin"} ·
              Usuarios: {inst._count.users}
            </p>

            <p className="mt-1 text-xs text-text-muted">
              Creada: {new Date(inst.createdAt).toLocaleDateString("es-CO")}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
