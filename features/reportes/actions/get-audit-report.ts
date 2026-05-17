"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { validateDateRange, getDefaultAuditDateFrom, getDefaultDateTo } from "@/features/reportes/utils/date-validation";
import type { ReportResult, KpiItem } from "@/features/reportes/types";
import type { AuditReportRow } from "@/features/reportes/types";

// ─── Constants ──────────────────────────────────────────────────

const PAGE_SIZE = 20;
const MAX_DAYS = 30;

// ─── Schema ──────────────────────────────────────────────────────

const auditReportSchema = z.object({
  userId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  model: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  action: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(PAGE_SIZE),
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

export type AuditReportData = {
  rows: AuditReportRow[];
  kpis: KpiItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/**
 * Server action: Obtiene el reporte paginado de auditoría con KPIs.
 *
 * Patrón obligatorio del proyecto:
 * 1. "use server" ✓
 * 2. Sesión (getActor)
 * 3. Permiso (can) + extra check: solo ADMIN o SUPER_ADMIN
 * 4. Validación Zod
 * 5. Resolver institutionId con helper
 * 6. Operación Prisma
 * 7. auditLog (omitido para lecturas)
 * 8. revalidatePath
 *
 * Restricciones:
 * - Solo ADMIN y SUPER_ADMIN (COORDINADOR y PROFESOR reciben 403)
 * - Rango máximo 30 días
 * - Default dateFrom: hace 7 días
 * - ADMIN ve solo su institución; SUPER_ADMIN ve todo
 */
export async function getAuditReportAction(
  input: unknown,
): Promise<ReportResult<AuditReportData>> {
  try {
    // 2. Sesión
    const actor = await getActor();
    if (!actor) return { success: false, error: "No autenticado" };

    // 3. Permiso — solo ADMIN y SUPER_ADMIN
    if (!can(actor.role, "reportes.view")) {
      return { success: false, error: "Sin permiso para ver reportes" };
    }

    // Extra check: solo ADMIN o SUPER_ADMIN para auditoría
    if (actor.role !== "ADMIN" && actor.role !== "SUPER_ADMIN") {
      return {
        success: false,
        error: "No tienes acceso al reporte de auditoría",
      };
    }

    // 4. Validación Zod
    const parsed = auditReportSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Datos inválidos",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      };
    }

    const {
      userId,
      model,
      action,
      dateFrom: rawDateFrom,
      dateTo: rawDateTo,
      page,
      pageSize,
      institutionId: requestedInstitutionId,
    } = parsed.data;

    // Resolver fechas por defecto
    const dateFrom = rawDateFrom ?? getDefaultAuditDateFrom();
    const dateTo = rawDateTo ?? getDefaultDateTo();

    // Validar rango de fechas (máx 30 días)
    const dateError = validateDateRange(dateFrom, dateTo, MAX_DAYS);
    if (dateError) {
      return { success: false, error: dateError };
    }

    // 5. Scope
    const scope = institutionScope(actor, requestedInstitutionId);

    // ─── Construir WHERE ────────────────────────────────
    const dateFromDate = new Date(dateFrom + "T00:00:00");
    const dateToDate = new Date(dateTo + "T23:59:59.999");

    const where: Record<string, unknown> = {
      createdAt: { gte: dateFromDate, lte: dateToDate },
    };

    if (scope.institutionId) {
      where.institutionId = scope.institutionId;
    }

    if (userId) {
      where.userId = userId;
    }

    if (model) {
      where.model = model;
    }

    if (action) {
      where.action = action;
    }

    const prismaWhere = where as import("@prisma/client").Prisma.AuditLogWhereInput;

    // ─── KPIs ────────────────────────────────────────────
    const [groupedByAction, totalCount, distinctUsers, distinctModels] =
      await Promise.all([
        // groupBy action
        prisma.auditLog.groupBy({
          by: ["action"],
          where: prismaWhere,
          _count: true,
        }),

        // Total
        prisma.auditLog.count({ where: prismaWhere }),

        // Usuarios distintos
        prisma.auditLog
          .findMany({
            where: prismaWhere,
            select: { userId: true },
            distinct: ["userId"],
          })
          .then((r) => r.length),

        // Modelos afectados
        prisma.auditLog
          .findMany({
            where: prismaWhere,
            select: { model: true },
            distinct: ["model"],
          })
          .then((r) => r.length),
      ]);

    const actionCounts: Record<string, number> = {};
    for (const g of groupedByAction) {
      actionCounts[g.action] = g._count;
    }

    const kpis: KpiItem[] = [
      { label: "Total registros", value: totalCount, variant: "default" },
      {
        label: "Creaciones",
        value: actionCounts["CREATE"] ?? 0,
        variant: "success",
      },
      {
        label: "Ediciones",
        value: actionCounts["UPDATE"] ?? 0,
        variant: "warning",
      },
      {
        label: "Eliminaciones",
        value: actionCounts["DELETE"] ?? 0,
        variant: "danger",
      },
      {
        label: "Usuarios distintos",
        value: distinctUsers,
        variant: "default",
      },
      {
        label: "Modelos afectados",
        value: distinctModels,
        variant: "default",
      },
    ];

    // ─── Datos paginados ─────────────────────────────────
    const records = await prisma.auditLog.findMany({
      where: prismaWhere,
      include: {
        user: { select: { name: true, lastname: true } },
        institution: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const rows: AuditReportRow[] = records.map((r) => ({
      date: r.createdAt,
      userName: r.user ? `${r.user.name} ${r.user.lastname}` : null,
      model: r.model,
      action: r.action,
      recordId: r.recordId,
      changes: r.changes ? JSON.stringify(r.changes) : null,
      institutionName: r.institution?.name ?? null,
    }));

    const totalPages = Math.ceil(totalCount / pageSize);

    // 8. revalidatePath
    revalidatePath("/reportes/auditoria");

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
    console.error("[getAuditReportAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al obtener reporte de auditoría",
    };
  }
}
