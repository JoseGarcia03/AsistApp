import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { can, type ActorLike } from "@/lib/permissions";
import { isSuperAdmin } from "@/lib/helpers/scope";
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

interface GrupoMatriculasPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    search?: string;
    estado?: string;
    anio?: string;
    alumno?: string;
    page?: string;
  }>;
}

export default async function GrupoMatriculasPage({
  params,
  searchParams,
}: GrupoMatriculasPageProps) {
  const { id: groupId } = await params;

  if (!/^[a-f\d]{24}$/i.test(groupId)) {
    redirect("/grupos");
  }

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

  const group = await prisma.group.findUnique({
    where: { id: groupId, deletedAt: null },
    select: {
      id: true,
      name: true,
      active: true,
      institutionId: true,
      institution: { select: { id: true, name: true } },
    },
  });

  if (!group) redirect("/grupos");

  if (actor.role !== "SUPER_ADMIN" && actor.institutionId !== group.institutionId) {
    redirect("/grupos");
  }

  const paramsData = await searchParams;

  const searchTerm = paramsData.search?.trim() ?? "";
  const estadoFilter = paramsData.estado ?? "active";
  const anioFilter = paramsData.anio ?? "all";
  const alumnoFilter = paramsData.alumno ?? "all";
  const requestedPage = Math.max(1, Number(paramsData.page) || 1);

  const where: Prisma.EnrollmentWhereInput = {
    institutionId: group.institutionId,
    groupId: group.id,
  };

  if (anioFilter !== "all") where.schoolYearId = anioFilter;
  if (alumnoFilter !== "all") where.studentId = alumnoFilter;

  if (estadoFilter === "active") where.status = "ACTIVE";
  else if (estadoFilter === "withdrawn") where.status = "WITHDRAWN";

  if (searchTerm) {
    where.OR = [
      { student: { name: { contains: searchTerm, mode: "insensitive" } } },
      { student: { lastname: { contains: searchTerm, mode: "insensitive" } } },
      { student: { document: { contains: searchTerm } } },
      { schoolYear: { name: { contains: searchTerm, mode: "insensitive" } } },
    ];
  }

  const [
    totalCount,
    matriculas,
    anios,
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
        { student: { lastname: "asc" } },
      ],
      skip: (requestedPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.schoolYear.findMany({
      where: { deletedAt: null, institutionId: group.institutionId },
      select: { id: true, name: true, institutionId: true },
      orderBy: { name: "desc" },
    }),
    prisma.user.findMany({
      where: {
        role: "ESTUDIANTE",
        deletedAt: null,
        institutionId: group.institutionId,
      },
      select: { id: true, name: true, lastname: true, institutionId: true },
      orderBy: [{ lastname: "asc" }, { name: "asc" }],
    }),
    prisma.schoolYear.findMany({
      where: { deletedAt: null, institutionId: group.institutionId },
      select: { id: true, name: true, institutionId: true },
      orderBy: { name: "desc" },
    }),
    prisma.group.findMany({
      where: {
        deletedAt: null,
        active: true,
        institutionId: group.institutionId,
      },
      select: { id: true, name: true, institutionId: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: {
        role: "ESTUDIANTE",
        active: true,
        deletedAt: null,
        institutionId: group.institutionId,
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
      where: { institutionId: group.institutionId },
      select: { schoolYearId: true, studentId: true },
    }),
    prisma.assignment.findMany({
      where: {
        deletedAt: null,
        active: true,
        institutionId: group.institutionId,
      },
      select: { schoolYearId: true, groupId: true, institutionId: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(
    searchTerm || estadoFilter !== "active" || anioFilter !== "all" || alumnoFilter !== "all",
  );

  const createOptions = {
    actorInstitutionId: actor.institutionId,
    instituciones: group.institution ? [group.institution] : [],
    anios: createAnios,
    grupos: createGrupos,
    alumnos: createAlumnos,
    existingEnrollments,
    assignments,
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title={`Matriculas - ${group.name}`}
        description="Panel de alumnos matriculados en este grupo"
        action={
          can(userRole, "matriculas.create") ? (
            <MatriculasHeaderActions label="Matricular en este grupo" />
          ) : undefined
        }
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <MatriculasFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={group.institution ? [group.institution] : []}
          anios={anios}
          grupos={[{ id: group.id, name: group.name, institutionId: group.institutionId }]}
          alumnos={alumnos}
          hideGroupFilter
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {matriculas.length === 0 ? (
          <MatriculasEmpty
            hasFilters={hasFilters}
            createHref="?matricular=true"
            clearHref={`/grupos/${group.id}`}
          />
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
        lockedInstitutionId={group.institutionId}
        lockedGroupId={group.id}
      />
      <MatriculaTransferDialog matriculas={matriculas} grupos={createOptions.grupos} />
      <MatriculaWithdrawDialog matriculas={matriculas} />
    </div>
  );
}
