import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import PageHeader from "@/components/layout/page-header";
import { ActorLike, can } from "@/lib/permissions";
import { Prisma, Role } from "@prisma/client";
import { institutionScope, isSuperAdmin } from "@/lib/helpers/scope";
import { prisma } from "@/lib/db/prisma";
import AlumnosHeaderActions from "@/features/alumnos/components/alumnos-header-actions";
import AlumnosFilters from "@/features/alumnos/components/alumnos-filters";
import AlumnosEmpty from "@/features/alumnos/components/alumnos-empty";
import AlumnosCards from "@/features/alumnos/components/alumnos-cards";
import AlumnosTable from "@/features/alumnos/components/alumnos-table";
import Pagination from "@/components/ui/pagination";
import AlumnoCreateDialog from "@/features/alumnos/components/alumno-create-dialog";
import AlumnoEditDialog from "@/features/alumnos/components/alumno-edit-dialog";
import AlumnoToggleDialog from "@/features/alumnos/components/alumno-toggle-dialog";
import AlumnoDeleteDialog from "@/features/alumnos/components/alumno-delete-dialog";

const PAGE_SIZE = 20;

interface Props {
  searchParams: Promise<{
    search?: string;
    estado?: string;
    institucion?: string;
    page?: string;
  }>;
}

export default async function AlumnosPage({ searchParams }: Props) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "alumnos.view")) redirect("/dashboard");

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

  const where: Prisma.UserWhereInput = {
    role: "ESTUDIANTE",
    deletedAt: null,
    ...institutionScope(
      actor,
      institucionFilter !== "all" ? institucionFilter : undefined,
    ),
  };

  if (searchTerm) {
    where.OR = [
      { name: { contains: searchTerm, mode: "insensitive" } },
      { lastname: { contains: searchTerm, mode: "insensitive" } },
      { email: { contains: searchTerm, mode: "insensitive" } },
      { document: { contains: searchTerm } },
    ];
  }

  if (estadoFilter === "active") where.active = true;
  else if (estadoFilter === "inactive") where.active = false;

  const [totalCount, alumnos, instituciones] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: {
        institution: { select: { id: true, name: true } },
        _count: { select: { enrollments: true } },
      },
      orderBy: [{ lastname: "asc" }, { name: "asc" }],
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
        title="Alumnos"
        description="Gestiona los estudiantes de la institución"
        action={
          can(userRole, "alumnos.create") ? (
            <AlumnosHeaderActions />
          ) : undefined
        }
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <AlumnosFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={instituciones}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        {alumnos.length === 0 ? (
          <AlumnosEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <AlumnosCards alumnos={alumnos} currentUser={actor} />
            </div>
            <div className="hidden lg:block">
              <AlumnosTable
                alumnos={alumnos}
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
        />
      </div>

      <AlumnoCreateDialog isSuperAdmin={userIsSuperAdmin} instituciones={instituciones} />
      <AlumnoEditDialog isSuperAdmin={userIsSuperAdmin} instituciones={instituciones} />
      <AlumnoToggleDialog />
      <AlumnoDeleteDialog />
    </div>
  );
}
