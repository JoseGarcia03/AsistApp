"use server";

import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { validateDateRange, getDefaultAuditDateFrom, getDefaultDateTo } from "@/features/reportes/utils/date-validation";
import type { ReportResult } from "@/features/reportes/types";

// ─── Constants ──────────────────────────────────────────────────

const MAX_DAYS = 30;

// ─── Schema ──────────────────────────────────────────────────────

const exportAuditSchema = z.object({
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
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

export interface CsvRow {
  Fecha: string;
  Usuario: string;
  Modelo: string;
  Acción: string;
  "ID Registro": string;
  Cambios: string;
  Institución: string;
}

/**
 * Server action: Exporta el reporte de auditoría a CSV.
 * Requiere permiso `reportes.export` + rol ADMIN/SUPER_ADMIN.
 */
export async function exportAuditCsvAction(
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

    // Extra check: solo ADMIN o SUPER_ADMIN para auditoría
    if (actor.role !== "ADMIN" && actor.role !== "SUPER_ADMIN") {
      return {
        success: false,
        error: "No tienes acceso al reporte de auditoría",
      };
    }

    // 4. Validación Zod
    const parsed = exportAuditSchema.safeParse(input);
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
      institutionId: requestedInstitutionId,
    } = parsed.data;

    const dateFrom = rawDateFrom ?? getDefaultAuditDateFrom();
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

    // ─── Query (sin paginación) ─────────────────────────
    const records = await prisma.auditLog.findMany({
      where: prismaWhere,
      include: {
        user: { select: { name: true, lastname: true } },
        institution: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const csvRows: CsvRow[] = records.map((r) => ({
      Fecha: formatDateTime(r.createdAt),
      Usuario: r.user ? `${r.user.name} ${r.user.lastname}` : "Sistema",
      Modelo: r.model,
      Acción: translateAction(r.action),
      "ID Registro": r.recordId,
      Cambios: r.changes ? JSON.stringify(r.changes) : "",
      Institución: r.institution?.name ?? "",
    }));

    return { success: true, data: { csvRows }, totalCount: csvRows.length };
  } catch (error) {
    console.error("[exportAuditCsvAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al exportar reporte de auditoría",
    };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────

function formatDateTime(d: Date): string {
  return d.toISOString().replace("T", " ").substring(0, 19);
}

function translateAction(action: string): string {
  const map: Record<string, string> = {
    CREATE: "Creación",
    UPDATE: "Edición",
    DELETE: "Eliminación",
  };
  return map[action] ?? action;
}
