import StatusBadge from "@/components/ui/status-badge";
import { ActorLike } from "@/lib/permissions";
import type { AsignacionConRelaciones } from "../types";
import AsignacionRowMenu from "./asignacion-row-menu";

interface Props {
  asignaciones: AsignacionConRelaciones[];
  currentUser: ActorLike;
}

export default function AsignacionesCards({ asignaciones, currentUser }: Props) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {asignaciones.map((a) => (
        <li key={a.id} className="rounded-lg border border-border-default bg-bg-default p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-medium text-text-default">
                {a.group.name} - {a.subject.name}
              </h3>
              <p className="mt-0.5 text-xs text-text-muted">{a.schoolYear.name}</p>
            </div>
            <div className="flex items-center gap-1">
              <StatusBadge active={a.active} />
              <AsignacionRowMenu currentUser={currentUser} asignacion={a} />
            </div>
          </div>

          <p className="mt-2 text-sm text-text-secondary">
            {a.teacher.name} {a.teacher.lastname} - {a.isSubstitute ? "Suplencia" : "Titular"}
          </p>
        </li>
      ))}
    </ul>
  );
}
