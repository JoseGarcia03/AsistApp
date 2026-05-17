// features/reportes/components/report-filters-bar.tsx
"use client";

import { type ReactNode, useMemo } from "react";
import FilterSelect, {
  type FilterOption,
} from "@/components/forms/filter-select";
import ReportDatePicker from "@/features/reportes/components/report-date-picker";

interface ReportFiltersBarProps {
  /** Slot para filtros adicionales (checkbox, inputs custom, etc.) */
  children?: ReactNode;

  // Date range
  dateFrom?: string;
  dateTo?: string;
  onDateFromChange?: (value: string) => void;
  onDateToChange?: (value: string) => void;

  // Group filter
  groupOptions?: FilterOption[];
  groupValue?: string;
  onGroupChange?: (value: string) => void;

  // Subject filter
  subjectOptions?: FilterOption[];
  subjectValue?: string;
  onSubjectChange?: (value: string) => void;

  // Status filter
  statusOptions?: FilterOption[];
  statusValue?: string;
  onStatusChange?: (value: string) => void;

  // Institution filter (SUPER_ADMIN)
  institutionOptions?: FilterOption[];
  institutionValue?: string;
  onInstitutionChange?: (value: string) => void;

  // Export button (gated by permission)
  exportButton?: ReactNode;

  // Controls
  showDateRange?: boolean;
}

/**
 * Barra de filtros reutilizable para reportes.
 *
 * Props modulares: cada filtro se activa pasando sus props correspondientes.
 * Sigue el patrón de query params — los onChange actualizan la URL via searchParams.
 */
export default function ReportFiltersBar({
  children,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  groupOptions,
  groupValue,
  onGroupChange,
  subjectOptions,
  subjectValue,
  onSubjectChange,
  statusOptions,
  statusValue,
  onStatusChange,
  institutionOptions,
  institutionValue,
  onInstitutionChange,
  exportButton,
  showDateRange = true,
}: ReportFiltersBarProps) {
  const todayStr = useMemo(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  }, []);

  return (
    <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 lg:flex lg:flex-row lg:flex-wrap lg:items-end">
      {institutionOptions && onInstitutionChange && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Institución
          </label>
          <FilterSelect
            value={institutionValue ?? ""}
            onChange={onInstitutionChange}
            options={institutionOptions}
            placeholder="Todas las instituciones"
            ariaLabel="Filtrar por institución"
          />
        </div>
      )}

      {groupOptions && onGroupChange && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Grupo
          </label>
          <FilterSelect
            value={groupValue ?? ""}
            onChange={onGroupChange}
            options={groupOptions}
            placeholder="Todos los grupos"
            ariaLabel="Filtrar por grupo"
          />
        </div>
      )}

      {subjectOptions && onSubjectChange && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Materia
          </label>
          <FilterSelect
            value={subjectValue ?? ""}
            onChange={onSubjectChange}
            options={subjectOptions}
            placeholder="Todas las materias"
            ariaLabel="Filtrar por materia"
          />
        </div>
      )}

      {statusOptions && onStatusChange && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Estado
          </label>
          <FilterSelect
            value={statusValue ?? ""}
            onChange={onStatusChange}
            options={statusOptions}
            placeholder="Todos los estados"
            ariaLabel="Filtrar por estado"
          />
        </div>
      )}

      {showDateRange && (
        <>
          <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
            <label className="text-xs font-medium text-text-secondary">
              Desde
            </label>
            <ReportDatePicker
              id="filter-date-from"
              value={dateFrom ?? ""}
              onChange={(v) => onDateFromChange?.(v)}
              ariaLabel="Fecha desde"
            />
          </div>

          <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
            <label className="text-xs font-medium text-text-secondary">
              Hasta
            </label>
            <ReportDatePicker
              id="filter-date-to"
              value={dateTo ?? ""}
              onChange={(v) => onDateToChange?.(v)}
              maxDate={todayStr}
              ariaLabel="Fecha hasta"
            />
          </div>
        </>
      )}

      {children}

      {exportButton && (
        <div className="flex items-end justify-start sm:justify-end">
          {exportButton}
        </div>
      )}
    </div>
  );
}
