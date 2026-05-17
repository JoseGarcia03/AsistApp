// features/reportes/types.ts
// Tipos compartidos para todos los reportes del sistema.

import { AttendanceStatus, EnrollmentStatus } from "@prisma/client";

// ─── Result Types ───────────────────────────────────────────────

/**
 * Resultado estándar para todas las server actions de reportes.
 */
export type ReportResult<T> =
  | { success: true; data: T; totalCount: number }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Página paginada de datos de reporte con KPIs incluidos.
 */
export interface ReportPageResult<T> {
  rows: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  kpis: KpiItem[];
}

// ─── KPI Types ──────────────────────────────────────────────────

/**
 * Item individual de KPI (Key Performance Indicator).
 * Se usa en la grilla de resumen numérico de cada reporte.
 */
export interface KpiItem {
  label: string;
  value: number | string;
  variant?: "default" | "success" | "warning" | "danger";
}

// ─── CSV Types ──────────────────────────────────────────────────

/**
 * Define una columna CSV, con formateo opcional del valor.
 */
export interface CsvColumn<T> {
  key: keyof T;
  label: string;
  format?: (value: T[keyof T]) => string;
}

// ─── Filter Types ───────────────────────────────────────────────

/**
 * Estado local de filtros en draft (antes de aplicar).
 * Todos los campos son opcionales — representan el estado
 * del formulario de filtros antes de confirmar con "Aplicar".
 */
export interface FilterDraftState {
  dateFrom?: string;
  dateTo?: string;
  groupId?: string;
  subjectId?: string;
  status?: string;
  institutionId?: string;
  model?: string;
  action?: string;
  userId?: string;
  schoolYearId?: string;
  includeSubstitutes?: string;
}

/**
 * Parámetros de filtro compartidos para reportes.
 * Se pasan como searchParams en la URL.
 */
export interface ReportFilterParams {
  page?: number;
  pageSize?: number;
  dateFrom?: string;
  dateTo?: string;
  groupId?: string;
  subjectId?: string;
  status?: string;
  schoolYearId?: string;
  includeSubstitutes?: boolean;
  userId?: string;
  model?: string;
  action?: string;
  institutionId?: string; // solo SUPER_ADMIN
}

// ─── Hub KPI Types ──────────────────────────────────────────────

/**
 * KPIs del Dashboard principal del hub de reportes.
 */
export interface HubKpiData {
  totalActiveEnrollments: number;
  totalAttendanceToday: number;
  activeAssignments: number;
  activeSubstitutions: number;
}

// ─── Per-Report Row Types ──────────────────────────────────────

export interface AttendanceReportRow {
  date: Date;
  studentName: string;
  document: string;
  groupName: string;
  subjectName: string;
  status: AttendanceStatus | string;
  observations: string | null;
}

export interface EnrollmentReportRow {
  studentName: string;
  document: string;
  groupName: string;
  schoolYearName: string;
  status: EnrollmentStatus | string;
  enrollmentDate: Date;
  lastUpdate: Date;
}

export interface AssignmentReportRow {
  teacherName: string;
  groupName: string;
  subjectName: string;
  type: "Regular" | "Suplente";
  substituteFrom: Date | null;
  substituteTo: Date | null;
  status: string;
}

export interface AuditReportRow {
  date: Date;
  userName: string | null;
  model: string;
  action: string;
  recordId: string;
  changes: string | null;
  institutionName: string | null;
}
