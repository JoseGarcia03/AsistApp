"use server";

import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { resolveProfessorScope } from "@/features/reportes/utils/professor-scope";
import type { SessionPanelItem, SessionPanelResult } from "../types";

export async function getSessionPanelAction(): Promise<SessionPanelResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asistencia.view")) {
    return { success: false, error: "Sin permiso para ver asistencia" };
  }

  try {
    const scope = institutionScope(actor);

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setUTCDate(todayEnd.getUTCDate() + 1);

    if (actor.role === "PROFESOR") {
      // PROFESOR: asignaciones directas + grupos donde es director
      const assignmentIds = await resolveProfessorScope(actor.id, scope);
      const assignments = await prisma.assignment.findMany({
        where: {
          id: { in: assignmentIds },
          deletedAt: null,
          schoolYear: { active: true },
          active: true,
        },
        include: {
          subject: { select: { id: true, name: true } },
          group: { select: { id: true, name: true } },
          _count: {
            select: {
              attendances: {
                where: {
                  date: { gte: todayStart, lt: todayEnd },
                },
              },
            },
          },
        },
      });

      // Por cada asignación, contar estudiantes matriculados activos
      const items: SessionPanelItem[] = await Promise.all(
        assignments.map(async (a) => {
          const enrollmentCount = await prisma.enrollment.count({
            where: {
              groupId: a.group.id,
              status: "ACTIVE",
              student: { active: true, deletedAt: null },
            },
          });

          return {
            id: a.id,
            subjectName: a.subject.name,
            groupName: a.group.name,
            totalStudents: enrollmentCount,
            markedToday: a._count.attendances,
          };
        }),
      );

      return { success: true, data: items };
    }

    // ADMIN / COORD / SUPER_ADMIN: todas las asignaciones de la institución
    const assignments = await prisma.assignment.findMany({
      where: {
        ...scope,
        deletedAt: null,
        schoolYear: { active: true },
        active: true,
      },
      include: {
        subject: { select: { id: true, name: true } },
        group: { select: { id: true, name: true } },
        teacher: { select: { id: true, name: true, lastname: true } },
        _count: {
          select: {
            attendances: {
              where: {
                date: { gte: todayStart, lt: todayEnd },
              },
            },
          },
        },
      },
    });

    const items: SessionPanelItem[] = await Promise.all(
      assignments.map(async (a) => {
        const enrollmentCount = await prisma.enrollment.count({
          where: {
            groupId: a.group.id,
            status: "ACTIVE",
            student: { active: true, deletedAt: null },
          },
        });

        return {
          id: a.id,
          subjectName: a.subject.name,
          groupName: a.group.name,
          totalStudents: enrollmentCount,
          markedToday: a._count.attendances,
        };
      }),
    );

    return { success: true, data: items };
  } catch (error) {
    console.error("[getSessionPanel] Error:", error);
    return { success: false, error: "Error al cargar el panel de sesión" };
  }
}
