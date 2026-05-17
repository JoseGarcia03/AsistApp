// app/(dashboard)/reportes/auditoria/page.tsx
// Server Component: lee searchParams, verifica sesión y permisos, renderiza view.
// Solo ADMIN y SUPER_ADMIN tienen acceso (COORDINADOR y PROFESOR reciben 403).

import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import type { Role } from "@prisma/client";
import AuditReportView from "@/features/reportes/components/audit-report-view";
import ReportBreadcrumb from "@/features/reportes/components/report-breadcrumb";
import { getFilterOptions } from "@/features/reportes/utils/filter-options";
import Skeleton from "@/components/ui/skeleton";
import PageHeader from "@/components/layout/page-header";

export const metadata = {
  title: "Reporte de Auditoría",
  description:
    "Visualiza y exporta el registro de cambios realizados en el sistema.",
};

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AuditReportPage({ searchParams }: Props) {
  // 1. Sesión
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const role = session.user.role as Role;

  // 2. Permiso
  if (!can(role, "reportes.view")) redirect("/dashboard");

  // Extra check: solo ADMIN o SUPER_ADMIN para auditoría
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  // 3. Leer searchParams
  const sp = await searchParams;

  const filters = {
    userId: (sp.userId as string) ?? undefined,
    model: (sp.model as string) ?? undefined,
    action: (sp.action as string) ?? undefined,
    dateFrom: (sp.dateFrom as string) ?? undefined,
    dateTo: (sp.dateTo as string) ?? undefined,
    institutionId: (sp.institutionId as string) ?? undefined,
    page: sp.page ? Number(sp.page) : 1,
    pageSize: 20,
  };

  // Cargar opciones de filtros en servidor (server-only)
  const filterOptions = await getFilterOptions();

  return (
    <div className="flex h-full flex-col gap-6">
      <ReportBreadcrumb currentLabel="Auditoría" />
      <PageHeader
        title="Reporte de Auditoría"
        description="Registro de cambios realizados en el sistema. Solo visible para administradores."
      />

      <div className="flex-1 min-h-0">
        <Suspense fallback={<AuditSkeleton />}>
          <AuditReportView
            filters={filters}
            userRole={role}
            initialFilterOptions={{
              institutions: filterOptions.institutions,
            }}
          />
        </Suspense>
      </div>
    </div>
  );
}

function AuditSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  );
}
