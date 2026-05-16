import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import PageHeader from "@/components/layout/page-header";
import { ActorLike, can } from "@/lib/permissions";
import { Prisma, Role } from "@prisma/client";
import { institutionScope, isSuperAdmin } from "@/lib/helpers/scope";
import { prisma } from "@/lib/db/prisma";
import UsuariosHeaderActions from "@/features/usuarios/components/usuarios-header-actions";
import UsuariosFilters from "@/features/usuarios/components/usuarios-filters";
import UsuariosEmpty from "@/features/usuarios/components/usuarios-empty";
import UsuariosCards from "@/features/usuarios/components/usuarios-cards";
import UsuariosTable from "@/features/usuarios/components/usuarios-table";
import Pagination from "@/components/ui/pagination";
import UsuarioCreateDialog from "@/features/usuarios/components/usuario-create-dialog";
import UsuarioEditDialog from "@/features/usuarios/components/usuario-edit-dialog";
import UsuarioToggleDialog from "@/features/usuarios/components/usuario-toggle-dialog";

const PAGE_SIZE = 20;

interface UsuariosPageProps {
  searchParams: Promise<{
    search?: string;
    rol?: string;
    estado?: string;
    institucion?: string;
    page?: string;
  }>;
}

export default async function UsuariosPage({
  searchParams,
}: UsuariosPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });

  // 1. Validación de autenticación
  if (!session?.user) {
    redirect("/login");
  }

  // 2. Validación de permiso
  const userRole = session.user.role as Role;
  if (!can(userRole, "usuarios.view")) {
    redirect("/"); // o a una página de "403 - Sin permisos"
  }

  const userScope = {
    role: userRole,
    institutionId: session.user.institutionId ?? null,
  };

  const currentUser: ActorLike = {
    id: session.user.id,
    role: session.user.role as Role,
    institutionId: session.user.institutionId as string | null,
  };

  const params = await searchParams;
  const searchTerm = params.search?.trim() ?? "";
  const rolFilter = params.rol ?? "all";
  const estadoFilter = params.estado ?? "active";
  const institucionFilter = params.institucion ?? "all";
  const requestedPage = Math.max(1, Number(params.page) || 1);

  // 3. Construir WHERE con scope automático
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    role: { not: "ESTUDIANTE" },
    ...institutionScope(
      userScope,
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

  if (rolFilter !== "all") {
    where.role = rolFilter as Role;
  }

  if (estadoFilter === "active") where.active = true;
  else if (estadoFilter === "inactive") where.active = false;

  // 4. Queries
  const userIsSuperAdmin = isSuperAdmin(userScope);

  const [totalCount, usuarios, instituciones] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: { institution: { select: { id: true, name: true } } },
      orderBy: [{ role: "asc" }, { lastname: "asc" }],
      skip: (requestedPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    userIsSuperAdmin
      ? prisma.institution.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const hasFilters = Boolean(
    searchTerm ||
    rolFilter !== "all" ||
    estadoFilter !== "active" ||
    institucionFilter !== "all",
  );

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Usuarios"
        description="Gestiona los profesores y coordinadores del sistema"
        action={can(userRole, "usuarios.create") ? <UsuariosHeaderActions /> : undefined}
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <UsuariosFilters
          isSuperAdmin={userIsSuperAdmin}
          instituciones={instituciones}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        {usuarios.length === 0 ? (
          <UsuariosEmpty hasFilters={hasFilters} />
        ) : (
          <>
            <div className="lg:hidden">
              <UsuariosCards usuarios={usuarios} currentUser={currentUser} />
            </div>
            <div className="hidden lg:block">
              <UsuariosTable usuarios={usuarios} currentUser={currentUser} />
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

      <UsuarioCreateDialog
        isSuperAdmin={userIsSuperAdmin}
        instituciones={instituciones}
      />
      <UsuarioEditDialog
        isSuperAdmin={userIsSuperAdmin}
        instituciones={instituciones}
      />
      <UsuarioToggleDialog />
    </div>
  );
}
