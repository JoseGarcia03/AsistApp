import StatusBadge from "@/components/ui/status-badge";
import GrupoRowMenu from "./grupo-row-menu";
import { ActorLike } from "@/lib/permissions";
import type { GrupoConRelaciones } from "../types";

interface GruposCardsProps {
  grupos: GrupoConRelaciones[];
  currentUser: ActorLike;
}

export default function GruposCards({ grupos, currentUser }: GruposCardsProps) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {grupos.map((grupo) => (
        <li
          key={grupo.id}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 truncate text-sm font-medium text-text-default">
              {grupo.name}
            </h3>
            <div className="flex shrink-0 items-center gap-1">
              <StatusBadge active={grupo.active} />
              <GrupoRowMenu currentUser={currentUser} grupo={grupo} />
            </div>
          </div>

          {grupo.description && (
            <p className="mt-1 truncate text-sm text-text-secondary">
              {grupo.description}
            </p>
          )}

          <div className="my-3 h-px bg-border-subtle" />

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
            <span>
              {grupo.director
                ? `Director: ${grupo.director.name} ${grupo.director.lastname}`
                : "Sin director"}
            </span>
            <span className="text-text-disabled">·</span>
            <span>{grupo._count.assignments} asignación(es)</span>
            <span className="text-text-disabled">·</span>
            <span>{grupo._count.enrollments} matrícula(s)</span>
          </div>

          {grupo.institution && (
            <p className="mt-2 truncate text-xs text-text-muted">
              {grupo.institution.name}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
