"use client";

import { useEffect, useState } from "react";
import FormDialog from "@/components/ui/form-dialog";
import AnioEditForm from "./anio-edit-form";
import type { AnioUpdateInput } from "@/lib/schemas/anio-form-schema";
import { useDialogParam } from "@/lib/hooks/use-dialog-param";
import { updateAnioAction } from "../actions/update-anio";
import { feedback } from "@/lib/helpers/feedback-toast";
import type { AnioConRelaciones } from "../types";
import AnioFormSkeleton from "./anio-form-skeleton";

interface AnioEditDialogProps {
  anios: AnioConRelaciones[];
}

type DialogState = {
  serverError?: string;
  fieldErrors?: Record<string, string[]>;
};

export default function AnioEditDialog({ anios }: AnioEditDialogProps) {
  const dialog = useDialogParam("editar");
  const anioId = dialog.value;
  const anio = anios.find((a) => a.id === anioId) ?? null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [state, setState] = useState<DialogState>({});

  useEffect(() => {
    if (dialog.isOpen) setState({});
  }, [dialog.isOpen]);

  async function handleSubmit(data: AnioUpdateInput) {
    if (!anioId) return;
    setIsSubmitting(true);
    try {
      const result = await updateAnioAction(anioId, data);
      if (result.success) {
        feedback.success("Año escolar actualizado");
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
        form="anio-edit-form"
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
      title="Editar año escolar"
      description="Modifica los datos del año escolar"
      footer={anio ? footer : undefined}
    >
      {!anio ? (
        <AnioFormSkeleton />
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
          <AnioEditForm
            anio={anio}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            serverFieldErrors={state.fieldErrors}
          />
        </>
      )}
    </FormDialog>
  );
}
