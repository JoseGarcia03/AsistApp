"use client";

import { CheckCheck, Check, X, FileCheck, Ban, Clock } from "lucide-react";
import type { AttendanceStatus } from "@prisma/client";
import type { AsistenciaStudent, AttendanceRecord } from "../types";
import AsistenciaStudentRow from "./asistencia-student-row";
import AsistenciaEmptyState from "./asistencia-empty-state";
import AsistenciaSkeleton from "./asistencia-skeleton";

const STATUS_LEGEND = [
  { icon: Check, label: "Asistió", color: "text-green-700", bg: "bg-green-100" },
  { icon: X, label: "No asistió", color: "text-red-700", bg: "bg-red-50" },
  { icon: FileCheck, label: "Justificado", color: "text-amber-700", bg: "bg-amber-50" },
  { icon: Ban, label: "Ausencia", color: "text-orange-700", bg: "bg-orange-50" },
  { icon: Clock, label: "Retardo", color: "text-violet-700", bg: "bg-violet-50" },
];

interface AsistenciaTakeViewProps {
  students: AsistenciaStudent[];
  records: AttendanceRecord[];
  statuses: Record<string, AttendanceStatus>;
  observations: Record<string, string>;
  onStatusChange: (studentId: string, status: AttendanceStatus) => void;
  onObservationChange: (studentId: string, observation: string) => void;
  onMarkAllPresent: () => void;
  editable: boolean;
  canJustify?: boolean;
  saving?: boolean;
  loading?: boolean;
}

export default function AsistenciaTakeView({
  students,
  statuses,
  observations,
  onStatusChange,
  onObservationChange,
  onMarkAllPresent,
  editable,
  canJustify = false,
  saving = false,
  loading = false,
}: AsistenciaTakeViewProps) {
  const hasStudents = students.length > 0;

  if (!hasStudents) {
    return <AsistenciaEmptyState variant="no-students" />;
  }

  // Count unmarked students
  const unmarkedCount = students.filter(
    (s) => !statuses[s.id],
  ).length;

  const totalMarked = students.length - unmarkedCount;
  const progress =
    students.length > 0 ? (totalMarked / students.length) * 100 : 0;

  if (loading) {
    return <AsistenciaSkeleton variant="take-view" />;
  }

  return (
    <div>
      {/* Quick actions bar */}
      <div className="flex items-center justify-between mb-3">
        {editable && unmarkedCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllPresent}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#6B6B6B] hover:text-[#37352F] bg-transparent hover:bg-[#F7F7F5] rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Marcar todos presente
          </button>
        )}
        {editable && unmarkedCount === 0 && <div />}

        <p className="text-[11px] text-[#C4C3BF]">
          {totalMarked}/{students.length} marcados
        </p>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 bg-[#F0F0EE] rounded-full overflow-hidden mb-4">
        <div
          className="h-full bg-[#37352F] transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Status legend */}
      <div className="flex items-center gap-3 mb-3 px-1 overflow-x-auto flex-nowrap pb-1">
        {STATUS_LEGEND.map((item) => {
          const Icon = item.icon;
          return (
            <span
              key={item.label}
              className="inline-flex items-center gap-1 text-[10px] text-[#9B9A97] shrink-0"
            >
              <Icon className="w-3 h-3" />
              {item.label}
            </span>
          );
        })}
      </div>

      {/* Student list */}
      <div className="divide-y divide-[#E8E8E5]">
        {students.map((student) => {
          const record = statuses[student.id];
          return (
            <AsistenciaStudentRow
              key={student.id}
              student={student}
              currentStatus={record ?? null}
              currentObservation={observations[student.id] ?? null}
              onStatusChange={onStatusChange}
              onObservationChange={onObservationChange}
              disabled={!editable}
              canJustify={canJustify}
            />
          );
        })}
      </div>
    </div>
  );
}
