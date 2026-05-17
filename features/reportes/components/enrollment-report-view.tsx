// features/reportes/components/enrollment-report-view.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { UserCheck } from "lucide-react";
import { can } from "@/lib/permissions";
import type { Role } from "@prisma/client";
import { exportToCsv } from "@/features/reportes/utils/export-csv";
import { useScrollToTableOnPageChange } from "@/features/reportes/utils/use-scroll-to-table";
import { getEnrollmentReportAction } from "@/features/reportes/actions/get-enrollment-report";
import { exportEnrollmentCsvAction } from "@/features/reportes/actions/export-enrollment-csv";
import { KpiCardGrid } from "@/features/reportes/components/report-kpi-card";
import ReportFiltersBar from "@/features/reportes/components/report-filters-bar";
import Pagination from "@/components/ui/pagination";
import EmptyState from "@/components/ui/empty-state";
import { feedback } from "@/lib/helpers/feedback-toast";
import { ReportLoadingOverlay } from "@/features/reportes/components/report-loading-overlay";
import type {
  EnrollmentReportData,
} from "@/features/reportes/actions/get-enrollment-report";
import FilterSelect from "@/components/forms/filter-select";
import type { FilterOption } from "@/components/forms/filter-select";

// ─── Status options ─────────────────────────────────────────────

const STATUS_OPTIONS: FilterOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "ACTIVE", label: "Activa" },
  { value: "WITHDRAWN", label: "Retirada" },
  { value: "TRANSFERRED", label: "Transferida" },
  { value: "PROMOTED", label: "Promovida" },
  { value: "REPEATED", label: "Repitente" },
  { value: "GRADUATED", label: "Graduado" },
];

// ─── Props ──────────────────────────────────────────────────────

interface EnrollmentReportViewProps {
  filters: {
    schoolYearId?: string;
    groupId?: string;
    status?: string;
    institutionId?: string;
    page: number;
    pageSize: number;
  };
  userRole: Role;
  initialFilterOptions: {
    groups: FilterOption[];
    schoolYears: FilterOption[];
    institutions: FilterOption[];
  };
}

// ─── Component ──────────────────────────────────────────────────

/**
 * View cliente del reporte de matrículas.
 *
 * Responsabilidades:
 * - Renderiza KPI cards con totales y porcentajes por estado
 * - Renderiza barra de filtros (año escolar, grupo, estado)
 * - Renderiza tabla paginada con los registros
 * - Botón de export CSV (gated por permiso reportes.export)
 * - Sincroniza filtros con URL searchParams
 */
