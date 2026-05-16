import PageHeader from "@/components/layout/page-header";
import Skeleton from "@/components/ui/skeleton";
import InstitucionesCardsSkeleton from "@/features/instituciones/components/instituciones-cards-skeleton";
import InstitucionesTableSkeleton from "@/features/instituciones/components/instituciones-table-skeleton";

export default function InstitucionesLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Instituciones"
        description="Colegios registrados en la plataforma"
        action={<Skeleton className="h-9 w-32" />}
      />

      {/* Filters skeleton */}
      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Skeleton className="h-9 w-full sm:max-w-xs" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <div className="lg:hidden">
          <InstitucionesCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <InstitucionesTableSkeleton />
        </div>
      </div>

      {/* Pagination skeleton */}
      <div className="shrink-0 border-t border-border-subtle px-6 py-3">
        <Skeleton className="h-5 w-48" />
      </div>
    </div>
  );
}
