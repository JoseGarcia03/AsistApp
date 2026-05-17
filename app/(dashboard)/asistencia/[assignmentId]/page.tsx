import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { normalizeDate } from "@/features/asistencia/attendance-validation";
import { resolveProfessorScope } from "@/features/reportes/utils/professor-scope";
import AsistenciaTakePageClient from "@/features/asistencia/components/asistencia-take-page-client";
import type { AsistenciaStudent, AttendanceRecord } from "@/features/asistencia/types";

interface TakeAttendanceProps {
  params: Promise<{ assignmentId: string }>;
  searchParams: Promise<{ date?: string }>;
}

export default async function TakeAttendancePage({
  params,
  searchParams,
}: TakeAttendanceProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "asistencia.view")) redirect("/dashboard");

  const actor = {
    id: session.user.id,
    role: userRole,
    institutionId: session.user.institutionId as string | null,
  };

  const { assignmentId } = await params;
  const { date: dateParam } = await searchParams;

  // Validate assignment exists and is accessible
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId, deletedAt: null },
    include: {
      subject: { select: { id: true, name: true } },
      group: { select: { id: true, name: true } },
      schoolYear: { select: { id: true, active: true, startDate: true, endDate: true } },
    },
  });

  if (!assignment) notFound();

  // Scope check
  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.institutionId !== assignment.institutionId
  ) {
    redirect("/dashboard");
  }

  const date = dateParam ? normalizeDate(dateParam) : normalizeDate(new Date());
  const today = normalizeDate(new Date());

  // Permission checks
  const isTeacher = userRole === "PROFESOR";

  // Teachers can only access assignments they are assigned to (directly or as director)
  if (isTeacher) {
    const scope = { institutionId: actor.institutionId ?? undefined };
    const allowedIds = await resolveProfessorScope(actor.id, scope);
    if (!allowedIds.includes(assignmentId)) {
      redirect("/asistencia");
    }
  }

  // Date window validation
  if (isTeacher) {
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    if (date > today || date < sevenDaysAgo) {
      redirect("/asistencia");
    }
  }

  // School year check
  if (!assignment.schoolYear.active) {
    // Still allow viewing but not editing
  }

  // Fetch enrolled students + existing records
  const enrollments = await prisma.enrollment.findMany({
    where: {
      groupId: assignment.groupId,
      schoolYearId: assignment.schoolYearId,
      status: "ACTIVE",
      student: {
        deletedAt: null,
        active: true,
      },
    },
    include: {
      student: {
        select: { id: true, name: true, lastname: true, document: true },
      },
    },
    orderBy: { student: { lastname: "asc" } },
  });

  const students: AsistenciaStudent[] = enrollments.map((e) => ({
    id: e.student.id,
    name: e.student.name,
    lastname: e.student.lastname,
    document: e.student.document,
  }));

  const existingRecords = await prisma.attendance.findMany({
    where: {
      assignmentId,
      date,
    },
    select: {
      id: true,
      studentId: true,
      present: true,
      observation: true,
      editReason: true,
      editedAt: true,
      editedBy: true,
    },
  });

  const records: AttendanceRecord[] = existingRecords.map((r) => ({
    id: r.id,
    studentId: r.studentId,
    status: r.present,
    observation: r.observation,
    editReason: r.editReason,
    editedAt: r.editedAt,
    editedBy: r.editedBy,
  }));

  // Determine editability
  let editable = false;
  let canJustify = false;

  if (assignment.schoolYear.active) {
    if (isTeacher) {
      // Teacher can edit any date within the last 7 days (including today)
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      sevenDaysAgo.setHours(0, 0, 0, 0);
      editable = date <= today && date >= sevenDaysAgo;
    } else {
      // Admin/coord can edit any date in active school year
      editable = true;
      canJustify = can(userRole, "asistencia.justify");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <AsistenciaTakePageClient
        assignmentId={assignmentId}
        subjectName={assignment.subject.name}
        groupName={assignment.group.name}
        date={date}
        today={today}
        students={students}
        records={records}
        editable={editable}
        canJustify={canJustify}
        isTeacher={isTeacher}
        schoolYearActive={assignment.schoolYear.active}
      />
    </div>
  );
}
