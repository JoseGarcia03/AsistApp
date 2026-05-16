// features/reportes/components/report-kpi-card.tsx
"use client";

import type { KpiItem } from "../types";

const variantStyles: Record<string, string> = {
  default: "bg-bg-default",
  success: "bg-green-50 border-green-200",
  warning: "bg-amber-50 border-amber-200",
  danger: "bg-red-50 border-red-200",
};

const valueStyles: Record<string, string> = {
  default: "text-text-default",
  success: "text-green-700",
  warning: "text-amber-700",
  danger: "text-red-700",
};

type ReportKpiCardProps = KpiItem;

/**
 * Tarjeta individual de KPI (Key Performance Indicator).
 * Muestra una label, un valor grande, y un color de variante semántica.
 *
 * Variantes:
 * - default: color neutro
 * - success: verde (ej: presentes, activos)
 * - warning: ámbar (ej: retardos)
 * - danger: rojo (ej: ausentes)
 */
export default function ReportKpiCard({
  label,
  value,
  variant = "default",
}: ReportKpiCardProps) {
  return (
    <div
      className={`rounded-lg border border-border-default p-4 ${variantStyles[variant]}`}
    >
      <p className="text-xs font-medium uppercase tracking-wider text-text-secondary">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-bold ${valueStyles[variant]}`}>
        {value}
      </p>
    </div>
  );
}

/**
 * Grilla responsiva de KPI cards.
 * Renderiza un grid de 2 a 4 columnas según el viewport.
 */
export function KpiCardGrid({ items }: { items: KpiItem[] }) {
  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((kpi, idx) => (
        <ReportKpiCard key={idx} {...kpi} />
      ))}
    </div>
  );
}
