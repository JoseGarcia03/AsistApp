import { z } from "zod";
import { AttendanceStatus } from "@prisma/client";

const requiredObjectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "ID inválido");

const attendanceStatusEnum = z.nativeEnum(AttendanceStatus);

/**
 * Normaliza una fecha a medianoche en la zona horaria LOCAL.
 * Debe coincidir con normalizeDate() en attendance-validation.ts
 * para que las consultas en Prisma encuentren los registros guardados.
 */
function normalizeToMidnightLocal(val: unknown): Date | undefined {
  if (val === "" || val === null || val === undefined) return undefined;

  if (val instanceof Date) {
    return new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }

  if (typeof val === "string") {
    const parts = val.split("-").map(Number);
    if (parts.length === 3 && !isNaN(parts[0])) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    const d = new Date(val);
    if (isNaN(d.getTime())) return undefined;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  return undefined;
}

const normalizedDate = z.preprocess(normalizeToMidnightLocal, z.date({ message: "Fecha inválida" }));

// ─── Register / Update Attendance ──────────────────────────

export const registerAttendanceSchema = z.object({
  assignmentId: requiredObjectId,
  studentId: requiredObjectId,
  date: normalizedDate,
  status: attendanceStatusEnum,
  observation: z.string().max(500).optional(),
  editReason: z.string().min(10, "Debe tener al menos 10 caracteres").max(500).optional(),
});

export type RegisterAttendanceInput = z.infer<typeof registerAttendanceSchema>;

// ─── Bulk Mark Present ─────────────────────────────────────

export const bulkMarkPresentSchema = z.object({
  assignmentId: requiredObjectId,
  date: normalizedDate,
});

export type BulkMarkPresentInput = z.infer<typeof bulkMarkPresentSchema>;

// ─── Edit Attendance (by recordId) ─────────────────────────

export const editAttendanceSchema = z.object({
  recordId: requiredObjectId,
  status: attendanceStatusEnum,
  observation: z.string().max(500).optional(),
  editReason: z.string().min(10, "Debe tener al menos 10 caracteres").max(500).optional(),
});

export type EditAttendanceInput = z.infer<typeof editAttendanceSchema>;

// ─── Get Attendance Sheet ──────────────────────────────────

export const getAttendanceSheetSchema = z.object({
  assignmentId: requiredObjectId,
  date: normalizedDate,
});

export type GetAttendanceSheetInput = z.infer<typeof getAttendanceSheetSchema>;
