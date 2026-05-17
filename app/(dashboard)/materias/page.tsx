import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import PageHeader from "@/components/layout/page-header";
import { ActorLike, can } from "@/lib/permissions";
import { Prisma, Role } from "@prisma/client";
import { institutionScope, isSuperAdmin } from "@/lib/helpers/scope";
import { prisma } from "@/lib/db/prisma";
import MateriasHeaderActions from "@/features/materias/components/materias-header-actions";
import MateriasFilters from "@/features/materias/components/materias-filters";
import MateriasEmpty from "@/features/materias/components/materias-empty";
import MateriasCards from "@/features/materias/components/materias-cards";
import MateriasTable from "@/features/materias/components/materias-table";
import Pagination from "@/components/ui/pagination";
import MateriaCreateDialog from "@/features/materias/components/materia-create-dialog";
import MateriaEditDialog from "@/features/materias/components/materia-edit-dialog";
import MateriaToggleDialog from "@/features/materias/components/materia-toggle-dialog";
import MateriaDeleteDialog from "@/features/materias/components/materia-delete-dialog";

const PAGE_SIZE = 20;

interface MateriasPageProps {
  searchParams: Promise<{
    search?: string;
    estado?: string;
    institucion?: string;
    page?: string;
  }>;
}

export default async function MateriasPage({
  searchParams,
}: MateriasPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "materias.view")) redirect("/dashboard");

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
  const where: Prisma.SubjectWhereInput = {
    deletedAt: null,
    ...institutionScope(
      actor,
      institucionFilter !== "all" ? institucionFilter : undefined,
    ),
  };

  if (searchTerm) {
    where.OR = [
      { name: { contains: searchTerm, mode: "insensitive" } },
      { code: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  if (estadoFilter === "active") where.active = true;
  else if (estadoFilter === "inactive") where.active = false;

  const [totalCount, materias, instituciones] = await Promise.all([
    prisma.subject.count({ where }),
    prisma.subject.findMany({
      where,
      include: {
        institution: { select: { id: true, name: true } },
        _count: { select: { assignments: true } },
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
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(
    searchTerm || estadoFilter !== "active" || institucionFilter !== "all",
  );

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Materias"
        description="Gestiona las materias del colegio"
        action={
          can(userRole, "materias.create") ? (
            <MateriasHeaderActions />
          ) : undefined
        }
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <MateriasFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={instituciones}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        {materias.length === 0 ? (
          <MateriasEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <MateriasCards materias={materias} currentUser={actor} />
            </div>
            <div className="hidden lg:block">
              <MateriasTable
                materias={materias}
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
          itemName="materia"
        />
      </div>

      <MateriaCreateDialog
        isSuperAdmin={userIsSuperAdmin}
        instituciones={instituciones}
      />
      <MateriaEditDialog materias={materias} />
      <MateriaToggleDialog />
      <MateriaDeleteDialog />
    </div>
  );
}
