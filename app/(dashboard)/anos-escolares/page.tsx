import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import PageHeader from "@/components/layout/page-header";
import { ActorLike, can } from "@/lib/permissions";
import { Prisma, Role } from "@prisma/client";
import { institutionScope, isSuperAdmin } from "@/lib/helpers/scope";
import { prisma } from "@/lib/db/prisma";
import AniosHeaderActions from "@/features/anios/components/anios-header-actions";
import AniosFilters from "@/features/anios/components/anios-filters";
import AniosEmpty from "@/features/anios/components/anios-empty";
import AniosCards from "@/features/anios/components/anios-cards";
import AniosTable from "@/features/anios/components/anios-table";
import Pagination from "@/components/ui/pagination";
import AnioCreateDialog from "@/features/anios/components/anio-create-dialog";
import AnioEditDialog from "@/features/anios/components/anio-edit-dialog";
import AnioToggleDialog from "@/features/anios/components/anio-toggle-dialog";
import AnioDeleteDialog from "@/features/anios/components/anio-delete-dialog";

const PAGE_SIZE = 20;

interface AniosPageProps {
  searchParams: Promise<{
    search?: string;
    estado?: string;
    institucion?: string;
    page?: string;
  }>;
}

export default async function AniosPage({ searchParams }: AniosPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "anios.view")) redirect("/dashboard");

  const actor: ActorLike = {
    id: session.user.id,
    role: userRole,
    institutionId: session.user.institutionId as string | null,
  };

  const userIsSuperAdmin = isSuperAdmin(actor);
  const params = await searchParams;

  const searchTerm = params.search?.trim() ?? "";
  // Default "all": el año activo es uno solo y los inactivos
  // (históricos) son valiosos. Filtrar por activo escondería casi todo.
  const estadoFilter = params.estado ?? "all";
  const institucionFilter = params.institucion ?? "all";
  const requestedPage = Math.max(1, Number(params.page) || 1);

  const where: Prisma.SchoolYearWhereInput = {
    deletedAt: null,
    ...institutionScope(
      actor,
      institucionFilter !== "all" ? institucionFilter : undefined,
    ),
  };

  if (searchTerm) {
    where.name = { contains: searchTerm, mode: "insensitive" };
  }

  if (estadoFilter === "active") where.active = true;
  else if (estadoFilter === "inactive") where.active = false;

  const [totalCount, anios, instituciones] = await Promise.all([
    prisma.schoolYear.count({ where }),
    prisma.schoolYear.findMany({
      where,
      include: {
        institution: { select: { id: true, name: true } },
        _count: { select: { assignments: true, enrollments: true } },
      },
      // Más reciente primero. El activo (uno solo) suele ser el más nuevo.
      orderBy: [{ startDate: "desc" }, { name: "desc" }],
      skip: (requestedPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    userIsSuperAdmin
      ? prisma.institution.findMany({
          where: { deletedAt: null },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(
    searchTerm || estadoFilter !== "all" || institucionFilter !== "all",
  );

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Años escolares"
        description="Gestiona los ciclos lectivos de la institución"
        action={
          can(userRole, "anios.create") ? <AniosHeaderActions /> : undefined
        }
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <AniosFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={instituciones}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        {anios.length === 0 ? (
          <AniosEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <AniosCards anios={anios} currentUser={actor} />
            </div>
            <div className="hidden lg:block">
              <AniosTable
                anios={anios}
                currentUser={actor}
                isSuperAdmin={userIsSuperAdmin}
              />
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
          itemName="año escolar"
          itemNamePlural="años escolares"
        />
      </div>

      <AnioCreateDialog
        isSuperAdmin={userIsSuperAdmin}
        instituciones={instituciones}
      />
      <AnioEditDialog anios={anios} />
      <AnioToggleDialog />
      <AnioDeleteDialog />
    </div>
  );
}
