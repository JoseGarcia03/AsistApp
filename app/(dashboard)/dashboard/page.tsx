// app/(dashboard)/dashboard/page.tsx
// Página principal del Panel de Control.
// Server Component: obtiene sesión, verifica permiso, consulta KPIs
// con role-branching y renderiza shortcuts de acceso rápido.

import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { getDashboardKpisAction } from "@/features/dashboard/actions/get-dashboard-kpis";
import { KpiCardGrid } from "@/features/reportes/components/report-kpi-card";
import DashboardShortcuts from "@/features/dashboard/components/dashboard-shortcuts";
import PageHeader from "@/components/layout/page-header";
import type { Role } from "@prisma/client";

export const metadata: Metadata = {
  title: "Panel de Control",
  description:
    "Visualiza estadísticas generales, estados de asistencia y un resumen rápido de la actividad escolar hoy.",
};

export default async function DashboardPage() {
  // 1. Sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const role = session.user.role as Role;

  // 2. Permiso
  if (!can(role, "dashboard.view")) redirect("/");

  // 3. Obtener KPIs del dashboard (server action con role-branching)
  const kpiResult = await getDashboardKpisAction();
  const kpis = kpiResult.success ? kpiResult.data : [];

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Panel de Control"
        description="Resumen general de la actividad escolar y accesos rápidos."
      />

      <div className="flex-1 min-h-0 overflow-auto">
        <div className="flex flex-col gap-6 p-4 sm:p-6">
        {/* ─── KPI Cards ──────────────────────────────────── */}
        <section aria-labelledby="kpi-heading">
          <h2
            id="kpi-heading"
            className="mb-3 text-sm font-semibold text-text-default"
          >
            Indicadores clave
          </h2>
          {kpis.length > 0 ? (
            <KpiCardGrid items={kpis} />
          ) : (
            <p className="text-sm text-text-secondary">
              No hay datos disponibles para mostrar en este momento.
            </p>
          )}
        </section>

        {/* ─── Separator ──────────────────────────────────── */}
        <hr className="border-border-subtle" />

        {/* ─── Shortcuts ──────────────────────────────────── */}
        <section aria-labelledby="shortcuts-heading">
          <h2
            id="shortcuts-heading"
            className="mb-3 text-sm font-semibold text-text-default"
          >
            Accesos rápidos
          </h2>
          <DashboardShortcuts role={role} />
        </section>
      </div>
      </div>
    </div>
  );
}
