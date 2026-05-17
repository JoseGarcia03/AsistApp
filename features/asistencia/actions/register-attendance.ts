"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { auditLog } from "@/lib/helpers/audit-log";
import { registerAttendanceSchema } from "../schemas";
import {
  validateDateInWindow,
  validateEditAccess,
  normalizeDate,
} from "../attendance-validation";
import type { ActionResult } from "../types";

export async function registerAttendanceAction(
  input: unknown,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asistencia.register")) {
    return { success: false, error: "Sin permiso para registrar asistencia" };
  }

  const parsed = registerAttendanceSchema.safeParse(input);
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

  const { assignmentId, studentId, date, status, observation, editReason } =
    parsed.data;
  const today = normalizeDate(new Date());
  const normalizedDate = normalizeDate(date);

  try {
    // 1. Verificar asignación y año escolar
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId, deletedAt: null },
      select: {
        id: true,
        institutionId: true,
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

    // 2. School year lock check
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

    // 4. JUSTIFIED permission gate (solo roles autorizados pueden marcar JUSTIFIED)
    if (status === "JUSTIFIED" && !can(actor.role, "asistencia.justify")) {
      return {
        success: false,
        error: "No tienes permiso para marcar asistencia como justificada",
      };
    }

    // 6. Verificar si ya existe un registro (para determinar create vs edit)
    const existingRecord = await prisma.attendance.findFirst({
      where: {
        assignmentId,
        studentId,
        date: normalizedDate,
      },
      select: { id: true, present: true, observation: true },
    });

    const isEdit = !!existingRecord;

    // 5. Edit access validation (solo si es edición)
    if (isEdit) {
      if (!can(actor.role, "asistencia.edit")) {
        return {
          success: false,
          error: "Sin permiso para editar asistencia",
        };
      }

      const editAccess = validateEditAccess(actor.role, normalizedDate, today);
      if (!editAccess.allowed) {
        return { success: false, error: editAccess.error ?? "No tienes permiso para editar este registro" };
      }

      // TODO: UI should collect editReason for past-date edits across all roles.
      // For now, only PROFESOR is strictly required to provide an edit reason.
      if (editAccess.requiresEditReason && !editReason && actor.role === "PROFESOR") {
        return {
          success: false,
          error: "Debes proporcionar un motivo de edición",
          fieldErrors: {
            editReason: [
              "El motivo es requerido para editar registros pasados",
            ],
          },
        };
      }
    }

    // 6. Upsert
    if (isEdit) {
      const updated = await prisma.attendance.update({
        where: { id: existingRecord.id },
        data: {
          present: status,
          observation: observation ?? null,
          editReason: editReason ?? null,
          editedAt: new Date(),
          editedBy: actor.id,
        },
      });

      await auditLog({
        userId: actor.id,
        institutionId: assignment.institutionId,
        action: "UPDATE",
        model: "Attendance",
        recordId: updated.id,
        before: { present: existingRecord.present },
        after: { present: status, observation, editReason },
      });
    } else {
      const created = await prisma.attendance.create({
        data: {
          assignmentId,
          studentId,
          date: normalizedDate,
          present: status,
          observation: observation ?? null,
        },
      });

      await auditLog({
        userId: actor.id,
        institutionId: assignment.institutionId,
        action: "CREATE",
        model: "Attendance",
        recordId: created.id,
        after: {
          assignmentId,
          studentId,
          date: normalizedDate,
          present: status,
          observation,
        },
      });
    }

    revalidatePath("/asistencia");
    return { success: true };
  } catch (error) {
    console.error("[registerAttendance] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al registrar asistencia",
    };
  }
}
