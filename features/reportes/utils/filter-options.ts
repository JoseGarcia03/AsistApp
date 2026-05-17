// features/reportes/utils/filter-options.ts
// Utilidad compartida para cargar opciones de filtros (grupos, materias, años escolares).
// Se usa desde los client components de reportes.

import "server-only";

import { prisma } from "@/lib/db/prisma";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import type { FilterOption } from "@/components/forms/filter-select";

export interface FilterOptionsResult {
  groups: FilterOption[];
  subjects: FilterOption[];
  schoolYears: FilterOption[];
  institutions: FilterOption[];
}

/**
 * Carga las opciones de filtro disponibles para el usuario actual.
 * Respeta scope de institución.
 * Para SUPER_ADMIN incluye todas las instituciones activas.
 */
export async function getFilterOptions(): Promise<FilterOptionsResult> {
  const actor = await getActor();
  if (!actor) {
    return { groups: [], subjects: [], schoolYears: [], institutions: [] };
  }

  const scope = institutionScope(actor);

  const [groups, subjects, schoolYears] = await Promise.all([
    prisma.group.findMany({
      where: {
        ...scope,
        deletedAt: null,
        active: true,
      },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),

    prisma.subject.findMany({
      where: {
        ...scope,
        deletedAt: null,
        active: true,
      },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),

    prisma.schoolYear.findMany({
      where: {
        ...scope,
        deletedAt: null,
      },
      select: { id: true, name: true },
      orderBy: { startDate: "desc" },
    }),
  ]);

  let institutions: FilterOption[] = [];
  if (actor.role === "SUPER_ADMIN") {
    const insts = await prisma.institution.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
    institutions = insts.map((i) => ({ value: i.id, label: i.name }));
  }

  return {
    groups: groups.map((g) => ({ value: g.id, label: g.name })),
    subjects: subjects.map((s) => ({ value: s.id, label: s.name })),
    schoolYears: schoolYears.map((y) => ({ value: y.id, label: y.name })),
    institutions,
  };
}
