// features/reportes/components/attendance-report-view.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import { can } from "@/lib/permissions";
import type { Role } from "@prisma/client";
import { exportToCsv } from "@/features/reportes/utils/export-csv";
import {
  getDefaultDateFrom,
  getDefaultDateTo,
  validateDateRange,
} from "@/features/reportes/utils/date-validation";
import { buildFilterParams } from "@/features/reportes/utils/filter-helpers";
import { useScrollToTableOnPageChange } from "@/features/reportes/utils/use-scroll-to-table";
import { getAttendanceReportAction } from "@/features/reportes/actions/get-attendance-report";
import { exportAttendanceCsvAction } from "@/features/reportes/actions/export-attendance-csv";
import { KpiCardGrid } from "@/features/reportes/components/report-kpi-card";
import ReportFiltersBar from "@/features/reportes/components/report-filters-bar";
import Pagination from "@/components/ui/pagination";
import EmptyState from "@/components/ui/empty-state";
import { feedback } from "@/lib/helpers/feedback-toast";
import { ReportLoadingOverlay } from "@/features/reportes/components/report-loading-overlay";
import type {
  AttendanceReportData,
} from "@/features/reportes/actions/get-attendance-report";
import type { FilterOption } from "@/components/forms/filter-select";
import type { FilterDraftState } from "@/features/reportes/types";

// ─── Status options ─────────────────────────────────────────────

const STATUS_OPTIONS: FilterOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "PRESENT", label: "Presente" },
  { value: "ABSENT", label: "Ausente" },
  { value: "LATE", label: "Retardo" },
  { value: "JUSTIFIED", label: "Justificado" },
  { value: "UNAUTHORIZED", label: "No autorizada" },
];

// ─── Props ──────────────────────────────────────────────────────

interface AttendanceReportViewProps {
  filters: {
    dateFrom?: string;
    dateTo?: string;
    groupId?: string;
    subjectId?: string;
    status?: string;
    institutionId?: string;
    page: number;
    pageSize: number;
  };
  userRole: Role;
  initialFilterOptions: {
    groups: FilterOption[];
    subjects: FilterOption[];
    institutions: FilterOption[];
  };
}

// ─── Component ──────────────────────────────────────────────────

/**
 * View cliente del reporte de asistencia.
 *
 * Responsabilidades:
 * - Renderiza KPI cards con totales y porcentajes
 * - Renderiza barra de filtros (grupo, materia, fecha, estado)
 * - Renderiza tabla paginada con los registros
 * - Botón de export CSV (gated por permiso reportes.export)
 * - Los filtros se acumulan en draft y se aplican solo con "Aplicar filtros"
 */
