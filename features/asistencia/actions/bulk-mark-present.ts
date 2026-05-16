"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { auditLog } from "@/lib/helpers/audit-log";
import { bulkMarkPresentSchema } from "../schemas";
import { validateDateInWindow, normalizeDate } from "../attendance-validation";
import type { BulkMarkResult } from "../types";

export async function bulkMarkPresentAction(
  input: unknown,
): Promise<BulkMarkResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asistencia.register")) {
    return { success: false, error: "Sin permiso para registrar asistencia" };
  }

  const parsed = bulkMarkPresentSchema.safeParse(input);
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
  const today = normalizeDate(new Date());
  const normalizedDate = normalizeDate(date);

  try {
    // 1. Verificar asignación y año escolar
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId, deletedAt: null },
      select: {
        id: true,
        institutionId: true,
        groupId: true,
        schoolYear: {
          select: { id: true, active: true, startDate: true, endDate: true },
        },
      },
    });

    if (!assignment) {
      return { success: false, error: "Asignación no encontrada" };
    }

    // Scope check
    if (
      actor.role !== "SUPER_ADMIN" &&
      actor.institutionId !== assignment.institutionId
    ) {
      return { success: false, error: "No autorizado" };
    }

    // 2. School year lock
    if (!assignment.schoolYear.active) {
      return { success: false, error: "Año escolar cerrado" };
    }

    // 3. Date window validation
    const dateValidation = validateDateInWindow(
      actor.role,
      normalizedDate,
      today,
      assignment.schoolYear.startDate,
      assignment.schoolYear.endDate,
    );
    if (!dateValidation.valid) {
      return { success: false, error: dateValidation.error ?? "Fecha fuera del rango permitido" };
    }

    // 4. Obtener estudiantes sin registro de asistencia para esta fecha
    const existingStudentIds = (
      await prisma.attendance.findMany({
        where: {
          assignmentId,
          date: normalizedDate,
        },
        select: { studentId: true },
      })
    ).map((r) => r.studentId);

    const unmarkedStudents = await prisma.enrollment.findMany({
      where: {
        groupId: assignment.groupId,
        status: "ACTIVE",
        student: { active: true, deletedAt: null },
        studentId: { notIn: existingStudentIds },
      },
      select: { studentId: true },
    });

    if (unmarkedStudents.length === 0) {
      return { success: true, count: 0 };
    }

    // 5. Crear registros PRESENT para todos los estudiantes sin marca
    const createdRecords = await Promise.all(
      unmarkedStudents.map((enrollment) =>
        prisma.attendance.create({
          data: {
            assignmentId,
            studentId: enrollment.studentId,
            date: normalizedDate,
            present: "PRESENT",
          },
        }),
      ),
    );

    // 6. Audit log (un solo log para la operación masiva)
    await auditLog({
      userId: actor.id,
      institutionId: assignment.institutionId,
      action: "CREATE",
      model: "Attendance",
      recordId: `bulk:${assignmentId}:${normalizedDate.toISOString()}`,
      after: {
        count: createdRecords.length,
        assignmentId,
        date: normalizedDate,
        status: "PRESENT",
      },
    });

    revalidatePath("/asistencia");
    return { success: true, count: createdRecords.length };
  } catch (error) {
    console.error("[bulkMarkPresent] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al marcar presentes en lote",
    };
  }
}
