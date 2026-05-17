"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import type { ReportResult, KpiItem } from "@/features/reportes/types";
import type { AssignmentReportRow } from "@/features/reportes/types";
import type { Prisma } from "@prisma/client";

// ─── Constants ──────────────────────────────────────────────────

const PAGE_SIZE = 20;

// ─── Schema ──────────────────────────────────────────────────────

const assignmentReportSchema = z.object({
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
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(PAGE_SIZE),
  institutionId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

// ─── Action ──────────────────────────────────────────────────────

export type AssignmentReportData = {
  rows: AssignmentReportRow[];
  kpis: KpiItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/**
 * Server action: Obtiene el reporte paginado de asignaciones y suplencias con KPIs.
 *
 * Patrón obligatorio del proyecto:
 * 1. "use server" ✓
 * 2. Sesión (getActor)
 * 3. Permiso (can)
 * 4. Validación Zod
 * 5. Resolver institutionId con helper
 * 6. Operación Prisma
 * 7. auditLog (omitido para lecturas)
 * 8. revalidatePath
 *
 * KPIs:
 * - Total asignaciones activas
 * - Suplencias vigentes (isSubstitute + fechas vigentes)
 * - Docentes con asignación
 * - Grupos cubiertos
 */
export async function getAssignmentReportAction(
  input: unknown,
): Promise<ReportResult<AssignmentReportData>> {
  try {
    // 2. Sesión
    const actor = await getActor();
    if (!actor) return { success: false, error: "No autenticado" };

    // 3. Permiso
    if (!can(actor.role, "reportes.view")) {
      return { success: false, error: "Sin permiso para ver reportes" };
    }

    // 4. Validación Zod
    const parsed = assignmentReportSchema.safeParse(input);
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
      page,
      pageSize,
      institutionId: requestedInstitutionId,
    } = parsed.data;

    // 5. Scope
    const scope = institutionScope(actor, requestedInstitutionId);

    // ─── Construir WHERE base ────────────────────────────
    const where: Prisma.AssignmentWhereInput = {
      deletedAt: null,
    };

    // Scope institution
    if (scope.institutionId) {
      where.institutionId = scope.institutionId;
    }

    // Filtro de status: ACTIVE o ENDED
    if (status === "ACTIVE") {
      where.active = true;
    } else if (status === "ENDED") {
      where.active = false;
    } else {
      where.active = true; // default: solo activas
    }

    // Filtro de grupo
    if (groupId) {
      where.groupId = groupId;
    }

    // Filtro de materia
    if (subjectId) {
      where.subjectId = subjectId;
    }

    // Filtro de suplencias
    const rawIncludeSubstitutes =
      includeSubstitutes === "true" || includeSubstitutes === true;
    if (!rawIncludeSubstitutes) {
      where.isSubstitute = false;
    }

    // ─── KPIs ────────────────────────────────────────────
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    // Para KPIs usamos el mismo where pero sin paginación
    const kpiWhere: Prisma.AssignmentWhereInput = { ...where, deletedAt: null };
    // KPIs: solo asignaciones activas para los totales
    const activeKpiWhere: Prisma.AssignmentWhereInput = {
      ...kpiWhere,
      active: true,
    };

    const [
      totalActiveAssignments,
      activeSubstitutions,
      teacherCount,
      groupCount,
    ] = await Promise.all([
      // Total asignaciones activas
      prisma.assignment.count({ where: activeKpiWhere }),

      // Suplencias vigentes
      prisma.assignment.count({
        where: {
          ...activeKpiWhere,
          isSubstitute: true,
          substituteFrom: { lte: todayEnd },
          substituteTo: { gte: today },
        },
      }),

      // Docentes con asignación activa
      prisma.assignment
        .findMany({
          where: activeKpiWhere,
          select: { teacherId: true },
          distinct: ["teacherId"],
        })
        .then((r) => r.length),

      // Grupos cubiertos
      prisma.assignment
        .findMany({
          where: activeKpiWhere,
          select: { groupId: true },
          distinct: ["groupId"],
        })
        .then((r) => r.length),
    ]);

    const kpis: KpiItem[] = [
      {
        label: "Asignaciones activas",
        value: totalActiveAssignments,
        variant: "default",
      },
      {
        label: "Suplencias vigentes",
        value: activeSubstitutions,
        variant: "warning",
      },
      {
        label: "Docentes con asignación",
        value: teacherCount,
        variant: "success",
      },
      {
        label: "Grupos cubiertos",
        value: groupCount,
        variant: "default",
      },
    ];

    // ─── Datos paginados ─────────────────────────────────
    const totalCount = await prisma.assignment.count({ where });

    const records = await prisma.assignment.findMany({
      where,
      include: {
        teacher: { select: { name: true, lastname: true } },
        group: { select: { name: true } },
        subject: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const rows: AssignmentReportRow[] = records.map((r) => ({
      teacherName: `${r.teacher.name} ${r.teacher.lastname}`,
      groupName: r.group.name,
      subjectName: r.subject.name,
      type: r.isSubstitute ? "Suplente" : "Regular",
      substituteFrom: r.substituteFrom,
      substituteTo: r.substituteTo,
      status: r.active ? "ACTIVE" : "ENDED",
    }));

    const totalPages = Math.ceil(totalCount / pageSize);

    // 8. revalidatePath
    revalidatePath("/reportes/asignaciones");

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
    console.error("[getAssignmentReportAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al obtener reporte de asignaciones",
    };
  }
}
