// features/reportes/utils/professor-scope.ts
// Utilidad compartida para resolver el scope dual del PROFESOR.
// Separada para evitar dependencias circulares entre server actions.

import "server-only";

import { prisma } from "@/lib/db/prisma";

/**
 * Resuelve el scope dual del PROFESOR:
 * - assignments donde teacherId = actor.id
 * - groups donde directorId = actor.id → obtener sus assignments
 *
 * Devuelve un array de assignment IDs únicos que el PROFESOR puede ver.
 */
export async function resolveProfessorScope(
  actorId: string,
  scope: { institutionId?: string },
): Promise<string[]> {
  const scopeFilter = scope.institutionId
    ? { institutionId: scope.institutionId }
    : {};

  // Query 1: Asignaciones directas del profesor
  const teacherAssignments = await prisma.assignment.findMany({
    where: {
      teacherId: actorId,
      deletedAt: null,
      active: true,
      ...scopeFilter,
    },
    select: { id: true },
  });

  const assignmentIds = new Set(teacherAssignments.map((a) => a.id));

  // Query 2: Grupos donde el profesor es director
  const directedGroups = await prisma.group.findMany({
    where: {
      directorId: actorId,
      ...scopeFilter,
    },
    select: { id: true },
  });

  if (directedGroups.length > 0) {
    const directedGroupIds = directedGroups.map((g) => g.id);

    const directedAssignments = await prisma.assignment.findMany({
      where: {
        groupId: { in: directedGroupIds },
        deletedAt: null,
        active: true,
        ...scopeFilter,
      },
      select: { id: true },
    });

    for (const a of directedAssignments) {
      assignmentIds.add(a.id);
    }
  }

  return Array.from(assignmentIds);
}
