import PageHeader from "@/components/layout/page-header";
import Skeleton from "@/components/ui/skeleton";
import MatriculasCardsSkeleton from "@/features/matriculas/components/matriculas-cards-skeleton";
import MatriculasTableSkeleton from "@/features/matriculas/components/matriculas-table-skeleton";

export default function GrupoMatriculasLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Matriculas"
        description="Panel de alumnos matriculados en este grupo"
        action={<Skeleton className="h-9 w-44" />}
      />

      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <Skeleton className="h-9 w-72" />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="lg:hidden">
          <MatriculasCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <MatriculasTableSkeleton />
        </div>
      </div>
    </div>
  );
}
