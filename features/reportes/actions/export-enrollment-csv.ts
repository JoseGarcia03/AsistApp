"use server";

import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import type { ReportResult } from "@/features/reportes/types";
import type { Prisma } from "@prisma/client";

// ─── Schema ──────────────────────────────────────────────────────

const exportEnrollmentSchema = z.object({
  schoolYearId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  groupId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  status: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

export interface CsvRow {
  Estudiante: string;
  Documento: string;
  Grupo: string;
  "Año Escolar": string;
  Estado: string;
  "Fecha Matrícula": string;
  "Última Actualización": string;
}

/**
 * Server action: Exporta el reporte de matrículas a CSV.
 * Requiere permiso `reportes.export`.
 */
export async function exportEnrollmentCsvAction(
  input: unknown,
): Promise<ReportResult<{ csvRows: CsvRow[] }>> {
  try {
    // 2. Sesión
    const actor = await getActor();
    if (!actor) return { success: false, error: "No autenticado" };

    // 3. Permiso
    if (!can(actor.role, "reportes.export")) {
      return { success: false, error: "Sin permiso para exportar reportes" };
    }

    // 4. Validación Zod
    const parsed = exportEnrollmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Datos inválidos",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      };
    }

    const {
      schoolYearId: rawSchoolYearId,
      groupId,
      status,
      institutionId: requestedInstitutionId,
    } = parsed.data;

    // 5. Scope
    const scope = institutionScope(actor, requestedInstitutionId);

    // ─── Resolver schoolYearId por defecto ──────────────
    let resolvedSchoolYearId = rawSchoolYearId;
    if (!resolvedSchoolYearId) {
      const activeSchoolYear = await prisma.schoolYear.findFirst({
        where: {
          ...scope,
          active: true,
          deletedAt: null,
        },
        select: { id: true },
        orderBy: { startDate: "desc" },
      });

      if (!activeSchoolYear) {
        const latest = await prisma.schoolYear.findFirst({
          where: { ...scope, deletedAt: null },
          select: { id: true },
          orderBy: { startDate: "desc" },
        });
        resolvedSchoolYearId = latest?.id;
      } else {
        resolvedSchoolYearId = activeSchoolYear.id;
      }
    }

    // ─── Construir WHERE ────────────────────────────────
    const where: Prisma.EnrollmentWhereInput = { ...scope };

    if (resolvedSchoolYearId) {
      where.schoolYearId = resolvedSchoolYearId;
    }

    if (groupId) {
      where.groupId = groupId;
    }

    if (status && status !== "all") {
      where.status = status as Prisma.EnumEnrollmentStatusFilter["equals"];
    }

    // ─── Query (sin paginación) ─────────────────────────
    const records = await prisma.enrollment.findMany({
      where,
      include: {
        student: true,
        group: true,
        schoolYear: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const csvRows: CsvRow[] = records.map((r) => ({
      Estudiante: `${r.student.name} ${r.student.lastname}`,
      Documento: r.student.document,
      Grupo: r.group.name,
      "Año Escolar": r.schoolYear.name,
      Estado: translateEnrollmentStatus(r.status),
      "Fecha Matrícula": formatDate(r.createdAt),
      "Última Actualización": formatDate(r.updatedAt),
    }));

    return { success: true, data: { csvRows }, totalCount: csvRows.length };
  } catch (error) {
    console.error("[exportEnrollmentCsvAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al exportar reporte de matrículas",
    };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function translateEnrollmentStatus(status: string): string {
  const map: Record<string, string> = {
    ACTIVE: "Activa",
    WITHDRAWN: "Retirada",
    TRANSFERRED: "Transferida",
    PROMOTED: "Promovida",
    REPEATED: "Repitente",
    GRADUATED: "Graduado",
  };
  return map[status] ?? status;
}
