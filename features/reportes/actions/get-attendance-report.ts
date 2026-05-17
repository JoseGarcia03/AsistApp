"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { validateDateRange, getDefaultDateFrom, getDefaultDateTo } from "@/features/reportes/utils/date-validation";
import type { ReportResult, KpiItem } from "@/features/reportes/types";
import type { AttendanceReportRow } from "@/features/reportes/types";
import type { Prisma } from "@prisma/client";

// ─── Constants ──────────────────────────────────────────────────

const PAGE_SIZE = 20;
const MAX_DAYS = 31;

// ─── Schema ──────────────────────────────────────────────────────

const attendanceReportSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  groupId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  subjectId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  status: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(PAGE_SIZE),
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

export type AttendanceReportData = {
  rows: AttendanceReportRow[];
  kpis: KpiItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/**
 * Server action: Obtiene el reporte paginado de asistencia con KPIs.
 *
 * Patrón obligatorio del proyecto:
 * 1. "use server" ✓
 * 2. Sesión (getActor)
 * 3. Permiso (can)
 * 4. Validación Zod
 * 5. Resolver institutionId con helper
 * 6. Operación Prisma
 * 7. auditLog (omitido para lecturas, según design)
 * 8. revalidatePath
 *
 * Scope dual PROFESOR:
 * - Query 1: assignment.teacherId = actor.id (asignaturas que enseña)
 * - Query 2: group.directorId = actor.id (grupos donde es director)
 * - Mergear IDs de assignments y consultar Attendance con esos IDs
 */
export async function getAttendanceReportAction(
  input: unknown,
): Promise<ReportResult<AttendanceReportData>> {
  try {
    // 2. Sesión
    const actor = await getActor();
    if (!actor) return { success: false, error: "No autenticado" };

    // 3. Permiso
    if (!can(actor.role, "reportes.view")) {
      return { success: false, error: "Sin permiso para ver reportes" };
    }

    // 4. Validación Zod
    const parsed = attendanceReportSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Datos inválidos",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      };
    }

    const {
      dateFrom: rawDateFrom,
      dateTo: rawDateTo,
      groupId,
      subjectId,
      status,
      page,
      pageSize,
      institutionId: requestedInstitutionId,
    } = parsed.data;

    // Resolver fechas por defecto
    const dateFrom = rawDateFrom ?? getDefaultDateFrom();
    const dateTo = rawDateTo ?? getDefaultDateTo();

    // Validar rango de fechas (máx 31 días)
    const dateError = validateDateRange(dateFrom, dateTo, MAX_DAYS);
    if (dateError) {
      return { success: false, error: dateError };
    }

    // 5. Resolver institution scope
    const scope = institutionScope(actor, requestedInstitutionId);

    // ─── Construir WHERE base ────────────────────────────
    const dateFromDate = new Date(dateFrom + "T00:00:00");
    const dateToDate = new Date(dateTo + "T23:59:59.999");

    const where: Prisma.AttendanceWhereInput = {
      date: { gte: dateFromDate, lte: dateToDate },
    };

    // Filtro de status
    if (status && status !== "all") {
      where.present = status as Prisma.EnumAttendanceStatusFilter["equals"];
    }

    // ─── Scope dual PROFESOR ─────────────────────────────
    if (actor.role === "PROFESOR") {
      const professorAssignmentIds = await resolveProfessorScope(actor.id, scope);

      if (professorAssignmentIds.length === 0) {
        return {
          success: true,
          data: {
            rows: [] as AttendanceReportRow[],
            kpis: getEmptyAttendanceKpis(),
            totalCount: 0,
            page,
            pageSize,
            totalPages: 0,
          },
          totalCount: 0,
        };
      }

      where.assignmentId = { in: professorAssignmentIds };
    } else {
      // ADMIN/COORD/SUPER_ADMIN: filtro por institución vía assignment
      if (scope.institutionId) {
        where.assignment = { institutionId: scope.institutionId };
      }
    }

    // Filtros adicionales sobre assignment
    if (groupId) {
      if (!where.assignment) where.assignment = {};
      (where.assignment as Prisma.AssignmentWhereInput).groupId = groupId;
    }

    if (subjectId) {
      if (!where.assignment) where.assignment = {};
      (where.assignment as Prisma.AssignmentWhereInput).subjectId = subjectId;
    }

    // ─── KPIs: groupBy status ────────────────────────────
    const grouped = await prisma.attendance.groupBy({
      by: ["present"],
      where,
      _count: true,
    });

    const totalCount = grouped.reduce((acc, g) => acc + g._count, 0);

    const statusCounts: Record<string, number> = {};
    for (const g of grouped) {
      statusCounts[g.present] = g._count;
    }

    const kpis: KpiItem[] = [
      {
        label: "Total registros",
        value: totalCount,
        variant: "default",
      },
      {
        label: "Presentes",
        value: formatKpi(statusCounts["PRESENT"] ?? 0, totalCount),
        variant: "success",
      },
      {
        label: "Ausentes",
        value: formatKpi(statusCounts["ABSENT"] ?? 0, totalCount),
        variant: "danger",
      },
      {
        label: "Retardos",
        value: formatKpi(statusCounts["LATE"] ?? 0, totalCount),
        variant: "warning",
      },
      {
        label: "Justificados",
        value: formatKpi(statusCounts["JUSTIFIED"] ?? 0, totalCount),
        variant: "default",
      },
    ];

    // ─── Datos paginados ─────────────────────────────────
    const records = await prisma.attendance.findMany({
      where,
      include: {
        assignment: {
          include: {
            group: true,
            subject: true,
          },
        },
        student: true,
      },
      orderBy: { date: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const rows: AttendanceReportRow[] = records.map((r) => ({
      date: r.date,
      studentName: `${r.student.name} ${r.student.lastname}`,
      document: r.student.document,
      groupName: r.assignment.group.name,
      subjectName: r.assignment.subject.name,
      status: r.present,
      observations: r.observation,
    }));

    const totalPages = Math.ceil(totalCount / pageSize);

    // 8. revalidatePath
    revalidatePath("/reportes/asistencia");

    return {
      success: true,
      data: {
        rows,
        kpis,
        totalCount,
        page,
        pageSize,
        totalPages,
      },
      totalCount,
    };
  } catch (error) {
    console.error("[getAttendanceReportAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al obtener reporte de asistencia",
    };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────

/**
 * Formatea un KPI como "N (X%)" si el total > 0.
 */
async function resolveProfessorScope(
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

/**
 * Formatea un KPI como "N (X%)" si el total > 0.
 */
function formatKpi(count: number, total: number): string {
  if (total === 0) return "0 (0%)";
  const pct = ((count / total) * 100).toFixed(1);
  return `${count} (${pct}%)`;
}

/**
 * KPIs vacíos para cuando no hay datos.
 */
function getEmptyAttendanceKpis(): KpiItem[] {
  return [
    { label: "Total registros", value: 0, variant: "default" },
    { label: "Presentes", value: "0 (0%)", variant: "success" },
    { label: "Ausentes", value: "0 (0%)", variant: "danger" },
    { label: "Retardos", value: "0 (0%)", variant: "warning" },
    { label: "Justificados", value: "0 (0%)", variant: "default" },
  ];
}
