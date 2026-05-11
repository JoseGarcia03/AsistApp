"use client";

import { Pencil } from "lucide-react";
import { RowActions, RowAction } from "@/components/ui/row-actions";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import type { InstitutionRow } from "../types";

interface InstitucionRowMenuProps {
  institucion: InstitutionRow;
}

export default function InstitucionRowMenu({
  institucion,
}: InstitucionRowMenuProps) {
  const editarDialog = useDialogParam("editar");

  return (
    <RowActions ariaLabel={`Acciones para ${institucion.name}`}>
      <RowAction
        icon={Pencil}
        onClick={() => editarDialog.open(institucion.id)}
      >
        Editar
      </RowAction>
    </RowActions>
  );
}
