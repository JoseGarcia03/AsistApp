import { type ActorLike } from "@/lib/permissions";
import type { MatriculaConRelaciones } from "@/features/matriculas/types";
import MatriculaStatusBadge from "./matricula-status-badge";
import MatriculaRowMenu from "./matricula-row-menu";

interface MatriculasCardsProps {
  matriculas: MatriculaConRelaciones[];
  currentUser: ActorLike;
}

export default function MatriculasCards({
  matriculas,
  currentUser,
}: MatriculasCardsProps) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {matriculas.map((matricula) => (
        <li
          key={matricula.id}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 truncate text-sm font-medium text-text-default">
              {matricula.student.name} {matricula.student.lastname}
            </h3>
            <div className="flex shrink-0 items-center gap-1">
              <MatriculaStatusBadge status={matricula.status} />
              <MatriculaRowMenu currentUser={currentUser} matricula={matricula} />
            </div>
          </div>

          <p className="mt-1 truncate text-sm text-text-secondary">
            {matricula.group.name} - {matricula.schoolYear.name}
          </p>

          <div className="my-3 h-px bg-border-subtle" />

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
            <span className="selectable">Doc: {matricula.student.document}</span>
            {matricula.institution && (
              <>
                <span className="text-text-disabled">-</span>
                <span>{matricula.institution.name}</span>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