export default function AttendanceReportView({
  filters: initialFilters,
  userRole,
  initialFilterOptions,
}: AttendanceReportViewProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [data, setData] = useState<AttendanceReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groupOptions] = useState<FilterOption[]>(initialFilterOptions.groups);
  const [subjectOptions] = useState<FilterOption[]>(initialFilterOptions.subjects);
  const [institutionOptions] = useState<FilterOption[]>(initialFilterOptions.institutions);

  // ─── Funciones de carga (declaradas antes de useEffect) ──
  async function loadReport() {
    setLoading(true);
    setError(null);

    const result = await getAttendanceReportAction({
      dateFrom: initialFilters.dateFrom,
      dateTo: initialFilters.dateTo,
      groupId: initialFilters.groupId,
      subjectId: initialFilters.subjectId,
      status: initialFilters.status,
      institutionId: initialFilters.institutionId,
      page: initialFilters.page,
      pageSize: initialFilters.pageSize,
    });

    if (!result.success) {
      setError(result.error);
      setLoading(false);
      return;
    }

    setData(result.data);
    setLoading(false);
  }

  // ─── Cargar datos del reporte ─────────────────────────
  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    initialFilters.dateFrom,
    initialFilters.dateTo,
    initialFilters.groupId,
    initialFilters.subjectId,
    initialFilters.status,
    initialFilters.institutionId,
    initialFilters.page,
  ]);

  // ─── handleApply: validar y aplicar filtros ────────────
  const handleApply = useCallback(
    (draft: FilterDraftState) => {
      const dateFrom = draft.dateFrom ?? getDefaultDateFrom();
      const dateTo = draft.dateTo ?? getDefaultDateTo();

      const validationError = validateDateRange(dateFrom, dateTo, 31);
      if (validationError) {
        feedback.error(validationError);
        return;
      }

      const params = buildFilterParams(draft);
      params.delete("page"); // reset page on filter change
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname],
  );

  // ─── handleClear: resetear a defaults ─────────────────
  const handleClear = useCallback(() => {
    const params = buildFilterParams({
      dateFrom: getDefaultDateFrom(),
      dateTo: getDefaultDateTo(),
    });
    router.push(`${pathname}?${params.toString()}`);
  }, [router, pathname]);

  // ─── Committed filters as FilterDraftState ─────────────
  const committedFilters: FilterDraftState = {
    dateFrom: initialFilters.dateFrom,
    dateTo: initialFilters.dateTo,
    groupId: initialFilters.groupId,
    subjectId: initialFilters.subjectId,
    status: initialFilters.status,
    institutionId: initialFilters.institutionId,
  };

  // ─── Export CSV ────────────────────────────────────────
  async function handleExport() {
    if (!can(userRole, "reportes.export")) {
      feedback.error("No tienes permiso para exportar reportes");
      return;
    }

    feedback.loading("Generando exportación...");

    const result = await exportAttendanceCsvAction({
      dateFrom: initialFilters.dateFrom,
      dateTo: initialFilters.dateTo,
      groupId: initialFilters.groupId,
      subjectId: initialFilters.subjectId,
      status: initialFilters.status,
      institutionId: initialFilters.institutionId,
    });

    if (!result.success) {
      feedback.dismiss();
      feedback.error(result.error);
      return;
    }

    if (result.data.csvRows.length === 0) {
      feedback.dismiss();
      feedback.warning("No hay datos para exportar con los filtros actuales");
      return;
    }

    exportToCsv(
      result.data.csvRows,
      [
        { key: "Fecha", label: "Fecha" },
        { key: "Estudiante", label: "Estudiante" },
        { key: "Documento", label: "Documento" },
        { key: "Grupo", label: "Grupo" },
        { key: "Materia", label: "Materia" },
        { key: "Estado", label: "Estado" },
        { key: "Observaciones", label: "Observaciones" },
      ],
      `reporte-asistencia-${initialFilters.dateFrom ?? "inicio"}-${initialFilters.dateTo ?? "hoy"}.csv`,
    );

    feedback.dismiss();
    feedback.success("Exportación completada");
  }

  useScrollToTableOnPageChange(initialFilters.page);

  // ─── Estados ──────────────────────────────────────────
  if (error) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Error al cargar reporte"
        description={error}
      />
    );
  }

  if (loading && !data) {
    return <LoadingSkeleton />;
  }

  const kpis = data?.kpis ?? [];
  const rows = data?.rows ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const currentPage = data?.page ?? 1;
  const pageSize = data?.pageSize ?? 20;

  const canExport = can(userRole, "reportes.export");

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-0">
      {/* KPIs */}
      <KpiCardGrid items={kpis} />

      {/* Filtros */}
      <fieldset disabled={loading} className="border-0 p-0 m-0 min-w-0">
        <ReportFiltersBar
          initialFilters={committedFilters}
          onApply={handleApply}
          onClear={handleClear}
          institutionOptions={institutionOptions.length > 0 ? institutionOptions : undefined}
          groupOptions={groupOptions}
          subjectOptions={subjectOptions}
          statusOptions={STATUS_OPTIONS}
          showDateRange={true}
          exportButton={
            canExport ? (
              <button
                type="button"
                onClick={handleExport}
                disabled={loading}
                className="notion-btn h-9 px-4 text-sm"
                aria-label="Exportar a CSV"
              >
                Exportar CSV
              </button>
            ) : undefined
          }
        />
      </fieldset>

      {/* Tabla */}
      <ReportLoadingOverlay loading={loading}>
        {rows.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Sin datos de asistencia"
            description="No se encontraron registros para los filtros seleccionados."
          />
        ) : (
          <>
            <div id="report-table" className="overflow-x-auto rounded-lg border border-border-default">
              <table className="notion-table min-w-full">
                <thead>
                  <tr>
                    <th scope="col" className="text-left whitespace-nowrap">Fecha</th>
                    <th scope="col" className="text-left whitespace-nowrap">Estudiante</th>
                    <th scope="col" className="text-left whitespace-nowrap">Documento</th>
                    <th scope="col" className="text-left whitespace-nowrap">Grupo</th>
                    <th scope="col" className="text-left whitespace-nowrap">Materia</th>
                    <th scope="col" className="text-left whitespace-nowrap">Estado</th>
                    <th scope="col" className="text-left">Observaciones</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr key={idx}>
                      <td className="whitespace-nowrap">
                        {formatDate(row.date)}
                      </td>
                      <td className="font-medium whitespace-nowrap">{row.studentName}</td>
                      <td className="text-text-secondary whitespace-nowrap">{row.document}</td>
                      <td className="whitespace-nowrap">{row.groupName}</td>
                      <td className="whitespace-nowrap">{row.subjectName}</td>
                      <td className="whitespace-nowrap">
                        <StatusBadge status={row.status as string} />
                      </td>
                      <td className="max-w-xs truncate text-text-secondary">
                        {row.observations ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalCount}
              itemsPerPage={pageSize}
              itemName="registro"
            />
          </>
        )}
      </ReportLoadingOverlay>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PRESENT: "bg-green-50 text-green-700 border-green-200",
    ABSENT: "bg-red-50 text-red-700 border-red-200",
    LATE: "bg-amber-50 text-amber-700 border-amber-200",
    JUSTIFIED: "bg-blue-50 text-blue-700 border-blue-200",
    UNAUTHORIZED: "bg-gray-50 text-gray-700 border-gray-200",
  };

  const labels: Record<string, string> = {
    PRESENT: "Presente",
    ABSENT: "Ausente",
    LATE: "Retardo",
    JUSTIFIED: "Justificado",
    UNAUTHORIZED: "No autorizada",
  };

  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] ?? "bg-gray-50 text-gray-700 border-gray-200"
      }`}
    >
      {labels[status] ?? status}
    </span>
  );
}

function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="h-10 rounded-lg bg-bg-subtle animate-pulse"
        />
      ))}
    </div>
  );
}
