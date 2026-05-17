// app/(dashboard)/reportes/matriculas/page.tsx
// Server Component: lee searchParams, llama a la server action, pasa datos al view client.

import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import type { Role } from "@prisma/client";
import EnrollmentReportView from "@/features/reportes/components/enrollment-report-view";
import ReportBreadcrumb from "@/features/reportes/components/report-breadcrumb";
import { getFilterOptions } from "@/features/reportes/utils/filter-options";
import Skeleton from "@/components/ui/skeleton";
import PageHeader from "@/components/layout/page-header";

export const metadata = {
  title: "Reporte de Matrículas",
  description:
    "Visualiza y exporta el reporte de matrículas por año escolar, grupo y estado.",
};

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function EnrollmentReportPage({ searchParams }: Props) {
  // 1. Sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const role = session.user.role as Role;

  // 2. Permiso
  if (!can(role, "reportes.view")) redirect("/dashboard");

  // 3. Leer searchParams
  const sp = await searchParams;

  const filters = {
    schoolYearId: (sp.schoolYearId as string) ?? undefined,
    groupId: (sp.groupId as string) ?? undefined,
    status: (sp.status as string) ?? undefined,
    institutionId: (sp.institutionId as string) ?? undefined,
    page: sp.page ? Number(sp.page) : 1,
    pageSize: 20,
  };

  // Cargar opciones de filtros en servidor (server-only)
  const filterOptions = await getFilterOptions();

  return (
    <div className="flex h-full flex-col gap-6">
      <ReportBreadcrumb currentLabel="Matrículas" />
      <PageHeader
        title="Reporte de Matrículas"
        description="Consulta el estado de matrículas por año escolar, grupo y estado."
      />

      <div className="flex-1 min-h-0">
        <Suspense fallback={<EnrollmentSkeleton />}>
          <EnrollmentReportView
            filters={filters}
            userRole={role}
            initialFilterOptions={{
              groups: filterOptions.groups,
              schoolYears: filterOptions.schoolYears,
              institutions: filterOptions.institutions,
            }}
          />
        </Suspense>
      </div>
    </div>
  );
}

function EnrollmentSkeleton() {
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
