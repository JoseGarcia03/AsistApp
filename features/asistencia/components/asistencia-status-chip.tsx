"use client";

import type { AttendanceStatus } from "@prisma/client";

type StatusValue = AttendanceStatus | null;

interface AsistenciaStatusChipProps {
  status: StatusValue;
  onSelect: (status: AttendanceStatus) => void;
  selected?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; badgeClass: string }
> = {
  PRESENT: { label: "Asistió", badgeClass: "badge-asistio" },
  ABSENT: { label: "No asistió", badgeClass: "badge-no-asistio" },
  LATE: { label: "Retardo", badgeClass: "badge-retardo" },
  JUSTIFIED: { label: "Justificado", badgeClass: "badge-justificado" },
  UNAUTHORIZED: {
    label: "No autorizada",
    badgeClass: "badge-no-autorizada",
  },
};

export default function AsistenciaStatusChip({
  status,
  onSelect,
  selected = false,
  size = "md",
  disabled = false,
}: AsistenciaStatusChipProps) {
  if (status === null) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelect("PRESENT")}
        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full
          border border-dashed border-border-default bg-transparent px-3 text-xs text-text-muted
          transition-colors hover:border-border-strong hover:text-text-secondary
          ${disabled ? "cursor-not-allowed opacity-30" : "cursor-pointer"}
          ${size === "sm" ? "px-2 text-[10px]" : "px-3 text-xs"}`}
        aria-label="Sin estado"
      >
        —
      </button>
    );
  }

  const config = STATUS_CONFIG[status];
  if (!config) return null;

  const sizeClasses =
    size === "sm"
      ? "min-h-[32px] min-w-[32px] px-2 text-[10px]"
      : "min-h-[44px] min-w-[44px] px-3 text-sm";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(status)}
      className={`
        inline-flex items-center justify-center rounded-full font-medium
        transition-all duration-150
        ${sizeClasses}
        ${config.badgeClass}
        ${
          selected
            ? "ring-2 ring-offset-1 ring-[var(--color-primary-500)]"
            : "opacity-80 hover:opacity-100"
        }
        ${
          disabled
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer hover:scale-105 active:scale-95"
        }
      `}
      aria-pressed={selected}
      aria-label={config.label}
    >
      {config.label}
    </button>
  );
}
