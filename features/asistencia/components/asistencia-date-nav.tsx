"use client";

import { useEffect, useRef } from "react";

interface AsistenciaDateNavProps {
  date: Date;
  onDateChange: (date: Date) => void;
  days: Date[];
  className?: string;
}

function formatDayAbbr(d: Date): string {
  const abbr = d.toLocaleDateString("es-CO", { weekday: "short" });
  return abbr.charAt(0).toUpperCase() + abbr.slice(1).replace(".", "");
}

function formatDayMonth(d: Date): string {
  return d.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
  });
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function AsistenciaDateNav({
  date,
  onDateChange,
  days,
  className = "",
}: AsistenciaDateNavProps) {
  const navRef = useRef<HTMLElement>(null);

  // Scroll al final para mostrar la fecha de hoy primero en mobile
  useEffect(() => {
    const el = navRef.current;
    if (el) {
      el.scrollTo({ left: el.scrollWidth, behavior: "instant" });
    }
  }, []);

  return (
    <nav
      ref={navRef}
      className={"flex gap-1 overflow-x-auto flex-nowrap py-1 pb-2 " + className}
      aria-label="Selección de fecha"
    >
      {days.map((day) => {
        const active = isSameDay(day, date);
        return (
          <button
            key={day.toISOString()}
            type="button"
            onClick={() => onDateChange(day)}
            className={`shrink-0 px-3 py-1.5 rounded-md text-sm border transition-colors ${
              active
                ? "bg-[#37352F] text-white border-[#37352F] font-medium"
                : "text-[#6B6B6B] border-[#E8E8E5] hover:border-[#37352F]"
            }`}
          >
            <span className="block text-xs text-center">
              {formatDayAbbr(day)}
            </span>
            <span className="block text-center">
              {formatDayMonth(day)}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
