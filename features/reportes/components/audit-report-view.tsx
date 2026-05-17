// features/reportes/components/audit-report-view.tsx
"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ShieldAlert, ChevronDown, ChevronRight } from "lucide-react";
import { can } from "@/lib/permissions";
import type { Role } from "@prisma/client";
import { exportToCsv } from "@/features/reportes/utils/export-csv";
import { getDefaultAuditDateFrom, getDefaultDateTo } from "@/features/reportes/utils/date-validation";
import { useScrollToTableOnPageChange } from "@/features/reportes/utils/use-scroll-to-table";
import { getAuditReportAction } from "@/features/reportes/actions/get-audit-report";
import { exportAuditCsvAction } from "@/features/reportes/actions/export-audit-csv";
import { KpiCardGrid } from "@/features/reportes/components/report-kpi-card";
import ReportFiltersBar from "@/features/reportes/components/report-filters-bar";
import Pagination from "@/components/ui/pagination";
import EmptyState from "@/components/ui/empty-state";
import { feedback } from "@/lib/helpers/feedback-toast";
import { ReportLoadingOverlay } from "@/features/reportes/components/report-loading-overlay";
import type {
  AuditReportData,
} from "@/features/reportes/actions/get-audit-report";
import FilterSelect from "@/components/forms/filter-select";
import type { FilterOption } from "@/components/forms/filter-select";

// ─── Status options ─────────────────────────────────────────────

const ACTION_OPTIONS: FilterOption[] = [
  { value: "all", label: "Todas las acciones" },
  { value: "CREATE", label: "Creación" },
  { value: "UPDATE", label: "Edición" },
  { value: "DELETE", label: "Eliminación" },
];

const MODEL_OPTIONS: FilterOption[] = [
  { value: "all", label: "Todos los modelos" },
  { value: "Assignment", label: "Asignación" },
  { value: "Attendance", label: "Asistencia" },
  { value: "Enrollment", label: "Matrícula" },
  { value: "Group", label: "Grupo" },
  { value: "Subject", label: "Materia" },
  { value: "SchoolYear", label: "Año Escolar" },
  { value: "User", label: "Usuario" },
];

// ─── Props ──────────────────────────────────────────────────────

interface AuditReportViewProps {
  filters: {
    userId?: string;
    model?: string;
    action?: string;
    dateFrom?: string;
    dateTo?: string;
    institutionId?: string;
    page: number;
    pageSize: number;
  };
  userRole: Role;
  initialFilterOptions: {
    institutions: FilterOption[];
  };
}

// ─── Component ──────────────────────────────────────────────────

/**
 * View cliente del reporte de auditoría.
 *
 * Responsabilidades:
 * - KPI cards: total, creaciones, ediciones, eliminaciones, usuarios, modelos
 * - Barra de filtros: modelo, acción, rango de fechas (obligatorio, default 7 días)
 * - Tabla paginada con diff expandible de cambios
 * - Botón de export CSV (gated por permiso reportes.export)
 * - Mensaje informativo del rango activo de fechas
 */
