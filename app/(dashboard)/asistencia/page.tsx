import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import PageHeader from "@/components/layout/page-header";
import type { ActorLike } from "@/lib/permissions";
import { can } from "@/lib/permissions";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { normalizeDate } from "@/features/asistencia/attendance-validation";
import { institutionScope } from "@/lib/helpers/scope";
import { resolveProfessorScope } from "@/features/reportes/utils/professor-scope";
import AsistenciaPageClient from "@/features/asistencia/components/asistencia-page-client";
import type { SessionPanelItem } from "@/features/asistencia/types";

export const metadata = {
  title: "Asistencia",
  description: "Registro y control de asistencia escolar",
};

export default async function AsistenciaPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "asistencia.view")) redirect("/dashboard");

  const actor: ActorLike = {
    id: session.user.id,
    role: userRole,
    institutionId: session.user.institutionId as string | null,
  };

  const today = normalizeDate(new Date());
  const isTeacher = userRole === "PROFESOR";

  // Fetch teacher's assignments or all institution assignments
  // For PROFESOR: only their own assignments
  // For ADMIN/COORD: all assignments in their institution (active school year)
  if (isTeacher) {
    const scope = institutionScope(actor);
    const assignmentIds = await resolveProfessorScope(actor.id, scope);
    const assignments = await prisma.assignment.findMany({
      where: {
        id: { in: assignmentIds },
        deletedAt: null,
        schoolYear: { active: true },
      },
      include: {
        subject: { select: { id: true, name: true } },
        group: {
          include: {
            _count: { select: { enrollments: true } },
          },
        },
        _count: { select: { attendances: true } },
      },
      orderBy: [{ group: { name: "asc" } }, { subject: { name: "asc" } }],
    });

    const panelItems: SessionPanelItem[] = assignments.map((a) => ({
      id: a.id,
      subjectName: a.subject.name,
      groupName: a.group.name,
      totalStudents: a.group._count.enrollments,
      markedToday: a._count.attendances,
    }));

    return (
      <div className="flex h-full flex-col">
        <PageHeader
          title="Asistencia"
          description="Registra la asistencia de tus clases"
        />

        <div className="flex-1 min-h-0 overflow-auto">
          <AsistenciaPageClient
            assignments={panelItems}
            today={today}
          />
        </div>
      </div>
    );
  }

  // ADMIN / COORD view — show all assignments in institution
  const assignments = await prisma.assignment.findMany({
    where: {
      deletedAt: null,
      schoolYear: { active: true },
      institutionId: actor.institutionId ?? undefined,
    },
    include: {
      subject: { select: { id: true, name: true } },
      group: {
        include: {
          _count: { select: { enrollments: true } },
        },
      },
      teacher: { select: { id: true, name: true, lastname: true } },
    },
    orderBy: [{ group: { name: "asc" } }, { subject: { name: "asc" } }],
  });

    const panelItems: SessionPanelItem[] = assignments.map((a) => ({
      id: a.id,
      subjectName: a.subject.name,
      groupName: a.group.name,
      totalStudents: a.group._count.enrollments,
      markedToday: 0, // admin/coord view doesn't need today count
      teacherName:
        a.teacher && a.teacher.name && a.teacher.lastname
          ? `${a.teacher.name} ${a.teacher.lastname}`
          : undefined,
    }));

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Asistencia"
        description="Visualiza y gestiona la asistencia de todas las clases"
      />

      <div className="flex-1 min-h-0 overflow-auto">
        <AsistenciaPageClient
          assignments={panelItems}
          today={today}
        />
      </div>
    </div>
  );
}
