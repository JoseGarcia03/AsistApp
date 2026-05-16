"use client";

import Link from "next/link";
import { BookOpen, Users, User, ChevronRight } from "lucide-react";
import type { SessionPanelItem } from "../types";
import AsistenciaEmptyState from "./asistencia-empty-state";

interface AsistenciaSessionPanelProps {
  assignments: SessionPanelItem[];
  today: Date;
}

export default function AsistenciaSessionPanel({
  assignments,
  today,
}: AsistenciaSessionPanelProps) {
  if (assignments.length === 0) {
    return <AsistenciaEmptyState variant="no-assignments" />;
  }

  const dateParam = today.toISOString().split("T")[0];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 p-6">
      {assignments.map((assignment) => (
        <Link
          key={assignment.id}
          href={`/asistencia/${assignment.id}?date=${dateParam}`}
          className="group bg-white border border-[#E8E8E5] rounded-lg p-5 hover:border-[#37352F] transition-colors block"
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="w-10 h-10 rounded-md bg-[#37352F]/5 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-[#37352F]" />
            </div>
            <ChevronRight className="w-5 h-5 text-[#C4C3BF] group-hover:text-[#37352F] transition-colors" />
          </div>

          {/* Subject name */}
          <h3 className="text-base font-medium text-[#37352F] mb-1">
            {assignment.subjectName}
          </h3>

          {/* Group */}
          <div className="flex items-center gap-1.5 text-sm text-[#6B6B6B] mb-3">
            <Users className="w-3.5 h-3.5" />
            <span>Grupo {assignment.groupName}</span>
          </div>

          {/* Teacher (if present) */}
          {"teacherName" in assignment && assignment.teacherName && (
            <div className="flex items-center gap-1.5 text-xs text-[#9B9A97] pt-3 border-t border-[#F0F0EE]">
              <User className="w-3 h-3" />
              <span>{assignment.teacherName}</span>
            </div>
          )}
        </Link>
      ))}
    </div>
  );
}