export default function EnrollmentReportView({
  filters: initialFilters,
  userRole,
  initialFilterOptions,
}: EnrollmentReportViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<EnrollmentReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groupOptions] = useState<FilterOption[]>(initialFilterOptions.groups);
  const [schoolYearOptions] = useState<FilterOption[]>(initialFilterOptions.schoolYears);
  const [institutionOptions] = useState<FilterOption[]>(initialFilterOptions.institutions);
  const isTransitioning = useRef(false);

  // Reset transition lock when filters change (navigation completed)
  useEffect(() => {
    isTransitioning.current = false;
  }, [initialFilters]);

  // ─── Funciones de carga (declaradas antes de useEffect) ──
  async function loadReport() {
    setLoading(true);
    setError(null);

    const result = await getEnrollmentReportAction({
      schoolYearId: initialFilters.schoolYearId,
      groupId: initialFilters.groupId,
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
    initialFilters.schoolYearId,
    initialFilters.groupId,
    initialFilters.status,
    initialFilters.institutionId,
    initialFilters.page,
  ]);

  // ─── Handlers de filtros ──────────────────────────────
  const updateFilter = useCallback(
    (key: string, value: string) => {
      if (isTransitioning.current) return;
      isTransitioning.current = true;

      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams],
  );

  // ─── Export CSV ────────────────────────────────────────
  async function handleExport() {
    if (!can(userRole, "reportes.export")) {
      feedback.error("No tienes permiso para exportar reportes");
      return;
    }

    feedback.loading("Generando exportación...");

    const result = await exportEnrollmentCsvAction({
      schoolYearId: initialFilters.schoolYearId,
      groupId: initialFilters.groupId,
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
        { key: "Estudiante", label: "Estudiante" },
        { key: "Documento", label: "Documento" },
        { key: "Grupo", label: "Grupo" },
        { key: "Año Escolar", label: "Año Escolar" },
        { key: "Estado", label: "Estado" },
        { key: "Fecha Matrícula", label: "Fecha Matrícula" },
        { key: "Última Actualización", label: "Última Actualización" },
      ],
      `reporte-matriculas-${initialFilters.schoolYearId ?? "activo"}.csv`,
    );

    feedback.dismiss();
    feedback.success("Exportación completada");
  }

  useScrollToTableOnPageChange(initialFilters.page);

  // ─── Estados ──────────────────────────────────────────
  if (error) {
    return (
      <EmptyState
        icon={UserCheck}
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
        showDateRange={false}
        institutionOptions={institutionOptions.length > 0 ? institutionOptions : undefined}
        institutionValue={initialFilters.institutionId ?? ""}
        onInstitutionChange={(v) => updateFilter("institutionId", v)}
        groupOptions={groupOptions}
        groupValue={initialFilters.groupId ?? ""}
        onGroupChange={(v) => updateFilter("groupId", v)}
        statusOptions={STATUS_OPTIONS}
        statusValue={initialFilters.status ?? "all"}
        onStatusChange={(v) => updateFilter("status", v)}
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
      >
        {/* Filtro de año escolar */}
        {schoolYearOptions.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-text-secondary">
              Año Escolar
            </label>
            <FilterSelect
              value={initialFilters.schoolYearId ?? "all"}
              onChange={(v) => updateFilter("schoolYearId", v === "all" ? "" : v)}
              options={[
                { value: "all", label: "Año activo" },
                ...schoolYearOptions,
              ]}
              placeholder="Año activo"
              ariaLabel="Filtrar por año escolar"
            />
          </div>
        )}
      </ReportFiltersBar>
      </fieldset>

      {/* Tabla */}
      <ReportLoadingOverlay loading={loading}>
        {rows.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="Sin datos de matrículas"
            description="No se encontraron matrículas para los filtros seleccionados."
          />
        ) : (
          <>
            <div id="report-table" className="overflow-x-auto rounded-lg border border-border-default">
              <table className="notion-table min-w-full">
                <thead>
                  <tr>
                    <th scope="col" className="text-left whitespace-nowrap">Estudiante</th>
                    <th scope="col" className="text-left whitespace-nowrap">Documento</th>
                    <th scope="col" className="text-left whitespace-nowrap">Grupo</th>
                    <th scope="col" className="text-left whitespace-nowrap">Año Escolar</th>
                    <th scope="col" className="text-left whitespace-nowrap">Estado</th>
                    <th scope="col" className="text-left whitespace-nowrap">Fecha Matrícula</th>
                    <th scope="col" className="text-left whitespace-nowrap">Última Actualización</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr key={idx}>
                      <td className="font-medium whitespace-nowrap">{row.studentName}</td>
                      <td className="text-text-secondary whitespace-nowrap">{row.document}</td>
                      <td className="whitespace-nowrap">{row.groupName}</td>
                      <td className="whitespace-nowrap">{row.schoolYearName}</td>
                      <td className="whitespace-nowrap">
                        <EnrollmentStatusBadge status={row.status as string} />
                      </td>
                      <td className="whitespace-nowrap text-text-secondary">
                        {formatDate(row.enrollmentDate)}
                      </td>
                      <td className="whitespace-nowrap text-text-secondary">
                        {formatDate(row.lastUpdate)}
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
              itemName="matrícula"
            />
          </>
        )}
      </ReportLoadingOverlay>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────

function EnrollmentStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ACTIVE: "bg-green-50 text-green-700 border-green-200",
    WITHDRAWN: "bg-red-50 text-red-700 border-red-200",
    TRANSFERRED: "bg-amber-50 text-amber-700 border-amber-200",
    PROMOTED: "bg-blue-50 text-blue-700 border-blue-200",
    REPEATED: "bg-orange-50 text-orange-700 border-orange-200",
    GRADUATED: "bg-purple-50 text-purple-700 border-purple-200",
  };

  const labels: Record<string, string> = {
    ACTIVE: "Activa",
    WITHDRAWN: "Retirada",
    TRANSFERRED: "Transferida",
    PROMOTED: "Promovida",
    REPEATED: "Repitente",
    GRADUATED: "Graduado",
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
