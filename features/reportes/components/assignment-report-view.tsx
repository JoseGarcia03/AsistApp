// features/reportes/components/assignment-report-view.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { can } from "@/lib/permissions";
import type { Role } from "@prisma/client";
import { exportToCsv } from "@/features/reportes/utils/export-csv";
import { useScrollToTableOnPageChange } from "@/features/reportes/utils/use-scroll-to-table";
import { getAssignmentReportAction } from "@/features/reportes/actions/get-assignment-report";
import { exportAssignmentCsvAction } from "@/features/reportes/actions/export-assignment-csv";
import { KpiCardGrid } from "@/features/reportes/components/report-kpi-card";
import ReportFiltersBar from "@/features/reportes/components/report-filters-bar";
import Pagination from "@/components/ui/pagination";
import EmptyState from "@/components/ui/empty-state";
import { feedback } from "@/lib/helpers/feedback-toast";
import { ReportLoadingOverlay } from "@/features/reportes/components/report-loading-overlay";
import type {
  AssignmentReportData,
} from "@/features/reportes/actions/get-assignment-report";
import type { FilterOption } from "@/components/forms/filter-select";

// ─── Status options ─────────────────────────────────────────────

const STATUS_OPTIONS: FilterOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "ACTIVE", label: "Activa" },
  { value: "ENDED", label: "Finalizada" },
];

// ─── Props ──────────────────────────────────────────────────────

interface AssignmentReportViewProps {
  filters: {
    groupId?: string;
    subjectId?: string;
    status?: string;
    includeSubstitutes: string;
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
 * View cliente del reporte de asignaciones y suplencias.
 *
 * Responsabilidades:
 * - KPI cards: total asignaciones activas, suplencias vigentes, docentes, grupos
 * - Barra de filtros: grupo, materia, estado, checkbox incluir suplencias
 * - Tabla paginada con columnas: Docente, Grupo, Materia, Tipo, Inicio/Fin Suplencia, Estado
 * - Botón de export CSV (gated por permiso reportes.export)
 */
export default function AssignmentReportView({
  filters: initialFilters,
  userRole,
  initialFilterOptions,
}: AssignmentReportViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<AssignmentReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groupOptions] = useState<FilterOption[]>(initialFilterOptions.groups);
  const [subjectOptions] = useState<FilterOption[]>(initialFilterOptions.subjects);
  const [institutionOptions] = useState<FilterOption[]>(initialFilterOptions.institutions);
  const isTransitioning = useRef(false);

  // Reset transition lock when filters change (navigation completed)
  useEffect(() => {
    isTransitioning.current = false;
  }, [initialFilters]);

  // ─── Funciones de carga ────────────────────────────────
  async function loadReport() {
    setLoading(true);
    setError(null);

    const result = await getAssignmentReportAction({
      groupId: initialFilters.groupId,
      subjectId: initialFilters.subjectId,
      status: initialFilters.status,
      includeSubstitutes: initialFilters.includeSubstitutes,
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
    initialFilters.groupId,
    initialFilters.subjectId,
    initialFilters.status,
    initialFilters.includeSubstitutes,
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
      // Resetear página al cambiar filtros
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams],
  );

  const handleIncludeSubstitutesChange = useCallback(
    (checked: boolean) => {
      if (isTransitioning.current) return;
      isTransitioning.current = true;

      const params = new URLSearchParams(searchParams.toString());
      if (checked) {
        params.delete("includeSubstitutes");
      } else {
        params.set("includeSubstitutes", "false");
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

    const result = await exportAssignmentCsvAction({
      groupId: initialFilters.groupId,
      subjectId: initialFilters.subjectId,
      status: initialFilters.status,
      includeSubstitutes: initialFilters.includeSubstitutes,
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
        { key: "Docente", label: "Docente" },
        { key: "Grupo", label: "Grupo" },
        { key: "Materia", label: "Materia" },
        { key: "Tipo", label: "Tipo" },
        { key: "Inicio Suplencia", label: "Inicio Suplencia" },
        { key: "Fin Suplencia", label: "Fin Suplencia" },
        { key: "Estado", label: "Estado" },
      ],
      `reporte-asignaciones.csv`,
    );

    feedback.dismiss();
    feedback.success("Exportación completada");
  }

  useScrollToTableOnPageChange(initialFilters.page);

  // ─── Estados ──────────────────────────────────────────
  if (error) {
    return (
      <EmptyState
        icon={GraduationCap}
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
  const includeSubsChecked = initialFilters.includeSubstitutes !== "false";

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
        subjectOptions={subjectOptions}
        subjectValue={initialFilters.subjectId ?? ""}
        onSubjectChange={(v) => updateFilter("subjectId", v)}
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
        {/* Checkbox: incluir suplencias */}
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <span className="text-xs font-medium text-text-secondary">
            Suplencias
          </span>
          <label className={`notion-input h-9 px-3 flex items-center gap-2 select-none text-sm ${loading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={includeSubsChecked}
              disabled={loading}
              onChange={(e) =>
                handleIncludeSubstitutesChange(e.target.checked)
              }
              className="h-4 w-4 rounded border-border-default accent-[#37352F]"
            />
            <span className="text-text-default">Incluir suplencias</span>
          </label>
        </div>
      </ReportFiltersBar>
      </fieldset>

      {/* Tabla */}
      <ReportLoadingOverlay loading={loading}>
        {rows.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="Sin datos de asignaciones"
            description="No se encontraron asignaciones para los filtros seleccionados."
          />
        ) : (
          <>
            <div id="report-table" className="overflow-x-auto rounded-lg border border-border-default">
              <table className="notion-table min-w-full">
                <thead>
                  <tr>
                    <th scope="col" className="text-left whitespace-nowrap">Docente</th>
                    <th scope="col" className="text-left whitespace-nowrap">Grupo</th>
                    <th scope="col" className="text-left whitespace-nowrap">Materia</th>
                    <th scope="col" className="text-left whitespace-nowrap">Tipo</th>
                    <th scope="col" className="text-left whitespace-nowrap">Inicio Suplencia</th>
                    <th scope="col" className="text-left whitespace-nowrap">Fin Suplencia</th>
                    <th scope="col" className="text-left whitespace-nowrap">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr key={idx}>
                      <td className="font-medium whitespace-nowrap">{row.teacherName}</td>
                      <td className="whitespace-nowrap">{row.groupName}</td>
                      <td className="whitespace-nowrap">{row.subjectName}</td>
                      <td className="whitespace-nowrap">
                        <TypeBadge type={row.type} />
                      </td>
                      <td className="whitespace-nowrap text-text-secondary">
                        {row.substituteFrom ? formatDate(row.substituteFrom) : "—"}
                      </td>
                      <td className="whitespace-nowrap text-text-secondary">
                        {row.substituteTo ? formatDate(row.substituteTo) : "—"}
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusBadge status={row.status} />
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

function TypeBadge({ type }: { type: string }) {
  if (type === "Suplente") {
    return (
      <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
        Suplente
      </span>
    );
  }
  return (
    <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
      Regular
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "ACTIVE") {
    return (
      <span className="inline-block rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
        Activa
      </span>
    );
  }
  return (
    <span className="inline-block rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-700">
      Finalizada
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
