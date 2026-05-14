import PageHeader from "@/components/layout/page-header";
import AsignacionesTableSkeleton from "@/features/asignaciones/components/asignaciones-table-skeleton";
import AsignacionesCardsSkeleton from "@/features/asignaciones/components/asignaciones-cards-skeleton";

export default function AsignacionesLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Asignaciones"
        description="Gestiona qué profesor dicta cada materia por grupo"
      />
      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <div className="h-9" />
      </div>
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="lg:hidden">
          <AsignacionesCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <AsignacionesTableSkeleton />
        </div>
      </div>
    </div>
  );
}
