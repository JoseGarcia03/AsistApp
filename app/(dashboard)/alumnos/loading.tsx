import PageHeader from "@/components/layout/page-header";
import Skeleton from "@/components/ui/skeleton";
import AlumnosCardsSkeleton from "@/features/alumnos/components/alumnos-cards-skeleton";
import AlumnosTableSkeleton from "@/features/alumnos/components/alumnos-table-skeleton";

export default function AlumnosLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Alumnos"
        description="Gestiona los estudiantes de la institución"
        action={<Skeleton className="h-9 w-32" />}
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <Skeleton className="h-9 w-64" />
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <div className="lg:hidden">
          <AlumnosCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <AlumnosTableSkeleton />
        </div>
      </div>

      <div className="shrink-0 border-t border-border-subtle px-6 py-3">
        <Skeleton className="h-7 w-48" />
      </div>
    </div>
  );
}
