import PageHeader from "@/components/layout/page-header";
import Skeleton from "@/components/ui/skeleton";
import UsuariosCardsSkeleton from "@/features/usuarios/components/usuarios-cards-skeleton";
import UsuariosTableSkeleton from "@/features/usuarios/components/usuarios-table-skeleton";

export default function UsuariosLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Usuarios"
        description="Gestiona los profesores y coordinadores del sistema"
        action={<Skeleton className="h-9 w-32" />}
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <Skeleton className="h-9 w-64" />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <div className="lg:hidden">
          <UsuariosCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <UsuariosTableSkeleton />
        </div>
      </div>

      <div className="shrink-0 border-t border-border-subtle px-6 py-3">
        <Skeleton className="h-7 w-48" />
      </div>
    </div>
  );
}
