"use client";

import { useState } from "react";
import { Check, X, FileCheck, Ban, Clock, StickyNote } from "lucide-react";
import type { AttendanceStatus } from "@prisma/client";
import type { AsistenciaStudent } from "../types";

interface AsistenciaStudentRowProps {
  student: AsistenciaStudent;
  currentStatus: AttendanceStatus | null;
  currentObservation: string | null;
  onStatusChange: (studentId: string, status: AttendanceStatus) => void;
  onObservationChange: (studentId: string, observation: string) => void;
  disabled?: boolean;
  canJustify?: boolean;
}

interface StatusConfig {
  value: AttendanceStatus;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
  activeBg: string;
  activeText: string;
  activeBorder: string;
  inactiveBg: string;
  inactiveText: string;
  inactiveBorder: string;
  hoverBorder: string;
  label: string;
}

const STATUS_BUTTONS: StatusConfig[] = [
  {
    value: "PRESENT",
    short: "A",
    icon: Check,
    activeBg: "bg-green-600",
    activeText: "text-white",
    activeBorder: "border-green-600",
    inactiveBg: "bg-green-100",
    inactiveText: "text-green-700",
    inactiveBorder: "border-green-200",
    hoverBorder: "hover:bg-green-200",
    label: "Asistió",
  },
  {
    value: "ABSENT",
    short: "N",
    icon: X,
    activeBg: "bg-red-600",
    activeText: "text-white",
    activeBorder: "border-red-600",
    inactiveBg: "bg-red-50",
    inactiveText: "text-red-700",
    inactiveBorder: "border-red-200",
    hoverBorder: "hover:bg-red-100",
    label: "No asistió",
  },
  {
    value: "JUSTIFIED",
    short: "J",
    icon: FileCheck,
    activeBg: "bg-amber-600",
    activeText: "text-white",
    activeBorder: "border-amber-600",
    inactiveBg: "bg-amber-50",
    inactiveText: "text-amber-700",
    inactiveBorder: "border-amber-200",
    hoverBorder: "hover:bg-amber-100",
    label: "Justificado",
  },
  {
    value: "UNAUTHORIZED",
    short: "AN",
    icon: Ban,
    activeBg: "bg-orange-600",
    activeText: "text-white",
    activeBorder: "border-orange-600",
    inactiveBg: "bg-orange-50",
    inactiveText: "text-orange-700",
    inactiveBorder: "border-orange-200",
    hoverBorder: "hover:bg-orange-100",
    label: "Ausencia no aut.",
  },
  {
    value: "LATE",
    short: "R",
    icon: Clock,
    activeBg: "bg-violet-600",
    activeText: "text-white",
    activeBorder: "border-violet-600",
    inactiveBg: "bg-violet-50",
    inactiveText: "text-violet-700",
    inactiveBorder: "border-violet-200",
    hoverBorder: "hover:bg-violet-100",
    label: "Retardo",
  },
];

export default function AsistenciaStudentRow({
  student,
  currentStatus,
  currentObservation,
  onStatusChange,
  onObservationChange,
  disabled = false,
  canJustify = true,
}: AsistenciaStudentRowProps) {
  const [noteOpen, setNoteOpen] = useState(!!currentObservation);

  const hasNote = !!currentObservation;

  return (
    <div className={disabled ? "opacity-60" : ""}>
      {/* Main row */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        {/* Name + document */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[#37352F] break-words">
            <span className="font-semibold">{student.lastname}</span>,{" "}
            {student.name}
          </p>
          {student.document && (
            <p className="text-[11px] text-[#C4C3BF] leading-tight mt-0.5">
              {student.document}
            </p>
          )}
        </div>

        {/* Status buttons */}
        <div className="flex gap-0.5">
          {STATUS_BUTTONS.map((btn) => {
            const Icon = btn.icon;
            const active = currentStatus === btn.value;
            const isDisabled =
              disabled || (btn.value === "JUSTIFIED" && !canJustify);

            return (
              <button
                key={btn.value}
                type="button"
                disabled={isDisabled}
                onClick={() => onStatusChange(student.id, btn.value)}
                title={btn.label}
                className={`w-7 h-7 rounded-md border text-xs font-medium transition-colors flex items-center justify-center disabled:cursor-not-allowed ${
                  active
                    ? `${btn.activeBg} ${btn.activeText} ${btn.activeBorder}`
                    : `${btn.inactiveBg} ${btn.inactiveText} ${btn.inactiveBorder} ${btn.hoverBorder}`
                }`}
              >
                <Icon className="w-3 h-3" />
              </button>
            );
          })}
        </div>

        {/* Note toggle */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setNoteOpen(!noteOpen)}
          title="Agregar nota"
          className={`w-7 h-7 rounded-md border transition-colors flex items-center justify-center disabled:cursor-not-allowed ${
            hasNote || noteOpen
              ? "bg-[#37352F]/10 text-[#37352F] border-[#37352F]/20"
              : "bg-white text-[#9B9A97] border-[#E8E8E5] hover:border-[#37352F]"
          }`}
        >
          <StickyNote className="w-3 h-3" />
        </button>

        {/* Read-only badge */}
        {disabled && (
          <span className="text-[10px] text-[#9B9A97] bg-[#F7F7F5] px-1.5 py-0.5 rounded-md whitespace-nowrap">
            Solo lectura
          </span>
        )}
      </div>

      {/* Expandable note input */}
      {noteOpen && !disabled && (
        <div className="px-4 pb-2.5 -mt-0.5">
          <input
            type="text"
            value={currentObservation ?? ""}
            onChange={(e) => onObservationChange(student.id, e.target.value)}
            placeholder="Nota u observación"
            className="w-full px-2.5 py-1 text-xs text-[#37352F] bg-[#F7F7F5] border border-[#E8E8E5] rounded-md outline-none focus:border-[#37352F] placeholder:text-[#C4C3BF]"
          />
        </div>
      )}
    </div>
  );
}
