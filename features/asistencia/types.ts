import { Prisma, AttendanceStatus } from "@prisma/client";

// Re-export para comodidad
export type { AttendanceStatus };

// ─── Session Panel ─────────────────────────────────────────────

export type SessionPanelAssignment = Prisma.AssignmentGetPayload<{
  include: {
    subject: { select: { id: true; name: true } };
    group: { select: { id: true; name: true } };
    _count: { select: { attendances: true } };
  };
}>;

export interface SessionPanelItem {
  id: string;
  subjectName: string;
  groupName: string;
  totalStudents: number;
  markedToday: number;
  teacherName?: string;
}

// ─── Attendance Sheet ──────────────────────────────────────────

export interface AsistenciaStudent {
  id: string;
  name: string;
  lastname: string;
  document?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  status: AttendanceStatus;
  observation: string | null;
  editReason: string | null;
  editedAt: Date | null;
  editedBy: string | null;
}

export interface AttendanceSheetData {
  date: Date;
  assignmentId: string;
  students: AsistenciaStudent[];
  records: AttendanceRecord[];
}

// ─── Action Results ────────────────────────────────────────────

export type ActionResult<T = undefined> =
  | { success: true; data?: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export type BulkMarkResult =
  | { success: true; count: number }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export type SessionPanelResult = ActionResult<SessionPanelItem[]>;

export type AttendanceSheetResult = ActionResult<AttendanceSheetData>;

export interface AttendanceSummaryItem {
  status: AttendanceStatus;
  count: number;
}

export type AttendanceSummaryResult = ActionResult<AttendanceSummaryItem[]>;
