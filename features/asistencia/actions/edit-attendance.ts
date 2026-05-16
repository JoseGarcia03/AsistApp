"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { can } from "@/lib/permissions";
import { getActor } from "@/lib/helpers/require-session";
import { auditLog } from "@/lib/helpers/audit-log";
import { editAttendanceSchema } from "../schemas";
import { validateEditAccess, normalizeDate } from "../attendance-validation";
import type { ActionResult } from "../types";

export async function editAttendanceAction(
  input: unknown,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  if (!can(actor.role, "asistencia.edit")) {
    return { success: false, error: "Sin permiso para editar asistencia" };
  }

  const parsed = editAttendanceSchema.safeParse(input);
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

  const { recordId, status, observation, editReason } = parsed.data;
  const today = normalizeDate(new Date());

  try {
    // 1. Obtener el registro existente con su asignación
    const existing = await prisma.attendance.findUnique({
      where: { id: recordId },
      include: {
        assignment: {
          select: {
            id: true,
            institutionId: true,
            schoolYear: {
              select: { active: true },
            },
          },
        },
      },
    });

    if (!existing) {
      return { success: false, error: "Registro de asistencia no encontrado" };
    }

    // 2. Scope check
    if (
      actor.role !== "SUPER_ADMIN" &&
      actor.institutionId !== existing.assignment.institutionId
    ) {
      return { success: false, error: "No autorizado" };
    }

    // 3. School year lock
    if (!existing.assignment.schoolYear.active) {
      return { success: false, error: "Año escolar cerrado" };
    }

    // 4. JUSTIFIED permission gate
    if (status === "JUSTIFIED" && !can(actor.role, "asistencia.justify")) {
      return {
        success: false,
        error: "No tienes permiso para marcar asistencia como justificada",
      };
    }

    // 5. Edit access validation
    const editAccess = validateEditAccess(actor.role, existing.date, today);
    if (!editAccess.allowed) {
      return { success: false, error: editAccess.error ?? "No tienes permiso para editar este registro" };
    }

    if (editAccess.requiresEditReason && !editReason) {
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

    // 6. Update
    const updated = await prisma.attendance.update({
      where: { id: recordId },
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
      institutionId: existing.assignment.institutionId,
      action: "UPDATE",
      model: "Attendance",
      recordId: updated.id,
      before: {
        present: existing.present,
        observation: existing.observation,
      },
      after: { present: status, observation, editReason },
    });

    revalidatePath("/asistencia");
    return { success: true };
  } catch (error) {
    console.error("[editAttendance] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al editar asistencia",
    };
  }
}