export default function AuditReportView({
  filters: initialFilters,
  userRole,
  initialFilterOptions,
}: AuditReportViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<AuditReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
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

    const result = await getAuditReportAction({
      userId: initialFilters.userId,
      model: initialFilters.model,
      action: initialFilters.action,
      dateFrom: initialFilters.dateFrom,
      dateTo: initialFilters.dateTo,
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
    initialFilters.userId,
    initialFilters.model,
    initialFilters.action,
    initialFilters.dateFrom,
    initialFilters.dateTo,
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

  // ─── Expandir/colapsar cambios ────────────────────────
  const toggleRow = useCallback((idx: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  }, []);

  // ─── Export CSV ────────────────────────────────────────
  async function handleExport() {
    if (!can(userRole, "reportes.export")) {
      feedback.error("No tienes permiso para exportar reportes");
      return;
    }

    feedback.loading("Generando exportación...");

    const result = await exportAuditCsvAction({
      userId: initialFilters.userId,
      model: initialFilters.model,
      action: initialFilters.action,
      dateFrom: initialFilters.dateFrom,
      dateTo: initialFilters.dateTo,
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
        { key: "Usuario", label: "Usuario" },
        { key: "Modelo", label: "Modelo" },
        { key: "Acción", label: "Acción" },
        { key: "ID Registro", label: "ID Registro" },
        { key: "Cambios", label: "Cambios" },
        { key: "Institución", label: "Institución" },
      ],
      `reporte-auditoria.csv`,
    );

    feedback.dismiss();
    feedback.success("Exportación completada");
  }

  useScrollToTableOnPageChange(initialFilters.page);

  // ─── Estados ──────────────────────────────────────────
  if (error) {
    return (
      <EmptyState
        icon={ShieldAlert}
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
        dateFrom={initialFilters.dateFrom ?? getDefaultAuditDateFrom()}
        dateTo={initialFilters.dateTo ?? getDefaultDateTo()}
        onDateFromChange={(v) => updateFilter("dateFrom", v)}
        onDateToChange={(v) => updateFilter("dateTo", v)}
        institutionOptions={institutionOptions.length > 0 ? institutionOptions : undefined}
        institutionValue={initialFilters.institutionId ?? ""}
        onInstitutionChange={(v) => updateFilter("institutionId", v)}
        statusOptions={ACTION_OPTIONS}
        statusValue={initialFilters.action ?? "all"}
        onStatusChange={(v) => updateFilter("action", v)}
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
        {/* Filtro de modelo */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-text-secondary">
            Modelo
          </label>
          <FilterSelect
            value={initialFilters.model ?? "all"}
            onChange={(v) => updateFilter("model", v)}
            options={MODEL_OPTIONS}
            placeholder="Todos los modelos"
            ariaLabel="Filtrar por modelo"
          />
        </div>
      </ReportFiltersBar>
      </fieldset>

      {/* Mensaje informativo del rango activo */}
      <p className="text-xs text-text-secondary">
        Mostrando registros desde{" "}
        <strong>
          {initialFilters.dateFrom
            ? formatDisplayDate(initialFilters.dateFrom)
            : "hace 7 días"}
        </strong>{" "}
        hasta{" "}
        <strong>
          {initialFilters.dateTo
            ? formatDisplayDate(initialFilters.dateTo)
            : "hoy"}
        </strong>
        . Rango máximo: 30 días.
      </p>

      {/* Tabla */}
      <ReportLoadingOverlay loading={loading}>
        {rows.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Sin registros de auditoría"
            description="No se encontraron cambios para los filtros seleccionados en este período."
          />
        ) : (
          <>
            <div id="report-table" className="overflow-x-auto rounded-lg border border-border-default">
              <table className="notion-table min-w-full">
                <thead>
                  <tr>
                    <th scope="col" className="w-8" />
                    <th scope="col" className="text-left whitespace-nowrap">Fecha</th>
                    <th scope="col" className="text-left whitespace-nowrap">Usuario</th>
                    <th scope="col" className="text-left whitespace-nowrap">Modelo</th>
                    <th scope="col" className="text-left whitespace-nowrap">Acción</th>
                    <th scope="col" className="text-left whitespace-nowrap">ID Registro</th>
                    <th scope="col" className="text-left whitespace-nowrap">Institución</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <Fragment key={idx}>
                      <tr className="group">
                        <td className="text-center">
                          {row.changes && row.changes !== "null" &&
                           row.changes !== "undefined" ? (
                            <button
                              type="button"
                              onClick={() => toggleRow(idx)}
                              className="text-text-secondary hover:text-text-default"
                              aria-label={
                                expandedRows.has(idx)
                                  ? "Colapsar cambios"
                                  : "Expandir cambios"
                              }
                            >
                              {expandedRows.has(idx) ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                            </button>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap text-text-secondary">
                          {formatDateTime(row.date)}
                        </td>
                        <td className="font-medium whitespace-nowrap">{row.userName ?? "Sistema"}</td>
                        <td className="whitespace-nowrap">{row.model}</td>
                        <td className="whitespace-nowrap">
                          <ActionBadge action={row.action} />
                        </td>
                        <td className="font-mono text-xs text-text-secondary whitespace-nowrap">
                          {shortId(row.recordId)}
                        </td>
                        <td className="text-text-secondary whitespace-nowrap">
                          {row.institutionName ?? "—"}
                        </td>
                      </tr>
                      {expandedRows.has(idx) && row.changes && (
                        <tr>
                          <td colSpan={7} className="bg-bg-subtle p-0">
                            <ChangesDiffCard
                              changes={row.changes}
                              onClose={() => toggleRow(idx)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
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

function ActionBadge({ action }: { action: string }) {
  const styles: Record<string, string> = {
    CREATE: "bg-green-50 text-green-700 border-green-200",
    UPDATE: "bg-amber-50 text-amber-700 border-amber-200",
    DELETE: "bg-red-50 text-red-700 border-red-200",
  };

  const labels: Record<string, string> = {
    CREATE: "Creación",
    UPDATE: "Edición",
    DELETE: "Eliminación",
  };

  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[action] ?? "bg-gray-50 text-gray-700 border-gray-200"
      }`}
    >
      {labels[action] ?? action}
    </span>
  );
}

function ChangesDiffCard({
  changes,
  onClose,
}: {
  changes: string;
  onClose: () => void;
}) {
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = JSON.parse(changes);
  } catch {
    // Si no se puede parsear, mostrar raw
  }

  return (
    <div className="p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-text-default">
          Cambios detectados
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-text-secondary hover:text-text-default"
        >
          Cerrar
        </button>
      </div>

      {parsed && (parsed.before || parsed.after) ? (
        <div className="space-y-2 text-xs">
          {(() => {
            const before = (parsed.before as Record<string, unknown>) ?? {};
            const after = (parsed.after as Record<string, unknown>) ?? {};
            const allFields = Array.from(
              new Set([...Object.keys(before), ...Object.keys(after)]),
            );

            return (
              <div className="grid grid-cols-[1fr_1fr_1fr] gap-2">
                <div className="font-medium text-text-secondary">Campo</div>
                <div className="font-medium text-text-secondary">Antes</div>
                <div className="font-medium text-text-secondary">Después</div>
                {allFields.map((field) => {
                  const beforeVal = before[field];
                  const afterVal = after[field];
                  const hasChanged =
                    JSON.stringify(beforeVal) !== JSON.stringify(afterVal);

                  return (
                    <Fragment key={field}>
                      <div className="font-medium text-text-default">
                        {field}
                      </div>
                      <div
                        className={
                          hasChanged
                            ? "text-red-600 line-through"
                            : "text-text-secondary"
                        }
                      >
                        {beforeVal !== undefined ? String(beforeVal) : "—"}
                      </div>
                      <div
                        className={
                          hasChanged
                            ? "text-green-600 font-medium"
                            : "text-text-secondary"
                        }
                      >
                        {afterVal !== undefined ? String(afterVal) : "—"}
                      </div>
                    </Fragment>
                  );
                })}
              </div>
            );
          })()}
        </div>
      ) : parsed ? (
        <pre className="text-xs text-text-secondary whitespace-pre-wrap">
          {JSON.stringify(parsed, null, 2)}
        </pre>
      ) : (
        <pre className="text-xs text-text-secondary whitespace-pre-wrap">
          {changes}
        </pre>
      )}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────

function formatDateTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDisplayDate(isoDate: string): string {
  const date = new Date(isoDate + "T00:00:00");
  return date.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function shortId(id: string): string {
  if (id.length <= 12) return id;
  return `${id.substring(0, 8)}...${id.substring(id.length - 4)}`;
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
