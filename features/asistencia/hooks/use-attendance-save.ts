/**
 * @deprecated This hook implements auto-save with 500ms debounce.
 * New components use explicit save via the batch save approach in
 * AsistenciaTakePageClient. Kept for reference only.
 *
 * Migrate to: AsistenciaTakePageClient with local state + explicit save.
 */

"use client";

import { useState, useRef, useCallback } from "react";
import type { AttendanceStatus } from "@prisma/client";
import { registerAttendanceAction } from "../actions/register-attendance";
import { bulkMarkPresentAction } from "../actions/bulk-mark-present";
import { feedback } from "@/lib/helpers/feedback-toast";

interface UseAttendanceSaveOptions {
  assignmentId: string;
  date: Date;
  initialStatuses?: Record<string, AttendanceStatus>;
}

export function useAttendanceSave({
  assignmentId,
  date,
  initialStatuses = {},
}: UseAttendanceSaveOptions) {
  const [statuses, setStatuses] = useState<
    Record<string, AttendanceStatus>
  >(initialStatuses);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const previousRef = useRef<Record<string, AttendanceStatus | null>>({});

  const clearTimer = useCallback((studentId: string) => {
    const timer = timersRef.current.get(studentId);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(studentId);
    }
  }, []);

  const setStatus = useCallback(
    (studentId: string, status: AttendanceStatus) => {
      // Save previous value for revert
      previousRef.current[studentId] = statuses[studentId] ?? null;

      // Optimistic update
      setStatuses((prev) => ({ ...prev, [studentId]: status }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next[studentId];
        return next;
      });

      // Clear existing debounce for this student
      clearTimer(studentId);

      // Set new debounce timer
      const timer = setTimeout(async () => {
        setSaving(true);
        try {
          const result = await registerAttendanceAction({
            assignmentId,
            studentId,
            date,
            status,
          });

          if (!result.success) {
            // Revert on server error
            revertStatus(studentId);
            setErrors((prev) => ({
              ...prev,
              [studentId]: result.error ?? "Error al guardar",
            }));
            feedback.error(result.error ?? "Error al guardar asistencia");
          }
        } catch {
          revertStatus(studentId);
          feedback.error("Error al guardar asistencia");
        } finally {
          setSaving(false);
        }
      }, 500);

      timersRef.current.set(studentId, timer);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assignmentId, date],
  );

  function revertStatus(studentId: string) {
    setStatuses((prev) => {
      const prevValue = previousRef.current[studentId];
      const next = { ...prev };
      if (prevValue === null || prevValue === undefined) {
        delete next[studentId];
      } else {
        next[studentId] = prevValue;
      }
      return next;
    });
  }

  const markAllPresent = useCallback(
    async (studentIds: string[]) => {
      setSaving(true);
      try {
        const result = await bulkMarkPresentAction({
          assignmentId,
          date,
        });
        if (result.success) {
          // Update all affected students to PRESENT
          setStatuses((prev) => {
            const next = { ...prev };
            for (const id of studentIds) {
              next[id] = "PRESENT";
            }
            return next;
          });
          feedback.success(
            `Se marcaron ${result.count} estudiantes como presentes`,
          );
        } else {
          feedback.error(result.error ?? "Error al marcar presentes");
        }
      } catch {
        feedback.error("Error al marcar presentes en lote");
      } finally {
        setSaving(false);
      }
    },
    [assignmentId, date],
  );

  const reset = useCallback(() => {
    // Clear all pending timers
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current.clear();
    previousRef.current = {};
    setStatuses(initialStatuses);
    setErrors({});
  }, [initialStatuses]);

  return {
    statuses,
    setStatus,
    saving,
    errors,
    markAllPresent,
    reset,
  };
}
