import PageHeader from "@/components/layout/page-header";
import AniosTableSkeleton from "@/features/anios/components/anios-table-skeleton";
import AniosCardsSkeleton from "@/features/anios/components/anios-cards-skeleton";

export default function AniosLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Años escolares"
        description="Gestiona los ciclos lectivos de la institución"
      />
      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <div className="h-9" />
      </div>
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="lg:hidden">
          <AniosCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <AniosTableSkeleton />
        </div>
      </div>
    </div>
  );
}
