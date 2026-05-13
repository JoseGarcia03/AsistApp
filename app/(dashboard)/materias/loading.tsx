import PageHeader from "@/components/layout/page-header";
import MateriasTableSkeleton from "@/features/materias/components/materias-table-skeleton";
import MateriasCardsSkeleton from "@/features/materias/components/materias-cards-skeleton";

export default function MateriasLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Materias"
        description="Gestiona las materias del colegio"
      />
      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <div className="h-9" />
      </div>
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="lg:hidden">
          <MateriasCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <MateriasTableSkeleton />
        </div>
      </div>
    </div>
  );
}
