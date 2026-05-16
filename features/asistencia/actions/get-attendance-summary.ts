"use server";

import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { z } from "zod";
import { normalizeDate } from "../attendance-validation";
import type { AttendanceSummaryResult } from "../types";

const summarySchema = z.object({
  assignmentId: z.string().regex(/^[0-9a-fA-F]{24}$/, "ID inválido"),
  from: z.preprocess(
    (val) => (typeof val === "string" ? new Date(val) : val),
    z.date(),
  ),
  to: z.preprocess(
    (val) => (typeof val === "string" ? new Date(val) : val),
    z.date(),
  ),
});

export async function getAttendanceSummaryAction(
  input: unknown,
): Promise<AttendanceSummaryResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // Solo admin/coord/super_admin pueden ver resúmenes
  if (!can(actor.role, "asistencia.edit_past")) {
    return { success: false, error: "Sin permiso para ver resúmenes" };
  }

  const parsed = summarySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<
        string,
        string[]
      >,
    };
  }

  const { assignmentId, from, to } = parsed.data;
  const fromNormalized = normalizeDate(from);
  const toNormalized = normalizeDate(to);

  try {
    // Verificar que la asignación pertenece a la institución del actor
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId, deletedAt: null },
      select: { id: true, institutionId: true },
    });

    if (!assignment) {
      return { success: false, error: "Asignación no encontrada" };
    }

    const scope = institutionScope(actor);
    if (
      scope.institutionId &&
      assignment.institutionId !== scope.institutionId
    ) {
      return { success: false, error: "No autorizado" };
    }

    // Agrupar por status
    const records = await prisma.attendance.groupBy({
      by: ["present"],
      where: {
        assignmentId,
        date: {
          gte: fromNormalized,
          lte: toNormalized,
        },
      },
      _count: { present: true },
    });

    const summary = records.map((r) => ({
      status: r.present,
      count: r._count.present,
    }));

    return { success: true, data: summary };
  } catch (error) {
    console.error("[getAttendanceSummary] Error:", error);
    return {
      success: false,
      error: "Error al cargar el resumen de asistencia",
    };
  }
}
