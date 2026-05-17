// app/(dashboard)/reportes/asistencia/page.tsx
// Server Component: lee searchParams, llama a la server action, pasa datos al view client.

import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import type { Role } from "@prisma/client";
import AttendanceReportView from "@/features/reportes/components/attendance-report-view";
import ReportBreadcrumb from "@/features/reportes/components/report-breadcrumb";
import { getFilterOptions } from "@/features/reportes/utils/filter-options";
import Skeleton from "@/components/ui/skeleton";
import PageHeader from "@/components/layout/page-header";

export const metadata = {
  title: "Reporte de Asistencia",
  description:
    "Visualiza y exporta el reporte detallado de asistencia por grupo, materia y rango de fechas.",
};

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AttendanceReportPage({ searchParams }: Props) {
  // 1. Sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const role = session.user.role as Role;

  // 2. Permiso
  if (!can(role, "reportes.view")) redirect("/dashboard");

  // 3. Leer searchParams
  const sp = await searchParams;

  const filters = {
    dateFrom: (sp.dateFrom as string) ?? undefined,
    dateTo: (sp.dateTo as string) ?? undefined,
    groupId: (sp.groupId as string) ?? undefined,
    subjectId: (sp.subjectId as string) ?? undefined,
    status: (sp.status as string) ?? undefined,
    institutionId: (sp.institutionId as string) ?? undefined,
    page: sp.page ? Number(sp.page) : 1,
    pageSize: 20,
  };

  // Cargar opciones de filtros en servidor (server-only)
  const filterOptions = await getFilterOptions();

  return (
    <div className="flex h-full flex-col gap-6">
      <ReportBreadcrumb currentLabel="Asistencia" />
      <PageHeader
        title="Reporte de Asistencia"
        description="Consulta detallada de asistencia por grupo, materia y rango de fechas."
      />

      <div className="flex-1 min-h-0">
        <Suspense fallback={<AttendanceSkeleton />}>
          <AttendanceReportView
            filters={filters}
            userRole={role}
            initialFilterOptions={{
              groups: filterOptions.groups,
              subjects: filterOptions.subjects,
              institutions: filterOptions.institutions,
            }}
          />
        </Suspense>
      </div>
    </div>
  );
}

function AttendanceSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  );
}
