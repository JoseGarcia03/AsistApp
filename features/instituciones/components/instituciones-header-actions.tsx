"use client";

import { Plus } from "lucide-react";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";

export default function InstitucionesHeaderActions() {
  const nuevoDialog = useDialogParam("nuevo");

  return (
    <button
      type="button"
      onClick={() => nuevoDialog.open()}
      className="btn-primary"
    >
      <Plus size={16} aria-hidden="true" />
      <span>Registrar institución</span>
    </button>
  );
}
