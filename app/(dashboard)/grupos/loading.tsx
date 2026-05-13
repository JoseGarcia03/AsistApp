import PageHeader from "@/components/layout/page-header";
import GruposTableSkeleton from "@/features/grupos/components/grupos-table-skeleton";
import GruposCardsSkeleton from "@/features/grupos/components/grupos-cards-skeleton";

export default function GruposLoading() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Grupos"
        description="Gestiona los grupos del colegio"
      />
      <div className="shrink-0 border-b border-border-subtle px-6 py-3">
        <div className="h-9" />
      </div>
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="lg:hidden">
          <GruposCardsSkeleton />
        </div>
        <div className="hidden lg:block">
          <GruposTableSkeleton />
        </div>
      </div>
    </div>
  );
}
