// features/reportes/utils/date-validation.ts
// Validación de rangos de fecha para reportes.

/**
 * Valida que un rango de fechas no exceda el máximo de días permitido.
 *
 * @param dateFrom - Fecha inicial en formato YYYY-MM-DD
 * @param dateTo - Fecha final en formato YYYY-MM-DD
 * @param maxDays - Máximo de días permitidos en el rango
 * @returns string con mensaje de error, o null si es válido
 */
export function validateDateRange(
  dateFrom: string,
  dateTo: string,
  maxDays: number,
): string | null {
  const from = new Date(dateFrom + "T00:00:00");
  const to = new Date(dateTo + "T00:00:00");

  if (isNaN(from.getTime()) || isNaN(to.getTime())) {
    return "Fechas inválidas";
  }

  if (from > to) {
    return "La fecha inicial no puede ser mayor a la fecha final";
  }

  const diffMs = to.getTime() - from.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays > maxDays) {
    return `El rango de fechas no puede exceder ${maxDays} días`;
  }

  return null;
}

/**
 * Devuelve el primer día del mes actual en formato YYYY-MM-DD.
 * Usado como valor por defecto para dateFrom en reportes de asistencia.
 */
export function getDefaultDateFrom(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

/**
 * Devuelve la fecha actual en formato YYYY-MM-DD (hora local).
 * Usado como valor por defecto para dateTo.
 */
export function getDefaultDateTo(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Devuelve la fecha de hace 7 días en formato YYYY-MM-DD (hora local).
 * Usado como valor por defecto para dateFrom en el reporte de auditoría.
 */
export function getDefaultAuditDateFrom(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
