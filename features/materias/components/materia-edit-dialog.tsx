"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import MateriaEditForm from "./materia-edit-form";
import type { MateriaUpdateInput } from "@/lib/schemas/materia-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { updateMateriaAction } from "../actions/update-materia";
import { feedback } from "@/lib/helpers/feedback-toast";
import type { MateriaConRelaciones } from "../types";
import MateriaFormSkeleton from "./materia-form-skeleton";

interface MateriaEditDialogProps {
  materias: MateriaConRelaciones[];
}

type DialogState = {
  serverError?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function MateriaEditDialog({ materias }: MateriaEditDialogProps) {
  const dialog = useDialogParam("editar");
  const materiaId = dialog.value;
  const materia = materias.find((m) => m.id === materiaId) ?? null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: MateriaUpdateInput) {
    if (!materiaId) return;
    setIsSubmitting(true);
    try {
      const result = await updateMateriaAction(materiaId, data);
      if (result.success) {
        feedback.success("Materia actualizada");
        dialog.close();
      } else {
        setState({
          serverError: result.error,
          fieldErrors: result.fieldErrors,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const footer = (
    <>
      <button
        type="button"
        onClick={dialog.close}
        className="btn-secondary"
        disabled={isSubmitting}
      >
        Cancelar
      </button>
      <button
        type="submit"
        form="materia-edit-form"
        className="btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Guardando..." : "Guardar cambios"}
      </button>
    </>
  );

  return (
    <FormDialog
      open={dialog.isOpen}
      onOpenChange={dialog.setOpen}
      title="Editar materia"
      description="Modifica los datos de la materia"
      footer={materia ? footer : undefined}
    >
      {!materia ? (
        <MateriaFormSkeleton />
      ) : (
        <>
          {state.serverError && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-no-asistio-border bg-no-asistio-bg px-3 py-2 text-sm text-no-asistio-text"
            >
              {state.serverError}
            </div>
          )}
          <MateriaEditForm
            materia={materia}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            serverFieldErrors={state.fieldErrors}
          />
        </>
      )}
    </FormDialog>
  );
}
