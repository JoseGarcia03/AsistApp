import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { institutionScope, isSuperAdmin } from "@/lib/helpers/scope";
import { can, type ActorLike } from "@/lib/permissions";
import PageHeader from "@/components/layout/page-header";
import Pagination from "@/components/ui/pagination";
import MatriculasHeaderActions from "@/features/matriculas/components/matriculas-header-actions";
import MatriculasFilters from "@/features/matriculas/components/matriculas-filters";
import MatriculasEmpty from "@/features/matriculas/components/matriculas-empty";
import MatriculasCards from "@/features/matriculas/components/matriculas-cards";
import MatriculasTable from "@/features/matriculas/components/matriculas-table";
import MatriculaCreateDialog from "@/features/matriculas/components/matricula-create-dialog";
import MatriculaTransferDialog from "@/features/matriculas/components/matricula-transfer-dialog";
import MatriculaWithdrawDialog from "@/features/matriculas/components/matricula-withdraw-dialog";

const PAGE_SIZE = 20;

interface MatriculasPageProps {
  searchParams: Promise<{
    search?: string;
    estado?: string;
    anio?: string;
    grupo?: string;
    alumno?: string;
    institucion?: string;
    page?: string;
  }>;
}

export default async function MatriculasPage({ searchParams }: MatriculasPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const userRole = session.user.role as Role;
  if (!can(userRole, "matriculas.view")) redirect("/dashboard");

  const actor: ActorLike = {
    id: session.user.id,
    role: userRole,
    institutionId: session.user.institutionId as string | null,
  };

  const userIsSuperAdmin = isSuperAdmin(actor);
  const params = await searchParams;

  const searchTerm = params.search?.trim() ?? "";
  const estadoFilter = params.estado ?? "active";
  const anioFilter = params.anio ?? "all";
  const grupoFilter = params.grupo ?? "all";
  const alumnoFilter = params.alumno ?? "all";
  const institucionFilter = params.institucion ?? "all";
  const requestedPage = Math.max(1, Number(params.page) || 1);

  const baseScope = institutionScope(
    actor,
    institucionFilter !== "all" ? institucionFilter : undefined,
  );

  const where: Prisma.EnrollmentWhereInput = {
    ...baseScope,
  };

  if (anioFilter !== "all") where.schoolYearId = anioFilter;
  if (grupoFilter !== "all") where.groupId = grupoFilter;
  if (alumnoFilter !== "all") where.studentId = alumnoFilter;

  if (estadoFilter === "active") where.status = "ACTIVE";
  else if (estadoFilter === "withdrawn") where.status = "WITHDRAWN";

  if (searchTerm) {
    where.OR = [
      { student: { name: { contains: searchTerm, mode: "insensitive" } } },
      { student: { lastname: { contains: searchTerm, mode: "insensitive" } } },
      { student: { document: { contains: searchTerm } } },
      { group: { name: { contains: searchTerm, mode: "insensitive" } } },
      { schoolYear: { name: { contains: searchTerm, mode: "insensitive" } } },
    ];
  }

  const [
    totalCount,
    matriculas,
    instituciones,
    anios,
    grupos,
    alumnos,
    createAnios,
    createGrupos,
    createAlumnos,
    existingEnrollments,
    assignments,
  ] = await Promise.all([
    prisma.enrollment.count({ where }),
    prisma.enrollment.findMany({
      where,
      include: {
        institution: { select: { id: true, name: true } },
        schoolYear: { select: { id: true, name: true, active: true } },
        group: { select: { id: true, name: true, active: true } },
        student: {
          select: {
            id: true,
            name: true,
            lastname: true,
            email: true,
            document: true,
            active: true,
          },
        },
      },
      orderBy: [
        { schoolYear: { name: "desc" } },
        { group: { name: "asc" } },
        { student: { lastname: "asc" } },
      ],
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
      where: { deletedAt: null, ...baseScope },
      select: { id: true, name: true, institutionId: true },
      orderBy: { name: "desc" },
    }),
    prisma.group.findMany({
      where: { deletedAt: null, ...baseScope },
      select: { id: true, name: true, institutionId: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: {
        role: "ESTUDIANTE",
        deletedAt: null,
        ...baseScope,
      },
      select: { id: true, name: true, lastname: true, institutionId: true },
      orderBy: [{ lastname: "asc" }, { name: "asc" }],
    }),
    prisma.schoolYear.findMany({
      where: { deletedAt: null, ...baseScope },
      select: { id: true, name: true, institutionId: true },
      orderBy: { name: "desc" },
    }),
    prisma.group.findMany({
      where: { deletedAt: null, active: true, ...baseScope },
      select: { id: true, name: true, institutionId: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: {
        role: "ESTUDIANTE",
        active: true,
        deletedAt: null,
        ...baseScope,
      },
      select: {
        id: true,
        name: true,
        lastname: true,
        document: true,
        institutionId: true,
      },
      orderBy: [{ lastname: "asc" }, { name: "asc" }],
    }),
    prisma.enrollment.findMany({
      where: { ...baseScope },
      select: { schoolYearId: true, studentId: true },
    }),
    prisma.assignment.findMany({
      where: { deletedAt: null, active: true, ...baseScope },
      select: { schoolYearId: true, groupId: true, institutionId: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(
    searchTerm ||
      estadoFilter !== "active" ||
      anioFilter !== "all" ||
      grupoFilter !== "all" ||
      alumnoFilter !== "all" ||
      institucionFilter !== "all",
  );

  const createOptions = {
    actorInstitutionId: actor.institutionId,
    instituciones,
    anios: createAnios,
    grupos: createGrupos,
    alumnos: createAlumnos,
    existingEnrollments,
    assignments,
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Matriculas"
        description="Gestiona las matriculas por ano escolar y grupo"
        action={
          can(userRole, "matriculas.create") ? <MatriculasHeaderActions /> : undefined
        }
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <MatriculasFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={instituciones}
          anios={anios}
          grupos={grupos}
          alumnos={alumnos}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {matriculas.length === 0 ? (
          <MatriculasEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <MatriculasCards matriculas={matriculas} currentUser={actor} />
            </div>
            <div className="hidden lg:block">
              <MatriculasTable
                matriculas={matriculas}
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
          itemName="matrícula"
        />
      </div>

      <MatriculaCreateDialog
        isSuperAdmin={userIsSuperAdmin}
        options={createOptions}
      />
      <MatriculaTransferDialog matriculas={matriculas} grupos={createOptions.grupos} />
      <MatriculaWithdrawDialog matriculas={matriculas} />
    </div>
  );
}
