import StatusBadge from "@/components/ui/status-badge";
import AnioRowMenu from "./anio-row-menu";
import { ActorLike } from "@/lib/permissions";
import type { AnioConRelaciones } from "../types";

interface AniosCardsProps {
  anios: AnioConRelaciones[];
  currentUser: ActorLike;
}

const dateFmt = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatDate(d: Date | string): string {
  return dateFmt.format(new Date(d));
}

export default function AniosCards({ anios, currentUser }: AniosCardsProps) {
  return (
    <ul className="flex flex-col gap-2 p-4">
      {anios.map((anio) => (
        <li
          key={anio.id}
          className="rounded-lg border border-border-default bg-bg-default p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-medium text-text-default">
                {anio.name}
              </h3>
              <p className="mt-0.5 text-xs text-text-muted">
                {formatDate(anio.startDate)} — {formatDate(anio.endDate)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <StatusBadge active={anio.active} />
              <AnioRowMenu currentUser={currentUser} anio={anio} />
            </div>
          </div>

          <div className="my-3 h-px bg-border-subtle" />

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span>{anio._count.assignments} asignación(es)</span>
            <span>{anio._count.enrollments} matrícula(s)</span>
          </div>

          {anio.institution && (
            <p className="mt-2 truncate text-xs text-text-muted">
              {anio.institution.name}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
