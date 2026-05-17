"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import type { ReportResult, KpiItem } from "@/features/reportes/types";
import type { EnrollmentReportRow } from "@/features/reportes/types";
import type { Prisma } from "@prisma/client";

// ─── Constants ──────────────────────────────────────────────────

const PAGE_SIZE = 20;

// ─── Schema ──────────────────────────────────────────────────────

const enrollmentReportSchema = z.object({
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
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(PAGE_SIZE),
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

export type EnrollmentReportData = {
  rows: EnrollmentReportRow[];
  kpis: KpiItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/**
 * Server action: Obtiene el reporte paginado de matrículas con KPIs.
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
 * Sin límite de rango de fecha (opera por estado, no por fecha).
 * Default: año escolar activo.
 */
export async function getEnrollmentReportAction(
  input: unknown,
): Promise<ReportResult<EnrollmentReportData>> {
  try {
    // 2. Sesión
    const actor = await getActor();
    if (!actor) return { success: false, error: "No autenticado" };

    // 3. Permiso — PROFESOR no tiene acceso a matrículas
    if (!can(actor.role, "reportes.view")) {
      return { success: false, error: "Sin permiso para ver reportes" };
    }

    // 4. Validación Zod
    const parsed = enrollmentReportSchema.safeParse(input);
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
      page,
      pageSize,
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

      // Si no hay año activo, usar el más reciente
      if (!activeSchoolYear) {
        const latest = await prisma.schoolYear.findFirst({
          where: {
            ...scope,
            deletedAt: null,
          },
          select: { id: true },
          orderBy: { startDate: "desc" },
        });
        resolvedSchoolYearId = latest?.id;
      } else {
        resolvedSchoolYearId = activeSchoolYear.id;
      }
    }

    // ─── Construir WHERE ────────────────────────────────
    const where: Prisma.EnrollmentWhereInput = {
      ...scope,
    };

    if (resolvedSchoolYearId) {
      where.schoolYearId = resolvedSchoolYearId;
    }

    if (groupId) {
      where.groupId = groupId;
    }

    if (status && status !== "all") {
      where.status = status as Prisma.EnumEnrollmentStatusFilter["equals"];
    }

    // ─── KPIs: groupBy status ───────────────────────────
    const grouped = await prisma.enrollment.groupBy({
      by: ["status"],
      where,
      _count: true,
    });

    const totalCount = grouped.reduce((acc, g) => acc + g._count, 0);

    const statusCounts: Record<string, number> = {};
    for (const g of grouped) {
      statusCounts[g.status] = g._count;
    }

    const kpis: KpiItem[] = [
      {
        label: "Total matrículas",
        value: totalCount,
        variant: "default",
      },
      {
        label: "Activas",
        value: formatKpi(statusCounts["ACTIVE"] ?? 0, totalCount),
        variant: "success",
      },
      {
        label: "Retiradas",
        value: formatKpi(statusCounts["WITHDRAWN"] ?? 0, totalCount),
        variant: "danger",
      },
      {
        label: "Transferidas",
        value: formatKpi(statusCounts["TRANSFERRED"] ?? 0, totalCount),
        variant: "warning",
      },
      {
        label: "Promovidas",
        value: formatKpi(statusCounts["PROMOTED"] ?? 0, totalCount),
        variant: "default",
      },
    ];

    // ─── Datos paginados ─────────────────────────────────
    const records = await prisma.enrollment.findMany({
      where,
      include: {
        student: true,
        group: true,
        schoolYear: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const rows: EnrollmentReportRow[] = records.map((r) => ({
      studentName: `${r.student.name} ${r.student.lastname}`,
      document: r.student.document,
      groupName: r.group.name,
      schoolYearName: r.schoolYear.name,
      status: r.status,
      enrollmentDate: r.createdAt,
      lastUpdate: r.updatedAt,
    }));

    const totalPages = Math.ceil(totalCount / pageSize);

    // 8. revalidatePath
    revalidatePath("/reportes/matriculas");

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
    console.error("[getEnrollmentReportAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al obtener reporte de matrículas",
    };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────

function formatKpi(count: number, total: number): string {
  if (total === 0) return "0 (0%)";
  const pct = ((count / total) * 100).toFixed(1);
  return `${count} (${pct}%)`;
}
