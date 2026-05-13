import StatusBadge from "@/components/ui/status-badge";
import MateriaRowMenu from "./materia-row-menu";
import { ActorLike } from "@/lib/permissions";
import type { MateriaConRelaciones } from "../types";

interface MateriasCardsProps {
  materias: MateriaConRelaciones[];
  currentUser: ActorLike;
}

export default function MateriasCards({
  materias,
  currentUser,
}: MateriasCardsProps) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {materias.map((materia) => (
        <li
          key={materia.id}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-medium text-text-default">
                {materia.name}
              </h3>
              {materia.code && (
                <p className="mt-0.5 text-xs text-text-muted">{materia.code}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <StatusBadge active={materia.active} />
              <MateriaRowMenu currentUser={currentUser} materia={materia} />
            </div>
          </div>

          {materia.description && (
            <p className="mt-1 truncate text-sm text-text-secondary">
              {materia.description}
            </p>
          )}

          <div className="my-3 h-px bg-border-subtle" />

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
            <span>{materia._count.assignments} asignación(es)</span>
          </div>

          {materia.institution && (
            <p className="mt-2 truncate text-xs text-text-muted">
              {materia.institution.name}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
