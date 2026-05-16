"use server";

import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { institutionScope } from "@/lib/helpers/scope";
import { getAttendanceSheetSchema } from "../schemas";
import { normalizeDate } from "../attendance-validation";
import type { AttendanceSheetResult } from "../types";

export async function getAttendanceSheetAction(
  input: unknown,
): Promise<AttendanceSheetResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asistencia.view")) {
    return { success: false, error: "Sin permiso para ver asistencia" };
  }

  const parsed = getAttendanceSheetSchema.safeParse(input);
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

  const { assignmentId, date } = parsed.data;
  const normalizedDate = normalizeDate(date);

  try {
    // 1. Verificar que la asignación pertenece a la institución del actor
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId, deletedAt: null },
      select: {
        id: true,
        institutionId: true,
        groupId: true,
        schoolYearId: true,
      },
    });

    if (!assignment) {
      return { success: false, error: "Asignación no encontrada" };
    }

    // Scope check
    const scope = institutionScope(actor);
    if (
      scope.institutionId &&
      assignment.institutionId !== scope.institutionId
    ) {
      return { success: false, error: "No autorizado" };
    }

    // 2. Obtener estudiantes matriculados activos
    const enrollments = await prisma.enrollment.findMany({
      where: {
        groupId: assignment.groupId,
        status: "ACTIVE",
        student: { active: true, deletedAt: null },
      },
      include: {
        student: {
          select: { id: true, name: true, lastname: true },
        },
      },
      orderBy: { student: { lastname: "asc" } },
    });

    // 3. Obtener registros de asistencia existentes para esa fecha
    const records = await prisma.attendance.findMany({
      where: {
        assignmentId,
        date: normalizedDate,
      },
      select: {
        id: true,
        studentId: true,
        present: true,
        observation: true,
        editReason: true,
        editedAt: true,
        editedBy: true,
      },
    });

    // 4. Armar roster: estudiantes con su estado actual
    const students = enrollments.map((e) => ({
      id: e.student.id,
      name: e.student.name,
      lastname: e.student.lastname,
    }));

    const recordsMapped = records.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      status: r.present,
      observation: r.observation,
      editReason: r.editReason,
      editedAt: r.editedAt,
      editedBy: r.editedBy,
    }));

    return {
      success: true,
      data: {
        date: normalizedDate,
        assignmentId,
        students,
        records: recordsMapped,
      },
    };
  } catch (error) {
    console.error("[getAttendanceSheet] Error:", error);
    return {
      success: false,
      error: "Error al cargar la hoja de asistencia",
    };
  }
}
