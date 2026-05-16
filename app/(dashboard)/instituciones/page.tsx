import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db/prisma";
import { Prisma, type Role } from "@prisma/client";
import PageHeader from "@/components/layout/page-header";
import Pagination from "@/components/ui/pagination";
import InstitucionesFilters from "@/features/instituciones/components/instituciones-filters";
import InstitucionesEmpty from "@/features/instituciones/components/instituciones-empty";
import InstitucionesTable from "@/features/instituciones/components/instituciones-table";
import InstitucionesCards from "@/features/instituciones/components/instituciones-cards";
import InstitucionesHeaderActions from "@/features/instituciones/components/instituciones-header-actions";
import InstitucionCreateDialog from "@/features/instituciones/components/institucion-create-dialog";
import InstitucionEditDialog from "@/features/instituciones/components/institucion-edit-dialog";
import InstitucionToggleDialog from "@/features/instituciones/components/institucion-toggle-dialog";
import InstitucionDeleteDialog from "@/features/instituciones/components/institucion-delete-dialog";

const PAGE_SIZE = 20;

interface InstitucionesPageProps {
  searchParams: Promise<{
    search?: string;
    estado?: string;
    page?: string;
  }>;
}

export default async function InstitucionesPage({
  searchParams,
}: InstitucionesPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  // 1. Validación de autenticación
  if (!session?.user) {
    redirect("/login");
  }

  // 2. Validación de permiso (solo SUPER_ADMIN)
  const userRole = session.user.role as Role;
  if (!can(userRole, "instituciones.view")) {
    redirect("/");
  }

  const params = await searchParams;
  const searchTerm = params.search?.trim() ?? "";
  const estadoFilter = params.estado ?? "active";
  const requestedPage = Math.max(1, Number(params.page) || 1);

  // 3. Construir WHERE
  const where: Prisma.InstitutionWhereInput = {
    deletedAt: null,
  };

  if (searchTerm) {
    where.OR = [
      { name: { contains: searchTerm, mode: "insensitive" } },
      { slug: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  if (estadoFilter === "active") where.active = true;
  else if (estadoFilter === "inactive") where.active = false;

  // 4. Queries
  const [totalCount, instituciones] = await Promise.all([
    prisma.institution.count({ where }),
    prisma.institution.findMany({
      where,
      include: {
        users: {
          where: { role: "ADMIN" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { name: true, lastname: true, email: true, deletedAt: true },
        },
        _count: { select: { users: true } },
      },
      orderBy: { name: "asc" },
      skip: (requestedPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(searchTerm || estadoFilter !== "active");

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Instituciones"
        description="Colegios registrados en la plataforma"
        action={can(userRole, "instituciones.manage") ? <InstitucionesHeaderActions /> : undefined}
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <InstitucionesFilters />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        {instituciones.length === 0 ? (
          <InstitucionesEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <InstitucionesCards instituciones={instituciones} />
            </div>
            <div className="hidden lg:block">
              <InstitucionesTable instituciones={instituciones} />
            </div>
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-border-subtle px-6 py-3">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalCount}
          itemsPerPage={PAGE_SIZE}
        />
      </div>

      {/* Diálogos */}
      <InstitucionCreateDialog />
      <InstitucionEditDialog />
      <InstitucionToggleDialog />
      <InstitucionDeleteDialog />
    </div>
  );
}
