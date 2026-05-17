import type { Role } from "@prisma/client";

// ─── Date Utilities ─────────────────────────────────────────

/**
 * Normaliza una fecha a medianoche en la zona horaria LOCAL.
 * Esto evita los bugs de timezone (ej: Argentina UTC-3).
 */
export function normalizeDate(date: Date | string): Date {
  if (typeof date === "string") {
    // "2026-05-16" -> local midnight
    const d = new Date(date + "T00:00:00");
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * ¿Dos fechas caen en el mismo día calendario (local)?
 */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// ─── Role-based Date Window ─────────────────────────────────

export interface DateWindow {
  minDate: Date;
  maxDate: Date;
}

/**
 * Devuelve la ventana de fechas permitidas según el rol.
 *
 * - PROFESOR: today + últimos 7 días (incluyendo hoy)
 * - ADMIN/COORD/SUPER_ADMIN: año escolar completo (requiere schoolYearStart/End)
 */
export function getDateWindow(
  role: Role,
  today: Date,
  schoolYearStart?: Date,
  schoolYearEnd?: Date,
): DateWindow {
  if (role === "PROFESOR") {
    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() - 6);
    return {
      minDate: normalizeDate(minDate),
      maxDate: normalizeDate(today),
    };
  }

  // ADMIN / COORD / SUPER_ADMIN
  return {
    minDate: schoolYearStart ? normalizeDate(schoolYearStart) : normalizeDate(today),
    maxDate: schoolYearEnd ? normalizeDate(schoolYearEnd) : normalizeDate(today),
  };
}

export interface DateValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Valida que una fecha esté dentro de la ventana permitida para el rol.
 */
export function validateDateInWindow(
  role: Role,
  date: Date,
  today: Date,
  schoolYearStart?: Date,
  schoolYearEnd?: Date,
): DateValidationResult {
  const normalizedDate = normalizeDate(date);
  const window = getDateWindow(role, today, schoolYearStart, schoolYearEnd);

  if (normalizedDate.getTime() > window.maxDate.getTime()) {
    return { valid: false, error: "La fecha no puede ser futura" };
  }

  if (normalizedDate.getTime() < window.minDate.getTime()) {
    if (role === "PROFESOR") {
      return {
        valid: false,
        error: "Solo puedes marcar asistencia de los últimos 7 días",
      };
    }
    return {
      valid: false,
      error: "La fecha está fuera del año escolar activo",
    };
  }

  return { valid: true };
}

// ─── Edit Access Validation ─────────────────────────────────

export interface EditAccessResult {
  allowed: boolean;
  requiresEditReason: boolean;
  error?: string;
}

/**
 * Valida si el actor puede editar un registro de asistencia.
 *
 * - PROFESOR: solo puede editar registros del día de hoy
 * - ADMIN/COORD/SUPER_ADMIN: puede editar cualquier fecha,
 *   pero requiere editReason para fechas pasadas
 */
export function validateEditAccess(
  role: Role,
  recordDate: Date,
  today: Date,
): EditAccessResult {
  const normalizedRecord = normalizeDate(recordDate);
  const normalizedToday = normalizeDate(today);

  if (role === "PROFESOR") {
    const minDate = new Date(normalizedToday);
    minDate.setDate(minDate.getDate() - 6);
    if (normalizedRecord.getTime() < normalizeDate(minDate).getTime()) {
      return {
        allowed: false,
        requiresEditReason: false,
        error: "Solo puedes editar registros de los últimos 7 días",
      };
    }
    if (normalizedRecord.getTime() > normalizeDate(normalizedToday).getTime()) {
      return {
        allowed: false,
        requiresEditReason: false,
        error: "No puedes editar registros futuros",
      };
    }
    if (!isSameDay(normalizedRecord, normalizedToday)) {
      return { allowed: true, requiresEditReason: true };
    }
    return { allowed: true, requiresEditReason: false };
  }

  // ADMIN / COORD / SUPER_ADMIN
  if (!isSameDay(normalizedRecord, normalizedToday)) {
    return { allowed: true, requiresEditReason: true };
  }

  return { allowed: true, requiresEditReason: false };
}
