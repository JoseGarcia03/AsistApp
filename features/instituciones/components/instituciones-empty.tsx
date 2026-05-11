import { Building2, Search } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";

interface InstitucionesEmptyProps {
  hasFilters: boolean;
}

export default function InstitucionesEmpty({
  hasFilters,
}: InstitucionesEmptyProps) {
  if (hasFilters) {
    return (
      <EmptyState
        icon={Search}
        title="Sin resultados"
        description="No encontramos instituciones con los filtros aplicados. Probá ajustar la búsqueda o limpiar los filtros."
      />
    );
  }

  return (
    <EmptyState
      icon={Building2}
      title="Aún no hay instituciones"
      description="Cuando los colegios se registren, aparecerán aquí. También podés registrar una institución manualmente."
    />
  );
}
