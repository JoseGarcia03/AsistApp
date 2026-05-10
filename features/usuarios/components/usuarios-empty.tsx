import { Users2, Search } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import UsuariosHeaderActions from "./usuarios-header-actions";

interface UsuariosEmptyProps {
  hasFilters: boolean;
}

export default function UsuariosEmpty({ hasFilters }: UsuariosEmptyProps) {
  if (hasFilters) {
    return (
      <EmptyState
        icon={Search}
        title="Sin resultados"
        description="No encontramos usuarios con los filtros aplicados. Probá ajustar la búsqueda o limpiar los filtros."
      />
    );
  }

  return (
    <EmptyState
      icon={Users2}
      title="Aún no hay usuarios"
      description="Comienza creando el primer usuario del sistema. Podés agregar coordinadores, profesores y administradores."
      action={<UsuariosHeaderActions />}
    />
  );
}
