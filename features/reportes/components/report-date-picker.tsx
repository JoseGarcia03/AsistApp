// features/reportes/components/report-date-picker.tsx
"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";

interface ReportDatePickerProps {
  /** ISO date string YYYY-MM-DD */
  value: string;
  onChange: (value: string) => void;
  maxDate?: string;
  minDate?: string;
  id?: string;
  ariaLabel?: string;
}

const DAY_NAMES = ["D", "L", "M", "M", "J", "V", "S"];
const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

function isSameDayCalendar(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function parseISODate(iso: string): Date {
  return new Date(iso + "T00:00:00");
}

function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ReportDatePicker({
  value,
  onChange,
  maxDate,
  minDate,
  id,
  ariaLabel,
}: ReportDatePickerProps) {
  const [clientToday, setClientToday] = useState<Date | null>(null);

  useEffect(() => {
    setClientToday(new Date());
  }, []);

  const selectedDate = useMemo(() => {
    if (!value) return clientToday ?? new Date();
    return parseISODate(value);
  }, [value, clientToday]);

  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const popoverRef = useRef<HTMLDivElement>(null);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    // Usar setTimeout para evitar que el clic que abrió también cierre
    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handler);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handler);
    };
  }, [isOpen]);

  // Sincronizar vista cuando cambia la fecha externamente
  useEffect(() => {
    setViewYear(selectedDate.getFullYear());
    setViewMonth(selectedDate.getMonth());
  }, [selectedDate]);

  const maxDateNormalized = useMemo(() => {
    if (!maxDate) return null;
    const d = parseISODate(maxDate);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, [maxDate]);

  const minDateNormalized = useMemo(() => {
    if (!minDate) return null;
    const d = parseISODate(minDate);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, [minDate]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();

  const calendarDays = useMemo(() => {
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [firstDayOfMonth, daysInMonth]);

  const handlePrevMonth = useCallback(() => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }, [viewMonth]);

  const handleNextMonth = useCallback(() => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }, [viewMonth]);

  const isDisabledDay = useCallback(
    (day: number) => {
      const d = new Date(viewYear, viewMonth, day);
      const time = d.getTime();
      if (maxDateNormalized) {
        const max = new Date(maxDateNormalized);
        max.setHours(23, 59, 59, 999);
        if (time > max.getTime()) return true;
      }
      if (minDateNormalized) {
        const min = new Date(minDateNormalized);
        min.setHours(0, 0, 0, 0);
        if (time < min.getTime()) return true;
      }
      return false;
    },
    [viewYear, viewMonth, maxDateNormalized, minDateNormalized],
  );

  const handleDayClick = useCallback(
    (day: number) => {
      const d = new Date(viewYear, viewMonth, day);
      onChange(formatISODate(d));
      setIsOpen(false);
    },
    [viewYear, viewMonth, onChange],
  );

  function formatDisplayDate(isoDate: string): string {
    const date = parseISODate(isoDate);
    return date.toLocaleDateString("es-CO", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div ref={popoverRef} className="relative">
      {/* Trigger — parece un notion-input */}
      <button
        type="button"
        id={id}
        onClick={() => setIsOpen(!isOpen)}
        className="notion-input h-9 px-3 text-sm flex items-center justify-between gap-2"
        aria-label={ariaLabel}
      >
        <span className={value ? "" : "text-text-muted"}>
          {value ? formatDisplayDate(value) : "Seleccionar fecha"}
        </span>
        <Calendar className="w-4 h-4 text-text-muted shrink-0" />
      </button>

      {/* Popover calendario */}
      {isOpen && (
        <div className="absolute top-full left-0 md:left-auto md:right-0 mt-1 z-50 bg-white border border-[#E8E8E5] rounded-lg shadow-lg p-3 w-[240px]">
          {/* Navegación de mes */}
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 rounded hover:bg-[#F7F7F5] transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#6B6B6B]" />
            </button>
            <span className="text-xs font-medium text-[#37352F]">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 rounded hover:bg-[#F7F7F5] transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5 text-[#6B6B6B]" />
            </button>
          </div>

          {/* Días de la semana */}
          <div className="grid grid-cols-7 mb-1">
            {DAY_NAMES.map((name, i) => (
              <div
                key={`day-${i}`}
                className="text-center text-[10px] text-[#9B9A97] font-medium py-1"
              >
                {name}
              </div>
            ))}
          </div>

          {/* Cuadrícula de días */}
          <div className="grid grid-cols-7">
            {calendarDays.map((day, i) => {
              if (day === null) return <div key={`e-${i}`} />;

              const currentDate = new Date(viewYear, viewMonth, day);
              const isToday = clientToday ? isSameDayCalendar(currentDate, clientToday) : false;
              const isSelected = value
                ? isSameDayCalendar(currentDate, parseISODate(value))
                : false;
              const disabled = isDisabledDay(day);

              return (
                <button
                  key={day}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleDayClick(day)}
                  className={`text-xs w-8 h-8 rounded-md transition-colors flex items-center justify-center ${
                    isSelected
                      ? "bg-[#37352F] text-white font-medium"
                      : isToday
                        ? "bg-[#EFEFEF] text-[#37352F] font-medium"
                        : disabled
                          ? "text-[#C4C3BF] cursor-not-allowed"
                          : "text-[#6B6B6B] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
