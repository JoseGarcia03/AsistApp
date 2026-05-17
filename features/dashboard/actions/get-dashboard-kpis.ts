"use server";

import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { resolveProfessorScope } from "@/features/reportes/utils/professor-scope";
import type { KpiItem } from "@/features/reportes/types";
import type { DashboardKpisResult } from "@/features/dashboard/types";

/**
 * Server action: Obtiene los KPIs del dashboard según el rol del actor.
 *
 * Patrón obligatorio del proyecto:
 * 1. "use server" ✓
 * 2. Sesión (getActor)
 * 3. Permiso (can)
 * 4. Validación Zod — omitida: el dashboard no recibe input del cliente
 * 5. Resolver institutionId con helper (institutionScope)
 * 6. Operación Prisma (Promise.all por rama de rol)
 * 7. auditLog — omitido para lecturas
 * 8. revalidatePath — omitido: solo para mutaciones, no lecturas
 *
 * Ramas:
 * - ADMIN / COORDINADOR / SUPER_ADMIN → 5 KPIs con scope institucional
 * - PROFESOR → 3 KPIs con scope personal (resolveProfessorScope)
 */
export async function getDashboardKpisAction(): Promise<DashboardKpisResult> {
  try {
    // 2. Sesión
    const actor = await getActor();
    if (!actor) return { success: false, error: "No autenticado" };

    // 3. Permiso
    if (!can(actor.role, "dashboard.view")) {
      return { success: false, error: "Sin permiso para ver el dashboard" };
    }

    // 5. Resolver institution scope
    const scope = institutionScope(actor);

    // ─── Fecha de hoy (medianoche a medianoche) ──────────────
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    // ─── Rama: ADMIN / COORDINADOR / SUPER_ADMIN ─────────────
    if (actor.role !== "PROFESOR") {
      const scopeFilter = scope.institutionId
        ? { institutionId: scope.institutionId }
        : {};

      // Attendance scope: filter via assignment.institutionId + exclude soft-deleted assignments
      const attendanceScopeFilter = scope.institutionId
        ? { assignment: { institutionId: scope.institutionId, deletedAt: null } }
        : { assignment: { deletedAt: null } };

      const [
        activeStudents,
        activeTeachers,
        activeGroups,
        activeAssignments,
        attendanceToday,
      ] = await Promise.all([
        // Estudiantes activos (matrículas con status ACTIVE)
        prisma.enrollment.count({
          where: {
            status: "ACTIVE",
            ...scopeFilter,
          },
        }),

        // Docentes activos (usuarios con rol PROFESOR, active = true, no eliminados)
        prisma.user.count({
          where: {
            role: "PROFESOR",
            active: true,
            deletedAt: null,
            ...scopeFilter,
          },
        }),

        // Grupos activos (no eliminados)
        prisma.group.count({
          where: {
            active: true,
            deletedAt: null,
            ...scopeFilter,
          },
        }),

        // Asignaciones activas (con año escolar activo y no eliminadas)
        prisma.assignment.count({
          where: {
            active: true,
            deletedAt: null,
            schoolYear: { active: true },
            ...scopeFilter,
          },
        }),

        // Asistencia registrada hoy
        prisma.attendance.count({
          where: {
            date: { gte: today, lte: todayEnd },
            ...attendanceScopeFilter,
          },
        }),
      ]);

      const kpis: KpiItem[] = [
        { label: "Estudiantes activos", value: activeStudents, variant: "success" },
        { label: "Docentes activos", value: activeTeachers, variant: "default" },
        { label: "Grupos activos", value: activeGroups, variant: "default" },
        { label: "Asignaciones activas", value: activeAssignments, variant: "default" },
        { label: "Asistencia hoy", value: attendanceToday, variant: "default" },
      ];

      return { success: true, data: kpis };
    }

    // ─── Rama: PROFESOR ──────────────────────────────────────
    const assignmentIds = await resolveProfessorScope(actor.id, scope);

    // Si no tiene asignaciones, devolvemos KPIs con valor 0
    if (assignmentIds.length === 0) {
      return {
        success: true,
        data: [
          { label: "Mis asignaciones", value: 0, variant: "default" },
          { label: "Mis grupos", value: 0, variant: "default" },
          { label: "Asistencia marcada hoy", value: 0, variant: "default" },
        ],
      };
    }

    const scopeFilter = scope.institutionId
      ? { institutionId: scope.institutionId }
      : {};

    const [myAssignments, myGroups, attendanceMarkedToday] = await Promise.all([
      // Mis asignaciones (dentro del scope resuelto)
      prisma.assignment.count({
        where: {
          id: { in: assignmentIds },
          active: true,
          deletedAt: null,
        },
      }),

      // Mis grupos (donde soy director, activos y no eliminados)
      prisma.group.count({
        where: {
          directorId: actor.id,
          active: true,
          deletedAt: null,
          ...scopeFilter,
        },
      }),

      // Asistencia marcada hoy en mis asignaciones
      prisma.attendance.count({
        where: {
          assignmentId: { in: assignmentIds },
          date: { gte: today, lte: todayEnd },
        },
      }),
    ]);

    const kpis: KpiItem[] = [
      { label: "Mis asignaciones", value: myAssignments, variant: "default" },
      { label: "Mis grupos", value: myGroups, variant: "default" },
      { label: "Asistencia marcada hoy", value: attendanceMarkedToday, variant: "default" },
    ];

    return { success: true, data: kpis };
  } catch (error) {
    console.error("[getDashboardKpisAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al obtener KPIs del dashboard",
    };
  }
}
