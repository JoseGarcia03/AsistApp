"use server";

import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import type { ReportResult } from "@/features/reportes/types";

// ─── Schema ──────────────────────────────────────────────────────

const exportAssignmentSchema = z.object({
  groupId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  subjectId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  status: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
  includeSubstitutes: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .default("true"),
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

export interface CsvRow {
  Docente: string;
  Grupo: string;
  Materia: string;
  Tipo: string;
  "Inicio Suplencia": string;
  "Fin Suplencia": string;
  Estado: string;
}

/**
 * Server action: Exporta el reporte de asignaciones a CSV.
 * Requiere permiso `reportes.export`.
 */
export async function exportAssignmentCsvAction(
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
    const parsed = exportAssignmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Datos inválidos",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      };
    }

    const {
      groupId,
      subjectId,
      status,
      includeSubstitutes,
      institutionId: requestedInstitutionId,
    } = parsed.data;

    // 5. Scope
    const scope = institutionScope(actor, requestedInstitutionId);

    // ─── Construir WHERE ────────────────────────────────
    const where: Record<string, unknown> = {
      deletedAt: null,
    };

    if (scope.institutionId) {
      where.institutionId = scope.institutionId;
    }

    if (status === "ACTIVE") {
      where.active = true;
    } else if (status === "ENDED") {
      where.active = false;
    } else {
      where.active = true;
    }

    if (groupId) {
      where.groupId = groupId;
    }

    if (subjectId) {
      where.subjectId = subjectId;
    }

    const rawIncludeSubstitutes =
      includeSubstitutes === "true" || includeSubstitutes === true;
    if (!rawIncludeSubstitutes) {
      where.isSubstitute = false;
    }

    // ─── Query (sin paginación) ─────────────────────────
    const records = await prisma.assignment.findMany({
      where: where as import("@prisma/client").Prisma.AssignmentWhereInput,
      include: {
        teacher: { select: { name: true, lastname: true } },
        group: { select: { name: true } },
        subject: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const csvRows: CsvRow[] = records.map((r) => ({
      Docente: `${r.teacher.name} ${r.teacher.lastname}`,
      Grupo: r.group.name,
      Materia: r.subject.name,
      Tipo: r.isSubstitute ? "Suplente" : "Regular",
      "Inicio Suplencia": r.substituteFrom ? formatDate(r.substituteFrom) : "",
      "Fin Suplencia": r.substituteTo ? formatDate(r.substituteTo) : "",
      Estado: r.active ? "ACTIVE" : "ENDED",
    }));

    return { success: true, data: { csvRows }, totalCount: csvRows.length };
  } catch (error) {
    console.error("[exportAssignmentCsvAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al exportar reporte de asignaciones",
    };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}
