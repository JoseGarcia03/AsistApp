"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Check,
  X,
  FileCheck,
  Ban,
  Clock,
  CalendarDays,
} from "lucide-react";
import type { AttendanceStatus } from "@prisma/client";
import AsistenciaTakeView from "./asistencia-take-view";
import AsistenciaDateNav from "./asistencia-date-nav";
import AsistenciaCalendarPicker from "./asistencia-calendar-picker";
import { isSameDay } from "../attendance-validation";
import { registerAttendanceAction } from "../actions/register-attendance";
import { bulkMarkPresentAction } from "../actions/bulk-mark-present";
import { feedback } from "@/lib/helpers/feedback-toast";
import type {
  AsistenciaStudent,
  AttendanceRecord,
} from "../types";

interface AsistenciaTakePageClientProps {
  assignmentId: string;
  subjectName: string;
  groupName: string;
  date: Date;
  today: Date;
  students: AsistenciaStudent[];
  records: AttendanceRecord[];
  editable: boolean;
  canJustify: boolean;
  isTeacher: boolean;
  schoolYearActive: boolean;
}

export default function AsistenciaTakePageClient({
  assignmentId,
  subjectName,
  groupName,
  date: initialDate,
  today,
  students: initialStudents,
  records: initialRecords,
  editable,
  canJustify,
  isTeacher,
  schoolYearActive,
}: AsistenciaTakePageClientProps) {
  const router = useRouter();

  // Date derives from prop (URL-driven, not local state)
  const selectedDate = initialDate;

  // Generate pill days: always last 7 days (today + last 6)
  const pillDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (6 - i));
      return d;
    });
  }, [today]);

  // Show custom date calendar picker for admin/coord
  const showDatePicker = !isTeacher;

  // Calendar date change — auto-navigate
  const handleCalendarDateChange = useCallback(
    (newDate: Date) => {
      const dateParam = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, "0")}-${String(newDate.getDate()).padStart(2, "0")}`;
      router.push(`/asistencia/${assignmentId}?date=${dateParam}`);
    },
    [assignmentId, router],
  );

  // Detect if selected date is inside the pill range
  const isPillDate = useMemo(() => {
    return pillDays.some((day) => isSameDay(day, selectedDate));
  }, [pillDays, selectedDate]);

  // Build initial statuses and observations from existing records
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(
    () => {
      const map: Record<string, AttendanceStatus> = {};
      for (const r of initialRecords) {
        map[r.studentId] = r.status;
      }
      return map;
    },
  );

  const [observations, setObservations] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      for (const r of initialRecords) {
        if (r.observation) map[r.studentId] = r.observation;
      }
      return map;
    },
  );

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Track which students were changed from initial
  const [changedStudents, setChangedStudents] = useState<Set<string>>(
    new Set(),
  );

  // ─── Sync state when navigating to a different date ─────
  // initialRecords solo cambia cuando el usuario navega a otra fecha
  // (el servidor re-fetch con nuevos searchParams).
  // Este effect resetea el estado local para reflejar los datos de la nueva fecha.
  useEffect(() => {
    const statusMap: Record<string, AttendanceStatus> = {};
    const obsMap: Record<string, string> = {};
    for (const r of initialRecords) {
      statusMap[r.studentId] = r.status;
      if (r.observation) obsMap[r.studentId] = r.observation;
    }
    setStatuses(statusMap);
    setObservations(obsMap);
    setChangedStudents(new Set());
    setSaveMessage(null);
  }, [initialRecords]);

  // Handle date change — reload page with new date
  const handleDateChange = useCallback(
    (newDate: Date) => {
      const dateParam = newDate.toISOString().split("T")[0];
      router.push(`/asistencia/${assignmentId}?date=${dateParam}`);
    },
    [assignmentId, router],
  );

  // Handle status change
  const handleStatusChange = useCallback(
    (studentId: string, status: AttendanceStatus) => {
      setStatuses((prev) => ({ ...prev, [studentId]: status }));
      setChangedStudents((prev) => new Set(prev).add(studentId));
      setSaveMessage(null);
    },
    [],
  );

  // Handle observation change
  const handleObservationChange = useCallback(
    (studentId: string, observation: string) => {
      setObservations((prev) => ({ ...prev, [studentId]: observation }));
      setChangedStudents((prev) => new Set(prev).add(studentId));
      setSaveMessage(null);
    },
    [],
  );

  // Mark all unmarked as PRESENT
  const handleMarkAllPresent = useCallback(async () => {
    const unmarkedIds = initialStudents
      .filter((s) => !statuses[s.id])
      .map((s) => s.id);

    if (unmarkedIds.length === 0) return;

    setSaving(true);
    try {
      const result = await bulkMarkPresentAction({
        assignmentId,
        date: selectedDate,
      });

      if (result.success) {
        // Update local state
        setStatuses((prev) => {
          const next = { ...prev };
          for (const id of unmarkedIds) {
            next[id] = "PRESENT";
          }
          return next;
        });
        setSaveMessage({
          type: "success",
          text: `Se marcaron ${result.count} estudiantes como presentes`,
        });
        feedback.success(
          `Se marcaron ${result.count} estudiantes como presentes`,
        );
      } else {
        setSaveMessage({
          type: "error",
          text: result.error ?? "Error al marcar presentes",
        });
        feedback.error(result.error ?? "Error al marcar presentes");
      }
    } catch {
      setSaveMessage({
        type: "error",
        text: "Error al marcar presentes en lote",
      });
      feedback.error("Error al marcar presentes en lote");
    } finally {
      setSaving(false);
    }
  }, [assignmentId, selectedDate, initialStudents, statuses]);

  // Save attendance — batch all changed students
  const handleSave = useCallback(async () => {
    if (changedStudents.size === 0) {
      setSaveMessage({ type: "error", text: "No hay cambios para guardar" });
      return;
    }

    setSaving(true);
    setSaveMessage(null);

    const results = await Promise.allSettled(
      Array.from(changedStudents).map((studentId) => {
        const status = statuses[studentId];
        if (!status) return Promise.resolve(null); // skip if status cleared
        return registerAttendanceAction({
          assignmentId,
          studentId,
          date: selectedDate,
          status,
          observation: observations[studentId] || undefined,
        });
      }),
    );

    const successCount = results.filter(
      (r) => r.status === "fulfilled" && r.value && r.value.success,
    ).length;
    const errorCount = results.filter(
      (r) =>
        r.status === "rejected" ||
        (r.status === "fulfilled" && r.value && !r.value.success),
    ).length;

    if (errorCount === 0) {
      setSaveMessage({
        type: "success",
        text: "Asistencia guardada correctamente",
      });
      feedback.success("Asistencia guardada correctamente");
      setChangedStudents(new Set());
    } else if (successCount > 0) {
      setSaveMessage({
        type: "error",
        text: `Guardado parcial: ${successCount} ok, ${errorCount} errores`,
      });
      feedback.error(
        `Se guardaron ${successCount} registros, ${errorCount} fallaron`,
      );
      // Clear successfully saved from changed set
      const newChanged = new Set(changedStudents);
      for (const [i, studentId] of Array.from(changedStudents).entries()) {
        const result = results[i];
        if (
          result.status === "fulfilled" &&
          result.value &&
          result.value.success
        ) {
          newChanged.delete(studentId);
        }
      }
      setChangedStudents(newChanged);
    } else {
      setSaveMessage({
        type: "error",
        text: "Error al guardar asistencia",
      });
      feedback.error("Error al guardar asistencia");
    }

    setSaving(false);
  }, [changedStudents, statuses, observations, assignmentId, selectedDate]);

  // Build summary counts
  const summary = useMemo(() => {
    const counts = {
      PRESENT: 0,
      ABSENT: 0,
      JUSTIFIED: 0,
      UNAUTHORIZED: 0,
      LATE: 0,
      UNMARKED: 0,
    };

    for (const student of initialStudents) {
      const status = statuses[student.id];
      if (status) {
        counts[status]++;
      } else {
        counts.UNMARKED++;
      }
    }

    return counts;
  }, [initialStudents, statuses]);

  return (
    <div className="flex h-full flex-col">
      {/* Top area — shrink-0 */}
      <div className="shrink-0 px-6 pt-5 pb-0">
        {/* Back link */}
        <button
          type="button"
          onClick={() => router.push("/asistencia")}
          className="inline-flex items-center gap-1 text-xs text-[#9B9A97] hover:text-[#37352F] transition-colors mb-3"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Asignaciones
        </button>

        {/* Header */}
        <div className="mb-1">
          <h1 className="text-xl font-semibold text-[#37352F]">
            {subjectName}
          </h1>
          <p className="text-xs text-[#9B9A97] mt-0.5">
            Grupo {groupName}
          </p>
        </div>

        {/* School year closed banner */}
        {!schoolYearActive && (
          <div className="bg-red-50 border border-red-200 px-4 py-2 rounded-md text-xs text-red-700 mb-3">
            Año escolar cerrado — solo visualización
          </div>
        )}

        {/* Date pills + calendar picker */}
        {/* Mobile: pills arriba, picker abajo. Desktop: misma línea */}
        <div className="mb-4 flex flex-col md:flex-row md:items-center gap-2">
          <AsistenciaDateNav
            date={selectedDate}
            onDateChange={handleDateChange}
            days={pillDays}
            className="flex-1 min-w-0"
          />

          {/* Custom date picker for admin/coord */}
          {showDatePicker && (
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors md:shrink-0 ${
                !isPillDate
                  ? "bg-blue-50 border-l-[3px] border-blue-400"
                  : ""
              }`}
            >
              <CalendarDays
                className={`w-3.5 h-3.5 ${
                  !isPillDate ? "text-blue-600" : "text-[#9B9A97]"
                }`}
              />
              <AsistenciaCalendarPicker
                date={selectedDate}
                onDateChange={handleCalendarDateChange}
                maxDate={today}
              />
            </div>
          )}
        </div>
      </div>

      {/* Student list — scrollable flex-1 */}
      <div className="flex-1 min-h-0 overflow-auto px-6">
        <AsistenciaTakeView
          students={initialStudents}
          records={initialRecords}
          statuses={statuses}
          observations={observations}
          onStatusChange={handleStatusChange}
          onObservationChange={handleObservationChange}
          onMarkAllPresent={handleMarkAllPresent}
          editable={editable}
          canJustify={canJustify}
          saving={saving}
        />
      </div>

      {/* Bottom bar — shrink-0 */}
      <div className="shrink-0 border-t border-[#E8E8E5] bg-white px-6 py-2.5">
        <div className="flex items-center justify-between gap-4">
          {/* Summary */}
          <div className="flex items-center gap-2 text-[11px] flex-wrap">
            <span className="inline-flex items-center gap-1 text-green-700">
              <Check className="w-3 h-3" />
              {summary.PRESENT}
            </span>
            <span className="inline-flex items-center gap-1 text-red-700">
              <X className="w-3 h-3" />
              {summary.ABSENT}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <FileCheck className="w-3 h-3" />
              {summary.JUSTIFIED}
            </span>
            <span className="inline-flex items-center gap-1 text-orange-700">
              <Ban className="w-3 h-3" />
              {summary.UNAUTHORIZED}
            </span>
            <span className="inline-flex items-center gap-1 text-violet-700">
              <Clock className="w-3 h-3" />
              {summary.LATE}
            </span>
            {summary.UNMARKED > 0 && (
              <span className="inline-flex items-center gap-1 text-[#C4C3BF]">
                · {summary.UNMARKED} sin marca
              </span>
            )}
          </div>

          {/* Message + save button */}
          <div className="flex items-center gap-3">
            {saveMessage && (
              <p
                className={`text-[11px] ${
                  saveMessage.type === "error"
                    ? "text-red-600"
                    : "text-green-600"
                }`}
              >
                {saveMessage.text}
              </p>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || changedStudents.size === 0}
              className="px-4 py-1.5 bg-[#37352F] text-white text-xs font-medium rounded-md hover:bg-[#2F2D28] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
