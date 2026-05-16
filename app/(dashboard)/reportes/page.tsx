// app/(dashboard)/reportes/page.tsx
// Página principal del hub de reportes.
// Server Component: obtiene sesión, verifica permiso, consulta KPIs del dashboard
// y renderiza las cards de reportes disponibles según el rol.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { institutionScope } from "@/lib/helpers/scope";
import { KpiCardGrid } from "@/features/reportes/components/report-kpi-card";
import ReportHubCards from "@/features/reportes/components/report-hub-cards";
import type { KpiItem } from "@/features/reportes/types";
import type { Role } from "@prisma/client";

export const metadata = {
  title: "Reportes",
  description:
    "Visualiza métricas generales y accede a reportes detallados del sistema.",
};

export default async function ReportesPage() {
  // 1. Sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const role = session.user.role as Role;

  // 2. Permiso
  if (!can(role, "reportes.view")) redirect("/dashboard");

  const institutionId = (session.user.institutionId as string | null) ?? null;
  const userScope = { role, institutionId };
  const scope = institutionScope(userScope);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(today);
  todayEnd.setHours(23, 59, 59, 999);

  // 3. Obtener KPIs del dashboard
  const kpiItems = await getHubKpis(role, institutionId, scope, today, todayEnd);

  // 4. Renderizar
  return (
    <div className="flex h-full flex-col gap-6">
      {/* KPIs del Dashboard */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-text-default">
          Resumen institucional
        </h2>
        <KpiCardGrid items={kpiItems} />
      </section>

      {/* Separador */}
      <hr className="border-border-subtle" />

      {/* Reportes disponibles */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-text-default">
          Reportes disponibles
        </h2>
        <ReportHubCards role={role} />
      </section>
    </div>
  );
}

// ─── KPI Queries ────────────────────────────────────────────────

async function getHubKpis(
  role: Role,
  institutionId: string | null,
  scope: { institutionId?: string },
  today: Date,
  todayEnd: Date,
): Promise<KpiItem[]> {
  try {
    const [totalActiveEnrollments, totalAttendanceToday, activeAssignments, activeSubstitutions] =
      await Promise.all([
        // Total matrículas activas
        prisma.enrollment.count({
          where: {
            status: "ACTIVE",
            ...(scope.institutionId
              ? { institutionId: scope.institutionId }
              : {}),
          },
        }),

        // Total asistencia registrada hoy
        prisma.attendance.count({
          where: {
            date: { gte: today, lte: todayEnd },
            ...(scope.institutionId
              ? { assignment: { institutionId: scope.institutionId } }
              : {}),
          },
        }),

        // Asignaciones activas
        prisma.assignment.count({
          where: {
            active: true,
            deletedAt: null,
            schoolYear: { active: true },
            ...(scope.institutionId
              ? { institutionId: scope.institutionId }
              : {}),
          },
        }),

        // Suplencias vigentes
        prisma.assignment.count({
          where: {
            isSubstitute: true,
            active: true,
            deletedAt: null,
            substituteFrom: { lte: today },
            substituteTo: { gte: today },
            ...(scope.institutionId
              ? { institutionId: scope.institutionId }
              : {}),
          },
        }),
      ]);

    return [
      {
        label: "Matrículas activas",
        value: totalActiveEnrollments,
        variant: "success",
      },
      {
        label: "Asistencia hoy",
        value: totalAttendanceToday,
        variant: "default",
      },
      {
        label: "Asignaciones activas",
        value: activeAssignments,
        variant: "default",
      },
      {
        label: "Suplencias vigentes",
        value: activeSubstitutions,
        variant: "warning",
      },
    ];
  } catch (error) {
    console.error("[ReportesPage] Error fetching KPIs:", error);
    return kpiFallback;
  }
}

const kpiFallback: KpiItem[] = [
  { label: "Matrículas activas", value: 0, variant: "default" },
  { label: "Asistencia hoy", value: 0, variant: "default" },
  { label: "Asignaciones activas", value: 0, variant: "default" },
  { label: "Suplencias vigentes", value: 0, variant: "default" },
];
