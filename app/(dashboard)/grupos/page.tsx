import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import PageHeader from "@/components/layout/page-header";
import { ActorLike, can } from "@/lib/permissions";
import { Prisma, Role } from "@prisma/client";
import { institutionScope, isSuperAdmin } from "@/lib/helpers/scope";
import { prisma } from "@/lib/db/prisma";
import GruposHeaderActions from "@/features/grupos/components/grupos-header-actions";
import GruposFilters from "@/features/grupos/components/grupos-filters";
import GruposEmpty from "@/features/grupos/components/grupos-empty";
import GruposCards from "@/features/grupos/components/grupos-cards";
import GruposTable from "@/features/grupos/components/grupos-table";
import Pagination from "@/components/ui/pagination";
import GrupoCreateDialog from "@/features/grupos/components/grupo-create-dialog";
import GrupoEditDialog from "@/features/grupos/components/grupo-edit-dialog";
import GrupoToggleDialog from "@/features/grupos/components/grupo-toggle-dialog";
import GrupoDeleteDialog from "@/features/grupos/components/grupo-delete-dialog";

const PAGE_SIZE = 20;

interface GruposPageProps {
  searchParams: Promise<{
    search?: string;
    estado?: string;
    institucion?: string;
    page?: string;
  }>;
}

export default async function GruposPage({ searchParams }: GruposPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "grupos.view")) redirect("/dashboard");

  const actor: ActorLike = {
    id: session.user.id,
    role: userRole,
    institutionId: session.user.institutionId as string | null,
  };

  const userIsSuperAdmin = isSuperAdmin(actor);
  const params = await searchParams;

  const searchTerm = params.search?.trim() ?? "";
  const estadoFilter = params.estado ?? "active";
  const institucionFilter = params.institucion ?? "all";
  const requestedPage = Math.max(1, Number(params.page) || 1);

  // WHERE con scope automático
  const where: Prisma.GroupWhereInput = {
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

  const [totalCount, grupos, instituciones, profesores] = await Promise.all([
    prisma.group.count({ where }),
    prisma.group.findMany({
      where,
      include: {
        institution: { select: { id: true, name: true } },
        director: { select: { id: true, name: true, lastname: true } },
        _count: { select: { assignments: true, enrollments: true } },
      },
      orderBy: { name: "asc" },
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
    // Solo PROFESOR activos del scope correspondiente
    prisma.user.findMany({
      where: {
        role: "PROFESOR",
        active: true,
        deletedAt: null,
        ...institutionScope(actor),
      },
      select: { id: true, name: true, lastname: true },
      orderBy: [{ lastname: "asc" }, { name: "asc" }],
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(
    searchTerm || estadoFilter !== "active" || institucionFilter !== "all",
  );

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Grupos"
        description="Gestiona los grupos del colegio"
        action={
          can(userRole, "grupos.create") ? <GruposHeaderActions /> : undefined
        }
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <GruposFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={instituciones}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        {grupos.length === 0 ? (
          <GruposEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <GruposCards grupos={grupos} currentUser={actor} />
            </div>
            <div className="hidden lg:block">
              <GruposTable
                grupos={grupos}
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
          itemName="grupo"
        />
      </div>

      <GrupoCreateDialog
        isSuperAdmin={userIsSuperAdmin}
        instituciones={instituciones}
        profesores={profesores}
      />
      <GrupoEditDialog grupos={grupos} profesores={profesores} />
      <GrupoToggleDialog />
      <GrupoDeleteDialog />
    </div>
  );
}
