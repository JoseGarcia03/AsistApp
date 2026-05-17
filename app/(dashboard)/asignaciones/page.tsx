import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import PageHeader from "@/components/layout/page-header";
import { ActorLike, can } from "@/lib/permissions";
import { Prisma, Role } from "@prisma/client";
import { institutionScope, isSuperAdmin } from "@/lib/helpers/scope";
import { prisma } from "@/lib/db/prisma";
import AsignacionesHeaderActions from "@/features/asignaciones/components/asignaciones-header-actions";
import AsignacionesFilters from "@/features/asignaciones/components/asignaciones-filters";
import AsignacionesEmpty from "@/features/asignaciones/components/asignaciones-empty";
import AsignacionesCards from "@/features/asignaciones/components/asignaciones-cards";
import AsignacionesTable from "@/features/asignaciones/components/asignaciones-table";
import Pagination from "@/components/ui/pagination";
import AsignacionCreateDialog from "@/features/asignaciones/components/asignacion-create-dialog";
import AsignacionEditDialog from "@/features/asignaciones/components/asignacion-edit-dialog";
import AsignacionToggleDialog from "@/features/asignaciones/components/asignacion-toggle-dialog";
import AsignacionDeleteDialog from "@/features/asignaciones/components/asignacion-delete-dialog";

const PAGE_SIZE = 20;

interface Props {
  searchParams: Promise<{
    search?: string;
    estado?: string;
    institucion?: string;
    page?: string;
  }>;
}

export default async function AsignacionesPage({ searchParams }: Props) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "asignaciones.view")) redirect("/dashboard");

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

  const where: Prisma.AssignmentWhereInput = {
    deletedAt: null,
    ...institutionScope(
      actor,
      institucionFilter !== "all" ? institucionFilter : undefined,
    ),
  };

  if (searchTerm) {
    where.OR = [
      { group: { name: { contains: searchTerm, mode: "insensitive" } } },
      { subject: { name: { contains: searchTerm, mode: "insensitive" } } },
      { teacher: { name: { contains: searchTerm, mode: "insensitive" } } },
      { teacher: { lastname: { contains: searchTerm, mode: "insensitive" } } },
    ];
  }

  if (estadoFilter === "active") where.active = true;
  else if (estadoFilter === "inactive") where.active = false;

  const [totalCount, asignaciones, instituciones, anios, grupos, materias, profesores, titulares] =
    await Promise.all([
      prisma.assignment.count({ where }),
      prisma.assignment.findMany({
        where,
        include: {
          institution: { select: { id: true, name: true } },
          schoolYear: { select: { id: true, name: true } },
          group: { select: { id: true, name: true } },
          subject: { select: { id: true, name: true, code: true } },
          teacher: {
            select: {
              id: true,
              name: true,
              lastname: true,
              role: true,
              active: true,
            },
          },
          substitutingBase: {
            select: {
              id: true,
              teacher: { select: { id: true, name: true, lastname: true } },
            },
          },
          _count: { select: { attendances: true } },
        },
        orderBy: [{ schoolYear: { name: "desc" } }, { group: { name: "asc" } }],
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
      prisma.schoolYear.findMany({
        where: {
          deletedAt: null,
          active: true,
          ...institutionScope(
            actor,
            institucionFilter !== "all" ? institucionFilter : undefined,
          ),
        },
        select: { id: true, name: true },
        orderBy: { name: "desc" },
      }),
      prisma.group.findMany({
        where: {
          deletedAt: null,
          active: true,
          ...institutionScope(
            actor,
            institucionFilter !== "all" ? institucionFilter : undefined,
          ),
        },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.subject.findMany({
        where: {
          deletedAt: null,
          active: true,
          ...institutionScope(
            actor,
            institucionFilter !== "all" ? institucionFilter : undefined,
          ),
        },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.user.findMany({
        where: {
          role: "PROFESOR",
          active: true,
          deletedAt: null,
          ...institutionScope(
            actor,
            institucionFilter !== "all" ? institucionFilter : undefined,
          ),
        },
        select: { id: true, name: true, lastname: true },
        orderBy: [{ lastname: "asc" }, { name: "asc" }],
      }),
      prisma.assignment.findMany({
        where: {
          deletedAt: null,
          active: true,
          isSubstitute: false,
          ...institutionScope(
            actor,
            institucionFilter !== "all" ? institucionFilter : undefined,
          ),
        },
        select: {
          id: true,
          group: { select: { name: true } },
          subject: { select: { name: true } },
          schoolYear: { select: { name: true } },
          teacher: { select: { name: true, lastname: true } },
        },
        orderBy: [{ schoolYear: { name: "desc" } }, { group: { name: "asc" } }],
      }),
    ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(
    searchTerm || estadoFilter !== "active" || institucionFilter !== "all",
  );

  const formOptions = {
    instituciones,
    anios,
    grupos,
    materias,
    profesores,
    titulares: titulares.map((t) => ({
      id: t.id,
      label: `${t.group.name} - ${t.subject.name} (${t.schoolYear.name}) · ${t.teacher.name} ${t.teacher.lastname}`,
    })),
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Asignaciones"
        description="Gestiona qué profesor dicta cada materia por grupo"
        action={
          can(userRole, "asignaciones.create") ? (
            <AsignacionesHeaderActions />
          ) : undefined
        }
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <AsignacionesFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={instituciones}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        {asignaciones.length === 0 ? (
          <AsignacionesEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <AsignacionesCards asignaciones={asignaciones} currentUser={actor} />
            </div>
            <div className="hidden lg:block">
              <AsignacionesTable
                asignaciones={asignaciones}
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
          itemName="asignación"
          itemNamePlural="asignaciones"
        />
      </div>

      <AsignacionCreateDialog isSuperAdmin={userIsSuperAdmin} options={formOptions} />
      <AsignacionEditDialog asignaciones={asignaciones} options={formOptions} />
      <AsignacionToggleDialog />
      <AsignacionDeleteDialog />
    </div>
  );
}
