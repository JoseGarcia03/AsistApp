import StatusBadge from "@/components/ui/status-badge";
import { ActorLike } from "@/lib/permissions";
import type { AlumnoConRelaciones } from "../types";
import AlumnoRowMenu from "./alumno-row-menu";

interface Props {
  alumnos: AlumnoConRelaciones[];
  currentUser: ActorLike;
}

export default function AlumnosCards({ alumnos, currentUser }: Props) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {alumnos.map((alumno) => (
        <li
          key={alumno.id}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 truncate text-sm font-medium text-text-default">
              {alumno.name} {alumno.lastname}
            </h3>
            <div className="flex shrink-0 items-center gap-1">
              <StatusBadge active={alumno.active} />
              <AlumnoRowMenu currentUser={currentUser} alumno={alumno} />
            </div>
          </div>

          <p className="selectable mt-1 truncate text-sm text-text-secondary">
            {alumno.email}
          </p>

          <div className="my-3 h-px bg-border-subtle" />

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
            <span className="selectable">Doc: {alumno.document}</span>
            {alumno._count.enrollments > 0 && (
              <>
                <span className="text-text-disabled">·</span>
                <span>
                  {alumno._count.enrollments} matrícula
                  {alumno._count.enrollments !== 1 ? "s" : ""}
                </span>
              </>
            )}
          </div>

          {alumno.institution && (
            <p className="mt-2 truncate text-xs text-text-muted">
              {alumno.institution.name}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
