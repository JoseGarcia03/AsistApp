// features/reportes/components/report-filters-bar.tsx
"use client";

import { type ReactNode, useMemo, useState, useEffect } from "react";
import FilterSelect, {
  type FilterOption,
} from "@/components/forms/filter-select";
import ReportDatePicker from "@/features/reportes/components/report-date-picker";
import type { FilterDraftState } from "@/features/reportes/types";

export interface ReportFiltersBarProps {
  /** Committed filters from URL — used to initialize and resync draft */
  initialFilters: FilterDraftState;
  /** Called when user clicks "Aplicar filtros" with full draft state */
  onApply: (filters: FilterDraftState) => void;
  /** Called when user clicks "Limpiar" — parent resets URL to defaults */
  onClear: () => void;

  /** Slot para filtros adicionales (checkbox, inputs custom, etc.) */
  children?: ReactNode;

  // Filter options (unchanged)
  groupOptions?: FilterOption[];
  subjectOptions?: FilterOption[];
  statusOptions?: FilterOption[];
  institutionOptions?: FilterOption[];
  modelOptions?: FilterOption[];
  schoolYearOptions?: FilterOption[];

  // Export button (gated by permission)
  exportButton?: ReactNode;

  // Controls
  showDateRange?: boolean;
  showSubstituteToggle?: boolean;
}

/**
 * Barra de filtros reutilizable para reportes.
 *
 * Mantiene draft local — los filtros solo se aplican cuando el usuario
 * presiona "Aplicar filtros". Esto evita múltiples navegaciones y
 * validaciones prematuras al seleccionar fechas individuales.
 */
export default function ReportFiltersBar({
  children,
  initialFilters,
  onApply,
  onClear,
  groupOptions,
  subjectOptions,
  statusOptions,
  institutionOptions,
  modelOptions,
  schoolYearOptions,
  exportButton,
  showDateRange = true,
  showSubstituteToggle = false,
}: ReportFiltersBarProps) {
  // ─── Draft state ──────────────────────────────────────────────

  const [draftFilters, setDraftFilters] =
    useState<FilterDraftState>(initialFilters);

  // Sync draft from URL-derived props on mount / external navigation
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setDraftFilters(initialFilters);
  }, [initialFilters]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // ─── Dirty detection ────────────────────────────────────────

  const isDirty = useMemo(() => {
    return (
      JSON.stringify(draftFilters) !== JSON.stringify(initialFilters)
    );
  }, [draftFilters, initialFilters]);

  // ─── Draft updaters ─────────────────────────────────────────

  function updateDraft(key: keyof FilterDraftState, value: string) {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  }

  // ─── Today for max date ─────────────────────────────────────

  const todayStr = useMemo(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  }, []);

  return (
    <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 lg:flex lg:flex-row lg:flex-wrap lg:items-end">
      {/* Institution filter (SUPER_ADMIN only) */}
      {institutionOptions && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Institución
          </label>
          <FilterSelect
            value={draftFilters.institutionId ?? ""}
            onChange={(v) => updateDraft("institutionId", v)}
            options={institutionOptions}
            placeholder="Todas las instituciones"
            ariaLabel="Filtrar por institución"
          />
        </div>
      )}

      {/* Group filter */}
      {groupOptions && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Grupo
          </label>
          <FilterSelect
            value={draftFilters.groupId ?? ""}
            onChange={(v) => updateDraft("groupId", v)}
            options={groupOptions}
            placeholder="Todos los grupos"
            ariaLabel="Filtrar por grupo"
          />
        </div>
      )}

      {/* Subject filter */}
      {subjectOptions && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Materia
          </label>
          <FilterSelect
            value={draftFilters.subjectId ?? ""}
            onChange={(v) => updateDraft("subjectId", v)}
            options={subjectOptions}
            placeholder="Todas las materias"
            ariaLabel="Filtrar por materia"
          />
        </div>
      )}

      {/* Status filter */}
      {statusOptions && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Estado
          </label>
          <FilterSelect
            value={draftFilters.status ?? ""}
            onChange={(v) => updateDraft("status", v)}
            options={statusOptions}
            placeholder="Todos los estados"
            ariaLabel="Filtrar por estado"
          />
        </div>
      )}

      {/* School year filter (enrollment report) */}
      {schoolYearOptions && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Año Escolar
          </label>
          <FilterSelect
            value={draftFilters.schoolYearId ?? "all"}
            onChange={(v) => updateDraft("schoolYearId", v === "all" ? "" : v)}
            options={[
              { value: "all", label: "Año activo" },
              ...schoolYearOptions,
            ]}
            placeholder="Año activo"
            ariaLabel="Filtrar por año escolar"
          />
        </div>
      )}

      {/* Model filter (audit report) */}
      {modelOptions && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <label className="text-xs font-medium text-text-secondary">
            Modelo
          </label>
          <FilterSelect
            value={draftFilters.model ?? ""}
            onChange={(v) => updateDraft("model", v)}
            options={modelOptions}
            placeholder="Todos los modelos"
            ariaLabel="Filtrar por modelo"
          />
        </div>
      )}

      {/* Date range pickers */}
      {showDateRange && (
        <>
          <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
            <label className="text-xs font-medium text-text-secondary">
              Desde
            </label>
            <ReportDatePicker
              id="filter-date-from"
              value={draftFilters.dateFrom ?? ""}
              onChange={(v) => updateDraft("dateFrom", v)}
              ariaLabel="Fecha desde"
            />
          </div>

          <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
            <label className="text-xs font-medium text-text-secondary">
              Hasta
            </label>
            <ReportDatePicker
              id="filter-date-to"
              value={draftFilters.dateTo ?? ""}
              onChange={(v) => updateDraft("dateTo", v)}
              maxDate={todayStr}
              ariaLabel="Fecha hasta"
            />
          </div>
        </>
      )}

      {/* Extra filter slot (e.g., checkbox inputs) */}
      {children}

      {/* Substitute toggle (assignment report) */}
      {showSubstituteToggle && (
        <div className="flex flex-col gap-1 lg:min-w-[180px] lg:flex-1">
          <span className="text-xs font-medium text-text-secondary">
            Suplencias
          </span>
          <label className="notion-input h-9 px-3 flex items-center gap-2 select-none text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={draftFilters.includeSubstitutes !== "false"}
              onChange={(e) =>
                updateDraft(
                  "includeSubstitutes",
                  e.target.checked ? "true" : "false",
                )
              }
              className="h-4 w-4 rounded border-border-default accent-[#37352F]"
            />
            <span className="text-text-default">Incluir suplencias</span>
          </label>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => onApply(draftFilters)}
          disabled={!isDirty}
          className="notion-btn h-9 px-4 text-sm"
          aria-label="Aplicar filtros"
        >
          Aplicar filtros
        </button>

        <button
          type="button"
          onClick={onClear}
          className="notion-btn h-9 px-4 text-sm"
          aria-label="Limpiar"
        >
          Limpiar
        </button>

        {exportButton && (
          <div className="flex items-end justify-start sm:justify-end">
            {exportButton}
          </div>
        )}
      </div>
    </div>
  );
}
