"use server";

import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { validateDateRange, getDefaultDateFrom, getDefaultDateTo } from "@/features/reportes/utils/date-validation";
import type { ReportResult } from "@/features/reportes/types";
import { resolveProfessorScope } from "@/features/reportes/utils/professor-scope";
import type { Prisma } from "@prisma/client";

// ─── Constants ──────────────────────────────────────────────────

const MAX_DAYS = 31;

// ─── Schema ──────────────────────────────────────────────────────

const exportAttendanceSchema = z.object({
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
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

/**
 * Server action: Exporta el reporte de asistencia a CSV.
 *
 * Requiere permiso `reportes.export` (PROFESOR no tiene este permiso).
 * Retorna los datos en formato plano (sin paginación) para armar el CSV
 * del lado del cliente.
 */
export async function exportAttendanceCsvAction(
  input: unknown,
): Promise<ReportResult<{ csvRows: CsvRow[] }>> {
  try {
    // 2. Sesión
    const actor = await getActor();
    if (!actor) return { success: false, error: "No autenticado" };

    // 3. Permiso — export requiere reportes.export (más restrictivo)
    if (!can(actor.role, "reportes.export")) {
      return { success: false, error: "Sin permiso para exportar reportes" };
    }

    // 4. Validación Zod
    const parsed = exportAttendanceSchema.safeParse(input);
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
      institutionId: requestedInstitutionId,
    } = parsed.data;

    const dateFrom = rawDateFrom ?? getDefaultDateFrom();
    const dateTo = rawDateTo ?? getDefaultDateTo();

    const dateError = validateDateRange(dateFrom, dateTo, MAX_DAYS);
    if (dateError) {
      return { success: false, error: dateError };
    }

    // 5. Scope
    const scope = institutionScope(actor, requestedInstitutionId);

    // ─── Construir WHERE ────────────────────────────────
    const dateFromDate = new Date(dateFrom + "T00:00:00");
    const dateToDate = new Date(dateTo + "T23:59:59.999");

    const where: Prisma.AttendanceWhereInput = {
      date: { gte: dateFromDate, lte: dateToDate },
    };

    if (status && status !== "all") {
      where.present = status as Prisma.EnumAttendanceStatusFilter["equals"];
    }

    // Scope dual PROFESOR
    if (actor.role === "PROFESOR") {
      const professorAssignmentIds = await resolveProfessorScope(
        actor.id,
        scope,
      );

      if (professorAssignmentIds.length === 0) {
        return { success: true, data: { csvRows: [] as CsvRow[] }, totalCount: 0 };
      }

      where.assignmentId = { in: professorAssignmentIds };
    } else if (scope.institutionId) {
      where.assignment = { institutionId: scope.institutionId };
    }

    if (groupId) {
      if (!where.assignment) where.assignment = {};
      (where.assignment as Prisma.AssignmentWhereInput).groupId = groupId;
    }

    if (subjectId) {
      if (!where.assignment) where.assignment = {};
      (where.assignment as Prisma.AssignmentWhereInput).subjectId = subjectId;
    }

    // ─── Query (sin paginación) ─────────────────────────
    const records = await prisma.attendance.findMany({
      where,
      include: {
        assignment: {
          include: { group: true, subject: true },
        },
        student: true,
      },
      orderBy: { date: "desc" },
    });

    const csvRows: CsvRow[] = records.map((r) => ({
      Fecha: formatDate(r.date),
      Estudiante: `${r.student.name} ${r.student.lastname}`,
      Documento: r.student.document,
      Grupo: r.assignment.group.name,
      Materia: r.assignment.subject.name,
      Estado: translateStatus(r.present),
      Observaciones: r.observation ?? "",
    }));

    return { success: true, data: { csvRows }, totalCount: csvRows.length };
  } catch (error) {
    console.error("[exportAttendanceCsvAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al exportar reporte de asistencia",
    };
  }
}

// ─── Types ───────────────────────────────────────────────────────

export interface CsvRow {
  Fecha: string;
  Estudiante: string;
  Documento: string;
  Grupo: string;
  Materia: string;
  Estado: string;
  Observaciones: string;
}

// ─── Helpers ─────────────────────────────────────────────────────

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0]; // YYYY-MM-DD
}

function translateStatus(status: string): string {
  const map: Record<string, string> = {
    PRESENT: "Presente",
    ABSENT: "Ausente",
    LATE: "Retardo",
    JUSTIFIED: "Justificado",
    UNAUTHORIZED: "No autorizada",
  };
  return map[status] ?? status;
}
